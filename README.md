# RANO

Sehatra nomerika ho an'ny fitantanana ny filaharana amin'ny toerana fisotro rano eto Madagasikara (Ranotsika).

## Stack
- Next.js 16 (App Router) + TypeScript
- PostgreSQL + Prisma
- Auth: JWT (cookie httpOnly) + bcrypt

## Fampandehanana (local)

1. Mametraha PostgreSQL ary amboary `.env`:
```bash
cp .env.example .env
# ovay DATABASE_URL sy AUTH_SECRET
```

2. Apetraho ny base:
```bash
npm install
npm run db:push
npm run db:seed
```

3. Alefaso:
```bash
npm run dev
```

Sokafy http://localhost:3000

## Kaonty fitsapana (aorian'ny seed)
- Super Admin: `0340000000` / `Admin@12345`
- Tompon'andraikitra: `0330000000` / `Manager@12345` (voatery manova tenimiafina amin'ny fidirana voalohany)
- Mpampiasa: `0320000000` / `User@12345`

## Script
- `npm run dev` — dev server
- `npm run build` — production build
- `npm run lint` — eslint
- `npm run db:push` — mampihatra schema Prisma
- `npm run db:seed` — angona ohatra
- `npm run db:studio` — Prisma Studio

## Rafitra / lalana
- `/` pejy publiko (MG)
- `/fidirana`, `/hisoratra-anarana`
- `/mpampiasa` (USER)
- `/tompon-toerana` (MANAGER)
- `/super-admin` (SUPER_ADMIN)

## Fitsipika manan-danja
- Filaharana tokana isaky ny toerana rano isaky ny andro (RANO + tonga mivantana), araka ny filaharan'ny fidirana.
- Numéro ticket atomika (transaction DB) + unique constraint.
- Famandrihana: mijery sata toerana rano, famandrihana mavitrika, quota siny, laharana mavitrika tokana.
- Fandoavana: tsy misy fanamafisana sandoka. Famindrana tanana = miandry fanamarinana admin. Adapter MVola/Airtel/Orange + webhook stubs efa eo fa mila API/keys/fifanarahana.

## Inona no mbola mila fanamboarana amin'ny production
- Fampifandraisana API Mobile Money tena izy + fanamarinana signature webhook + idempotence.
- OTP SMS / reset tenimiafina / upload porofon-kandoavana.
- Fampandrenesana SMS/WhatsApp/push tena izy.
- Fanavaozana fotoana tena izy (SSE/WebSocket) ho an'ny filaharana.
- Tests automatisés (concurrence réservation, RBAC, paiement).
- Rate-limit zaraina (Redis) ho an'ny multi-instance.
- Sary/grafika statistika amin'ny dashboard admin.
- Backup/monitoring/deploiement.
