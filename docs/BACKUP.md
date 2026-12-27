# Sauvegardes PostgreSQL

## Sauvegarde

```bash
export DATABASE_URL='postgresql://...'
export BACKUP_ENCRYPTION_KEY='secret-long'
./scripts/backup-db.sh
```

Le script produit `backups/ranotsika-<date>.sql.gpg` et son `.sha256`, avec rétention `RETENTION_DAYS` (14 jours par défaut).

## Vérification

```bash
./scripts/verify-backup.sh backups/ranotsika-....sql.gpg
```

## Restauration

```bash
export DATABASE_URL='postgresql://...'
export BACKUP_ENCRYPTION_KEY='secret-long'
./scripts/restore-db.sh backups/ranotsika-....sql.gpg
```

Procédure recommandée : restaurer dans une base temporaire, exécuter `npx prisma migrate status`, vérifier les comptes et filaharana, puis basculer l'application.
