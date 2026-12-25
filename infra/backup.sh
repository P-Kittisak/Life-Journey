#!/bin/sh
# Copies the database into /backups when it starts and then once a day, and removes copies older than KEEP_DAYS.
# `sh /backup.sh once` makes one copy and stops.
set -u
copy() {
  file="/backups/journey-$(date -u +%Y%m%d-%H%M%S).dump"
  if pg_dump -Fc -f "$file.part" && pg_restore -l "$file.part" > /dev/null; then
    mv "$file.part" "$file" && echo "Backup written: $file"
    find /backups -name 'journey-*.dump' -mtime "+${KEEP_DAYS:-14}" -delete
  else
    rm -f "$file.part"; echo 'BACKUP FAILED' >&2; return 1
  fi
}
[ "${1:-}" = once ] && { copy; exit; }
while :; do copy && wait=86400 || wait=600; sleep "$wait"; done
