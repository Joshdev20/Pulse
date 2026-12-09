"""Report whether a Pulse database can serve the application.

Point it at the database you are about to hand to production:

    python scripts/db_check.py "$DATABASE_URL"

Every table the models define is compared against the live database, column by
column, and the row count of each is printed. A missing table or column makes
the script exit 1, so it can gate a cutover; an empty `users` table only warns,
because a freshly created database is expected to be seeded on first boot.

Passwords in the URL are masked in all output.
"""

from __future__ import annotations

import argparse
import pathlib
import re
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "backend"))

from sqlalchemy import create_engine, inspect, text  # noqa: E402

from app.database import _normalize_url  # noqa: E402
from app.models import Base  # noqa: E402


def mask(url: str) -> str:
    return re.sub(r"://([^:/@]+):[^@]*@", r"://\1:***@", url)


def expected_schema() -> dict[str, set[str]]:
    return {
        table.name: {column.name for column in table.columns}
        for table in Base.metadata.sorted_tables
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("url", help="SQLAlchemy URL of the database to check")
    parser.add_argument(
        "--allow-empty",
        action="store_true",
        help="do not warn when the users table has no rows",
    )
    args = parser.parse_args()

    url = _normalize_url(args.url)
    if not url.startswith(("postgresql+psycopg://", "sqlite")):
        print(f"unsupported URL: {mask(args.url)}", file=sys.stderr)
        return 2

    engine = create_engine(url)
    inspector = inspect(engine)
    present = set(inspector.get_table_names())
    expected = expected_schema()

    missing_tables = sorted(set(expected) - present)
    missing_columns: list[str] = []
    for table, columns in expected.items():
        if table not in present:
            continue
        live = {column["name"] for column in inspector.get_columns(table)}
        for column in sorted(columns - live):
            missing_columns.append(f"{table}.{column}")

    counts: dict[str, int] = {}
    with engine.connect() as connection:
        for table in sorted(expected):
            if table in present:
                counts[table] = connection.execute(
                    text(f'SELECT count(*) FROM "{table}"')
                ).scalar_one()

    print(f"database: {mask(args.url)}")
    print(f"tables:   {len(present)} present, {len(expected)} expected")
    for table, count in counts.items():
        print(f"  {table:<24} {count:>8}")
    if missing_tables:
        print("\nmissing tables:", ", ".join(missing_tables))
    if missing_columns:
        print("\nmissing columns:", ", ".join(missing_columns))
    if missing_tables or missing_columns:
        print("\nRESULT: not ready", file=sys.stderr)
        return 1

    users = counts.get("users", 0)
    if users == 0 and not args.allow_empty:
        print(
            "\nRESULT: schema complete but no users; boot the API once with "
            "AUTO_SEED=true to seed, or restore a dump",
            file=sys.stderr,
        )
        return 0

    print(f"\nRESULT: ready ({users} users)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
