#!/usr/bin/env bash
# Update Learning Lab on the VPS: back up the DB, pull, install, build the web app, restart, health-check.
# Run as root (or with sudo) from anywhere: /opt/learning-lab/deploy/deploy.sh
set -euo pipefail

APP_DIR="${APP_DIR:-/opt/learning-lab}"
APP_USER="${APP_USER:-learninglab}"
BRANCH="${BRANCH:-main}"
as_app() { sudo -u "$APP_USER" -H "$@"; }

echo "== backup database"
set -a; . /etc/learning-lab/api.env; set +a
as_app env LEARNING_LAB_DB_PATH="${LEARNING_LAB_DB_PATH:-/var/lib/learning-lab/learning_lab.db}" BACKUP_DIR=/var/backups/learning-lab \
  "$APP_DIR/deploy/backup-sqlite.sh"

echo "== pull $BRANCH"
as_app git -C "$APP_DIR" fetch --quiet origin "$BRANCH"
as_app git -C "$APP_DIR" checkout --quiet "$BRANCH"
as_app git -C "$APP_DIR" pull --ff-only --quiet origin "$BRANCH"

echo "== backend dependencies"
as_app "$APP_DIR/backend/.venv/bin/pip" install --quiet -r "$APP_DIR/backend/requirements.txt"

echo "== build web"
as_app bash -c "cd '$APP_DIR/web' && npm ci --no-audit --no-fund --silent && npm run build --silent"

echo "== restart API"
systemctl restart learning-lab-api

for _ in $(seq 1 20); do
  if curl -fsS http://127.0.0.1:8710/api/health >/dev/null; then
    echo "== healthy: $(git -C "$APP_DIR" log -1 --format='%h %s')"
    exit 0
  fi
  sleep 1
done
echo "!! API did not become healthy; recent logs:" >&2
journalctl -u learning-lab-api -n 40 --no-pager >&2
exit 1
