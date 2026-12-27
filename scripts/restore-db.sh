#!/usr/bin/env bash
set -euo pipefail

: "${DATABASE_URL:?DATABASE_URL is required}"
: "${BACKUP_ENCRYPTION_KEY:?BACKUP_ENCRYPTION_KEY is required}"
BACKUP_FILE="${1:?usage: restore-db.sh <backup.sql.gpg>}"
TMP="$(mktemp)"
gpg --batch --yes --decrypt --passphrase "$BACKUP_ENCRYPTION_KEY" --output "$TMP" "$BACKUP_FILE"
psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f "$TMP"
rm -f "$TMP"
