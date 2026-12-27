# Déploiement RANOTSIKA

## Principes

- `APP_ENV=production` interdit tout provider `mock` et toute route `/api/admin/demo/*`.
- PostgreSQL est la source de vérité. Redis sert au rate limit, au Pub/Sub SSE, aux files de notification, à la distribution temps réel et à la présence.
- Le temps réel (notifications, messagerie, statut en ligne, filaharana) nécessite un serveur Node persistant : `npm run dev` / `npm start` lancent Next.js et Socket.IO sur le même port (`/socket.io`).
- Aucune migration destructive n'est appliquée automatiquement en production.

## Variables obligatoires

Voir `.env.example`. En production, renseigner au minimum :

- `APP_ENV=production`, `NODE_ENV=production`
- `DATABASE_URL`, `REDIS_URL`
- `AUTH_SECRET` (32+ caractères aléatoires)
- `PAYMENT_WEBHOOK_SECRET`, `WORKER_SECRET`
- `PAYMENT_MODE=live`, `SMS_MODE=live`, `WHATSAPP_MODE=live`, `PUSH_MODE=live`
- `SENTRY_DSN` (optionnel mais recommandé)
- `BACKUP_ENCRYPTION_KEY` pour les sauvegardes chiffrées

## Staging

1. Créer une base PostgreSQL vide et une Redis dédiée.
2. Copier `.env.example` vers `.env`, renseigner les valeurs, garder `APP_ENV=staging` et les modes `mock`.
3. `npm ci && npx prisma migrate deploy && npm run db:seed && npm run build && npm start`
4. Vérifier `GET /api/health` puis se connecter avec `0340000000 / Admin@12345`.
5. Tester webhooks signés, doublons, signatures invalides et notifications via les routes `/api/admin/demo/*` (dev uniquement).

## Production

1. Vérifier les secrets dans le gestionnaire de secrets ( jamais dans le dépôt ).
2. `npm ci`, `npx prisma migrate deploy`, `npm run build`, `npm start`.
3. Appliquer les migrations depuis un pipeline contrôlé ; ne jamais utiliser `prisma db push`.
4. Configurer un cron pour `POST /api/worker/run` avec `x-worker-secret`, ou un worker dédié appelant `processOutboxBatch`.
5. Configurer `scripts/backup-db.sh`每日 avec rétention et stockage hors serveur.
6. Configurer Sentry, uptime sur `/api/health`, alertes DB/Redis/worker.

## Temps réel / WebSockets

- `npm start` (ou `npm run dev`) démarre `server.ts` : Next.js + Socket.IO sur le même HTTP server, avec `@socket.io/redis-adapter` et un pont Redis Pub/Sub (`ranotsika:rt:out`).
- Si Next.js est hébergé en mode serverless ou séparément, démarrer le service dédié `npm run realtime` (`REALTIME_ONLY=true`, port `REALTIME_PORT=4001` par défaut) et exposer `/socket.io` via un proxy inverse avec upgrade WebSocket (`Upgrade: websocket`, `Connection: Upgrade`, `proxy_http_version 1.1`, timeout ≥ 60s).
- Variables optionnelles : `NEXT_PUBLIC_REALTIME_URL` (ex. `https://realtime.example.com` si séparé ; sinon même origine), `REALTIME_CORS_ORIGIN` (origines autorisées séparées par des virgules), `REALTIME_PORT`.
- En multi-instance, toutes les instances doivent partager le même `REDIS_URL` : l'adaptateur répartit les rooms Socket.IO et le pont Redis diffuse les événements émis depuis les actions/routes Next.js.
- Vérifier `GET /health` sur le service `realtime` et la connexion `/socket.io` authentifiée par le cookie de session ; le client se reconnecte et resynchronise les compteurs via `/api/notifications/count`.

## Sauvegarde et restauration

Voir `docs/BACKUP.md`.

## Checklist d'activation production

- [ ] `APP_ENV=production`
- [ ] Aucun `*MODE=mock`
- [ ] Routes demo indisponibles (404)
- [ ] HTTPS et cookies `secure`
- [ ] Migrations appliquées et vérifiées
- [ ] Sauvegarde chiffrée restaurée avec succès en staging
- [ ] Health-check, Sentry et alertes actifs
- [ ] Intégrations Mobile Money réelles connectées ou désactivées proprement
- [ ] Serveur Node persistant ou service `npm run realtime` actif, proxy WebSocket configuré, Redis partagé
