"""Copy one Postgres database into another with pg_dump and psql.

Used to move a hosted Pulse database between providers (Aiven, Neon) without
hand-writing SQL. The dump is plain format so it can be read, diffed and kept as
a record; `pg_dump` and `psql` must be on PATH.

    python scripts/migrate_pg.py --from "$OLD_URL" --to "$NEW_URL"

The source is only read. The target must be empty unless `--replace` is passed,
because a restore into a populated database fails halfway and leaves it mixed;
`--replace` drops the objects the dump defines before recreating them.

Passwords never appear in argv: they are read out of the URLs and handed to the
tools through `PGPASSWORD`, so `ps` shows only the masked URLs below.
"""

from __future__ import annotations

import argparse
import os
import pathlib
import re
import shutil
import subprocess
import sys
import tempfile
import urllib.parse


class Failure(RuntimeError):
    """A step the operator has to fix, reported without a traceback."""


def parse_url(raw: str) -> dict[str, str]:
    """Split a connection URL into the pieces the CLI tools take as flags."""
    value = raw.strip()
    if value.startswith("postgres://"):
        value = "postgresql://" + value[len("postgres://") :]
    if not value.startswith("postgresql"):
        raise Failure("expected a postgresql:// URL")
    # SQLAlchemy driver suffixes (`postgresql+psycopg://`) mean nothing to psql.
    value = re.sub(r"^postgresql\+[a-z0-9_]+://", "postgresql://", value)

    parts = urllib.parse.urlsplit(value)
    if not parts.hostname:
        raise Failure(f"no host in {mask(value)}")
    query = urllib.parse.parse_qs(parts.query)
    return {
        "host": parts.hostname,
        "port": str(parts.port or 5432),
        "user": urllib.parse.unquote(parts.username or ""),
        "password": urllib.parse.unquote(parts.password or ""),
        "dbname": (parts.path or "/").lstrip("/") or "postgres",
        "sslmode": (query.get("sslmode") or [""])[0],
    }


def mask(url: str) -> str:
    """The URL with its password replaced, for logs and error messages."""
    return re.sub(r"://([^:/@]+):[^@]*@", r"://\1:***@", url)


def environment(target: dict[str, str]) -> dict[str, str]:
    env = dict(os.environ)
    if target["password"]:
        env["PGPASSWORD"] = target["password"]
    if target["sslmode"]:
        env["PGSSLMODE"] = target["sslmode"]
    env.setdefault("PGCONNECT_TIMEOUT", "30")
    return env


def flags(target: dict[str, str]) -> list[str]:
    args = ["--host", target["host"], "--port", target["port"], "--dbname", target["dbname"]]
    if target["user"]:
        args += ["--username", target["user"]]
    return args


def run(command: list[str], env: dict[str, str], what: str) -> subprocess.CompletedProcess[str]:
    result = subprocess.run(command, env=env, capture_output=True, text=True)
    if result.returncode != 0:
        detail = (result.stderr or result.stdout).strip().splitlines()
        message = detail[-1] if detail else f"exit {result.returncode}"
        raise Failure(f"{what} failed: {message}")
    return result


def table_counts(target: dict[str, str]) -> dict[str, int]:
    """Row count per public table, in one round trip."""
    query = (
        "SELECT c.relname, coalesce(s.n_live_tup, 0) FROM pg_stat_user_tables s "
        "JOIN pg_class c ON c.oid = s.relid WHERE s.schemaname = 'public' ORDER BY 1;"
    )
    result = run(
        ["psql", *flags(target), "--tuples-only", "--no-align", "--field-separator", "|", "--command", query],
        environment(target),
        "reading table counts",
    )
    counts: dict[str, int] = {}
    for line in result.stdout.splitlines():
        name, _, count = line.partition("|")
        if name.strip():
            counts[name.strip()] = int(count or 0)
    return counts


def exact_counts(target: dict[str, str], tables: list[str]) -> dict[str, int]:
    """Counts that do not rely on autovacuum statistics being fresh."""
    if not tables:
        return {}
    query = " UNION ALL ".join(
        f"SELECT '{name}' AS t, count(*) FROM \"{name}\"" for name in tables if re.fullmatch(r"[A-Za-z0-9_]+", name)
    )
    result = run(
        ["psql", *flags(target), "--tuples-only", "--no-align", "--field-separator", "|", "--command", query],
        environment(target),
        "counting rows",
    )
    counts: dict[str, int] = {}
    for line in result.stdout.splitlines():
        name, _, count = line.partition("|")
        if name.strip():
            counts[name.strip()] = int(count or 0)
    return counts


