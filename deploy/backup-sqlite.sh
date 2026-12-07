#!/usr/bin/env bash
# Consistent online backup of the Learning Lab SQLite database, gzipped, keeping KEEP_DAYS days.
set -euo pipefail
umask 077   # backups hold every user's data: owner-only files

DB="${LEARNING_LAB_DB_PATH:-/var/lib/learning-lab/learning_lab.db}"
DEST="${BACKUP_DIR:-/var/backups/learning-lab}"
KEEP_DAYS="${KEEP_DAYS:-14}"

mkdir -p "$DEST"
out="$DEST/learning_lab-$(date +%Y%m%d-%H%M%S).db"
# Never leave an uncompressed (or failed) copy behind; after gzip succeeds "$out" no longer exists.
trap 'rm -f -- "$out"' EXIT

# sqlite3's backup API copies a consistent snapshot even while the API is writing.
python3 - "$DB" "$out" <<'PY'
import sqlite3, sys
src = sqlite3.connect(f"file:{sys.argv[1]}?mode=ro", uri=True)
dst = sqlite3.connect(sys.argv[2])
with dst:
    src.backup(dst)
ok = dst.execute("PRAGMA integrity_check").fetchone()[0]
dst.close()
src.close()
if ok != "ok":
    sys.exit(f"integrity_check failed: {ok}")
PY

gzip "$out"
find "$DEST" -name 'learning_lab-*.db.gz' -mtime +"$KEEP_DAYS" -delete
echo "backup: $out.gz"
