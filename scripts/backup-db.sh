#!/usr/bin/env bash
set -euo pipefail

: "${DATABASE_URL:?DATABASE_URL is required}"
: "${BACKUP_ENCRYPTION_KEY:?BACKUP_ENCRYPTION_KEY is required}"
BACKUP_DIR="${BACKUP_DIR:-./backups}"
RETENTION_DAYS="${RETENTION_DAYS:-14}"
mkdir -p "$BACKUP_DIR"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
RAW="$BACKUP_DIR/ranotsika-$STAMP.sql"
ENC="$RAW.gpg"
pg_dump "$DATABASE_URL" --no-owner --no-privileges --format=plain --file="$RAW"
gpg --batch --yes --symmetric --cipher-algo AES256 --passphrase "$BACKUP_ENCRYPTION_KEY" --output "$ENC" "$RAW"
rm -f "$RAW"
find "$BACKUP_DIR" -type f -name 'ranotsika-*.sql.gpg' -mtime "+$RETENTION_DAYS" -delete
sha256sum "$ENC" > "$ENC.sha256"
echo "$ENC"