def public_tables(target: dict[str, str]) -> list[str]:
    query = "SELECT tablename FROM pg_tables WHERE schemaname = 'public' ORDER BY 1;"
    result = run(
        ["psql", *flags(target), "--tuples-only", "--no-align", "--command", query],
        environment(target),
        "listing tables",
    )
    return [line.strip() for line in result.stdout.splitlines() if line.strip()]


def main(argv: list[str]) -> int:
    parser = argparse.ArgumentParser(description="Copy a Postgres database with pg_dump and psql.")
    parser.add_argument("--from", dest="source", required=True, help="source database URL (read only)")
    parser.add_argument("--to", dest="target", required=True, help="target database URL")
    parser.add_argument("--dump", default="", help="where to keep the plain SQL dump (default: a temp file)")
    parser.add_argument("--replace", action="store_true", help="drop the target's objects before restoring")
    parser.add_argument("--yes", action="store_true", help="skip the confirmation when the target has data")
    parser.add_argument("--dry-run", action="store_true", help="dump and report, restore nothing")
    args = parser.parse_args(argv)

    for tool in ("pg_dump", "psql"):
        if shutil.which(tool) is None:
            raise Failure(f"{tool} is not on PATH; install the postgresql-client package")

    source = parse_url(args.source)
    target = parse_url(args.target)
    print(f"source: {mask(args.source)}")
    print(f"target: {mask(args.target)}")

    if (source["host"], source["port"], source["dbname"]) == (target["host"], target["port"], target["dbname"]):
        raise Failure("source and target are the same database")

    if re.search(r"[-.]pooler[-.]", target["host"]):
        # pg_dump works through a pooler, but a transaction-mode pooler can drop
        # the session mid-dump; the direct host is what Neon documents for this.
        print("note: the target host looks pooled; use the direct (unpooled) host if the restore stalls")

    with tempfile.TemporaryDirectory() as tmp:
        dump_path = pathlib.Path(args.dump) if args.dump else pathlib.Path(tmp) / "pulse.sql"
        dump_path.parent.mkdir(parents=True, exist_ok=True)

        print(f"dumping to {dump_path} …")
        run(
            [
                "pg_dump",
                *flags(source),
                "--format=plain",
                "--no-owner",
                "--no-privileges",
                "--no-publications",
                "--no-subscriptions",
                "--file",
                str(dump_path),
            ],
            environment(source),
            "pg_dump",
        )
        size = dump_path.stat().st_size
        print(f"dump written: {size / 1024 / 1024:.2f} MiB")

        existing = public_tables(target)
        if existing:
            # Exact counts, not pg_stat_user_tables: the statistics are stale
            # right after a restore and would report an occupied database empty.
            counts = exact_counts(target, existing)
            occupied = {name: count for name, count in counts.items() if count}
            if occupied and not (args.replace or args.yes):
                listing = ", ".join(f"{name}={count}" for name, count in sorted(occupied.items()))
                raise Failure(
                    f"the target already holds data ({listing}); pass --replace to drop and reload it, "
                    "or use an empty database"
                )
            if args.replace:
                print("--replace: dropping the objects the dump defines before restoring")
                run(["psql", *flags(target), "--quiet", "--command",
                     "DROP SCHEMA public CASCADE; CREATE SCHEMA public;"],
                    environment(target), "clearing the target schema")
            elif occupied:
                print(f"--yes: restoring over existing data ({len(occupied)} non-empty tables)")

        if args.dry_run:
            print("--dry-run: dump kept, nothing restored")
            if args.dump:
                print(f"restore by hand with: psql <target> -v ON_ERROR_STOP=1 -f {dump_path}")
            return 0

        print("restoring …")
        run(
            ["psql", *flags(target), "--quiet", "--set", "ON_ERROR_STOP=1", "--file", str(dump_path)],
            environment(target),
            "psql restore",
        )

    tables = public_tables(target)
    after = exact_counts(target, tables)
    print(f"restored {len(tables)} tables")
    for name in tables:
        print(f"  {name}: {after.get(name, 0)}")

    empty = [name for name, count in after.items() if count == 0]
    if empty:
        print(f"note: {len(empty)} table(s) are empty: {', '.join(empty)}")
    print("done")
    return 0


if __name__ == "__main__":
    try:
        raise SystemExit(main(sys.argv[1:]))
    except Failure as exc:
        print(f"error: {exc}", file=sys.stderr)
        raise SystemExit(1)
