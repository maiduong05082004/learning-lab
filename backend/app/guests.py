"""Guest accounts: identification and cleanup of abandoned ones.

Every mobile install starts as a guest, so guests that never come back pile up. Run daily:
    python -m app.guests [--empty-days 7] [--idle-days 90] [--dry-run]
"""

from __future__ import annotations

import argparse
import sqlite3
import sys
from datetime import datetime, timedelta, timezone

from . import config
from .database import db_session

GUEST_EMAIL_DOMAIN = "@guest.learninglab.local"
DEFAULT_EMPTY_DAYS = 7
DEFAULT_IDLE_DAYS = 90

# Latest timestamp the guest produced. Starter questions are stamped with the account's created_at,
# so last_activity == created_at means the guest never studied, analyzed, edited or earned anything.
_GUEST_ACTIVITY_SQL = """
SELECT u.id, u.created_at,
       MAX(u.created_at,
           COALESCE((SELECT MAX(reviewed_at) FROM study_logs WHERE user_id = u.id), ''),
           COALESCE((SELECT MAX(created_at) FROM study_sessions WHERE user_id = u.id), ''),
           COALESCE((SELECT MAX(created_at) FROM analysis_history WHERE user_id = u.id), ''),
           COALESCE((SELECT MAX(updated_at) FROM questions WHERE user_id = u.id), ''),
           COALESCE((SELECT MAX(unlocked_at) FROM user_badges WHERE user_id = u.id), '')
       ) AS last_activity
FROM users u
WHERE u.email LIKE 'guest-%' AND u.email LIKE ?
"""


def is_guest_email(email: str) -> bool:
    return email.startswith("guest-") and email.endswith(GUEST_EMAIL_DOMAIN)


def find_abandoned_guests(
    conn: sqlite3.Connection,
    *,
    now: datetime,
    empty_days: int = DEFAULT_EMPTY_DAYS,
    idle_days: int = DEFAULT_IDLE_DAYS,
) -> list[int]:
    """Guests never used for `empty_days` since creation, or inactive for `idle_days`."""
    empty_cutoff = (now - timedelta(days=empty_days)).isoformat()
    idle_cutoff = (now - timedelta(days=idle_days)).isoformat()
    abandoned: list[int] = []
    for row in conn.execute(_GUEST_ACTIVITY_SQL, (f"%{GUEST_EMAIL_DOMAIN}",)):
        never_used = row["last_activity"] == row["created_at"]
        cutoff = empty_cutoff if never_used else idle_cutoff
        if row["last_activity"] < cutoff:
            abandoned.append(int(row["id"]))
    return abandoned


def purge_abandoned_guests(
    conn: sqlite3.Connection,
    *,
    now: datetime,
    empty_days: int = DEFAULT_EMPTY_DAYS,
    idle_days: int = DEFAULT_IDLE_DAYS,
    dry_run: bool = False,
) -> int:
    """Delete abandoned guests; their questions, sessions, logs, badges and analyses go with them (ON DELETE CASCADE).

    One short transaction per guest, so API writes never wait behind the whole run. The DELETE re-checks the guest
    email, so a guest who registered after the scan is kept. Returns how many accounts were (or would be) deleted.
    """
    ids = find_abandoned_guests(conn, now=now, empty_days=empty_days, idle_days=idle_days)
    if dry_run:
        return len(ids)
    deleted = 0
    for user_id in ids:
        cur = conn.execute("DELETE FROM users WHERE id = ? AND email LIKE ?", (user_id, f"guest-%{GUEST_EMAIL_DOMAIN}"))
        conn.commit()
        deleted += cur.rowcount
    return deleted


def _positive_int(value: str) -> int:
    days = int(value)
    if days < 1:
        raise argparse.ArgumentTypeError("must be >= 1")
    return days


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Delete abandoned Learning Lab guest accounts.")
    parser.add_argument("--empty-days", type=_positive_int, default=DEFAULT_EMPTY_DAYS,
                        help="delete guests that never studied, this many days after creation")
    parser.add_argument("--idle-days", type=_positive_int, default=DEFAULT_IDLE_DAYS,
                        help="delete guests with no activity for this many days")
    parser.add_argument("--dry-run", action="store_true", help="only count, delete nothing")
    args = parser.parse_args(argv)

    if not config.DB_PATH.is_file():
        print(f"guest cleanup: database not found: {config.DB_PATH}", file=sys.stderr)
        return 1
    with db_session() as conn:
        count = purge_abandoned_guests(
            conn,
            now=datetime.now(timezone.utc),
            empty_days=args.empty_days,
            idle_days=args.idle_days,
            dry_run=args.dry_run,
        )
    print(f"guest cleanup: {'would delete' if args.dry_run else 'deleted'} {count} guest account(s)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
