#!/usr/bin/env bash
set -euo pipefail

: "${BACKUP_ENCRYPTION_KEY:?BACKUP_ENCRYPTION_KEY is required}"
BACKUP_FILE="${1:?usage: verify-backup.sh <backup.sql.gpg>}"
if [ -f "$BACKUP_FILE.sha256" ]; then
  sha256sum -c "$BACKUP_FILE.sha256"
fi
gpg --batch --yes --decrypt --passphrase "$BACKUP_ENCRYPTION_KEY" "$BACKUP_FILE" | head -n 5 > /dev/null
echo "backup verified"
