# RANO / RANOTSIKA

Sehatra nomerika ho an'ny fitantanana ny filaharana amin'ny toerana fisotro rano eto Madagasikara.

## Stack

- Next.js 16 (App Router) + TypeScript
- PostgreSQL + Prisma
- Auth: JWT (cookie httpOnly) + bcrypt + session azo foanana
- Redis (rate limit, Pub/Sub SSE, realtime Socket.IO + presence); fallback an-memory rehefa tsy misy `REDIS_URL`
- Socket.IO via `server.ts` (Next.js + WebSocket amin'ny serivera iray, na serivera misaraka amin'ny `npm run realtime`)

## Fampandehanana (local)

1. Mametraha PostgreSQL ary kopia `.env.example` ho `.env`, dia ovay `DATABASE_URL` sy `AUTH_SECRET`.

```bash
cp .env.example .env
npm install
npx prisma migrate deploy
npm run db:seed
npm run dev
```

Sokafy http://localhost:3000

Amin'ny dev, `PAYMENT_MODE=mock`, `SMS_MODE=mock`, `WHATSAPP_MODE=mock`, `PUSH_MODE=mock`. Rehefa `APP_ENV=production`, voarara ireo mode ireo sy ny lalana `/api/admin/demo/*`.

## Kaonty fitsapana (aorian'ny seed)

- Super Admin: `0340000000` / `Admin@12345`
- Tompon'andraikitra: `0330000000` / `Manager@12345` (voatery manova tenimiafina amin'ny fidirana voalohany)
- Mpampiasa: `0320000000` / `User@12345`

## Script

- `npm run dev` — dev server (Next.js + Socket.IO)
- `npm run build` — production build
- `npm start` — production server (Next.js + Socket.IO)
- `npm run realtime` — serivera Socket.IO misaraka (`REALTIME_ONLY=true`, raha serverless ny Next.js)
- `npm run lint` — eslint
- `npm run typecheck` — TypeScript
- `npm test` — Vitest unit tests
- `npm run test:e2e` — Playwright (ilaena `npm run dev` na `E2E_BASE_URL`)
- `npm run db:migrate` — migration amin'ny dev
- `npx prisma migrate deploy` — migration amin'ny staging/production
- `npm run db:seed` — angona ohatra
- `npm run db:studio` — Prisma Studio
- `npm run backup:db`, `npm run verify:backup`, `npm run restore:db` — savem-bola PostgreSQL

## Rafitra / lalana

- `/` — pejy publiko (MG)
- `/toerana-fakana-rano` — toerana fakana rano
- `/miditra`, `/hisoratra-anarana`, `/manamarina-kaonty`, `/hadino-tenimiafina`
- `/app` — mpampiasa (USER)
- `/mpitantana` — tompon'andraikitra (MANAGER)
- `/admin`, `/admin/analitika` — super admin (SUPER_ADMIN)

## Fitsipika manan-danja

- Filaharana tokana isaky ny toerana rano isaky ny andro (RANO + tonga mivantana), araka ny filaharan'ny fidirana.
- Numéro ticket atomika (transaction DB) + unique constraint.
- Famandrihana: mijery sata toerana rano, famandrihana mavitrika, quota siny, laharana mavitrika tokana.
- Fandoavana: tsy misy fanamafisana avy amin'ny navigateur. Webhook soniana HMAC, voaaro amin'ny replay sy duplicate, ary `PENDING_REVIEW` raha porofon-kandoavana no andrasana.
- Fampandrenesana: `NotificationOutbox` no loharano, misy retry/backoff ary provider mock na tena izy.
- SSE: `/api/events` manome vaovao fotoana tena izy ho an'ny filaharana, voaaro RBAC.
- Backup sy déploiement: `docs/DEPLOYMENT.md` sy `docs/BACKUP.md`.

## Inona no mbola mila fanamboarana amin'ny production

- Fampifandraisana API Mobile Money tena izy (MVola/Airtel/Orange) sy fanamarinana ofisialy.
- Fampifandraisana SMS/WhatsApp/push tena izy ary fanesorana tanteraka ny `devCode` amin'ny API kaonty.
- Worker `NotificationOutbox` misaraka amin'ny HTTP (cron na queue dédiée) miaraka amin'ny monitoring.
- Tests intégration/E2E amin'ny concurrence réservation, paiement webhook, OTP, backup restore.
- Sentry sy alerts infra.
