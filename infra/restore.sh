#!/bin/sh
# Puts a backup back: sh infra/restore.sh journey-20261225-030000.dump
# Everything that happened after that backup is lost, so a copy of the present state is made first.
set -eu
cd "$(dirname "$0")/.."
[ $# -eq 1 ] || { echo 'Usage: sh infra/restore.sh <name of a file in the backups folder>' >&2; exit 2; }
name=$(basename "$1")
# the leading // keeps Git Bash on Windows from changing the paths
docker compose exec -T backup test -f "//backups/$name" || { echo "No such backup: $name" >&2; exit 1; }
docker compose exec -T backup sh //backup.sh once
docker compose stop server
docker compose exec -T backup pg_restore --clean --if-exists --no-owner --single-transaction --exit-on-error -d journey "//backups/$name"
docker compose run --rm migrate
docker compose start server
echo "Restored: $name"
