#!/bin/sh
set -eu
cd /opt/mattcook-ghost
umask 077
backup_dir="/opt/mattcook-ghost/backups/$(date -u +%Y%m%dT%H%M%SZ)"
mkdir -p "$backup_dir"
docker compose exec -T database sh -c 'MYSQL_PWD="$MYSQL_PASSWORD" mysqldump -u ghost --single-transaction --no-tablespaces ghost' | gzip > "$backup_dir/database.sql.gz"
docker compose exec -T ghost tar -czf - -C /var/lib/ghost content > "$backup_dir/content.tar.gz"
cp .env "$backup_dir/database.env"
find backups -mindepth 1 -maxdepth 1 -type d -mtime +14 -exec rm -r -- {} \;
