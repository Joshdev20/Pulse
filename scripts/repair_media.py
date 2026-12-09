"""Delete attachments that can never load and give old videos a picture.

Two kinds of broken attachment arrived with the move off Aiven:

* Rows whose bytes only ever existed on the server's disk. The deployment was
  rebuilt, the files went with it, and each of them answers 404 while the feed
  keeps showing a tile that never loads.
* Videos uploaded before poster capture existed. They play, but the tile stays
  black until the whole clip has downloaded.

    python scripts/repair_media.py "$DATABASE_URL"           # report only
    python scripts/repair_media.py "$DATABASE_URL" --apply   # write changes

A row is deleted only when it has no bytes in the database *and* no file on the
disk this runs on, so running it where the uploads still exist recovers them
instead. Deleting a row clears any avatar or cover that pointed at it, because
those columns were added by ``ensure_schema`` and carry no foreign key to
enforce it. A post left with neither text nor an attachment is deleted too,
with the shares of it, the way the delete endpoint does.

Posters are extracted with the same routine the upload path uses
(``app.video.extract_poster``), so a repaired tile looks like a new one.
"""

from __future__ import annotations

import argparse
import os
import pathlib
import re
import sys

sys.path.insert(0, str(pathlib.Path(__file__).resolve().parents[1] / "backend"))

from sqlalchemy import create_engine, delete, func, select, update  # noqa: E402
from sqlalchemy.orm import Session  # noqa: E402

from app import storage  # noqa: E402
from app.database import _normalize_url  # noqa: E402
from app.models import Media, Post, User  # noqa: E402
from app.routers.media import backfill_posters  # noqa: E402


def mask(url: str) -> str:
    return re.sub(r"://([^:/@]+):[^@]*@", r"://\1:***@", url)


def disk_bytes(stored_name: str) -> bytes | None:
    """The file a pre-blob row still points at, when this host still has it."""
    try:
        path = storage.resolve(stored_name)
    except ValueError:
        return None
    if not os.path.exists(path):
        return None
    with open(path, "rb") as handle:
        return handle.read()


def add_posters(session: Session) -> tuple[list[int], list[int]]:
    """Fill the still frame for every video that lacks one.

    The work itself lives in ``backfill_posters`` so the startup backfill and
    this script cannot drift; the ids are read before and after to report them.
    """
    missing = select(Media.id).where(
        Media.kind == "video", Media.poster_content_type.is_(None)
    )
    before = set(session.scalars(missing))
    backfill_posters(session, commit=False)
    still_missing = set(session.scalars(missing))
    return sorted(before - still_missing), sorted(still_missing)


def drop_unreadable(session: Session) -> tuple[list[int], list[int], int, int, list[int]]:
    """Delete rows with no bytes anywhere, then any post left blank by that."""
    deleted: list[int] = []
    recovered: list[int] = []
    posts_touched: set[int] = set()
    cleared_avatars = 0
    cleared_covers = 0

    rows = session.scalars(select(Media).where(Media.blob.is_(None))).all()
    for media in rows:
        data = disk_bytes(media.stored_name)
        if data:
            media.blob = data
            recovered.append(media.id)
            continue
        if media.post_id:
            posts_touched.add(media.post_id)
        cleared_avatars += session.execute(
            update(User).where(User.avatar_media_id == media.id).values(avatar_media_id=None)
        ).rowcount or 0
        cleared_covers += session.execute(
            update(User).where(User.cover_media_id == media.id).values(cover_media_id=None)
        ).rowcount or 0
        deleted.append(media.id)
        session.delete(media)

    session.flush()

    empty: list[int] = []
    for post_id in sorted(posts_touched):
        post = session.get(Post, post_id)
        if post is None or post.body.strip():
            continue
        remaining = session.scalar(
            select(func.count()).select_from(Media).where(Media.post_id == post_id)
        )
        if remaining:
            continue
        session.execute(delete(Post).where(Post.repost_of_id == post.id))
        session.delete(post)
        empty.append(post_id)

    session.flush()
    return deleted, recovered, cleared_avatars, cleared_covers, empty


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("url", help="SQLAlchemy URL of the Pulse database")
    parser.add_argument(
        "--apply",
        action="store_true",
        help="commit the changes instead of rolling them back",
    )
    args = parser.parse_args()

    engine = create_engine(_normalize_url(args.url))
    with Session(engine) as session:
        added, failed = add_posters(session)
        deleted, recovered, avatars, covers, empty = drop_unreadable(session)

        print(f"database:            {mask(args.url)}")
        print(f"posters added:       {len(added)} {added or ''}")
        print(f"poster failures:     {len(failed)} {failed or ''}")
        print(f"files recovered:     {len(recovered)} {recovered or ''}")
        print(f"media deleted:       {len(deleted)} {deleted or ''}")
        print(f"avatars cleared:     {avatars}")
        print(f"covers cleared:      {covers}")
        print(f"empty posts deleted: {len(empty)} {empty or ''}")

        if args.apply:
            session.commit()
            print("\nRESULT: changes committed")
        else:
            session.rollback()
            print("\nRESULT: dry run, nothing written (pass --apply to keep this)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
