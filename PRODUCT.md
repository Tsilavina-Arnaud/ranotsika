# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

- **Mponina / mpanjifa**: people in Madagascar who need water and want to reserve a place in a water-point queue remotely from a phone, sometimes with unreliable connectivity.
- **Tompon-toerana**: water-point managers and limited agents who run one or more physical queues, register walk-in clients, verify physical presence and move tickets through their lifecycle.
- **Super Admin RANOTSIKA**: platform operators who manage users, managers, geography, water points, subscriptions, payments, settings, analytics and audit logs.

## Product Purpose

RANOTSIKA coordinates physical and digital customers in one chronological queue per water point and service day. It reduces long waits, makes positions visible, and gives managers a single operational screen. Success is a fair, auditable queue with no prioritisation from subscriptions, no ticket generated in the browser and no false payment confirmation.

## Positioning

A single chronological queue that treats remote reservations and walk-in clients identically, with server-issued daily tickets and physical-presence verification before service.

## Operating Context

Mobile-first for customers; desktop-first for management while remaining usable on phones. Malagasy is the interface language. Mobile Money payments are manual by default with private proof review; automatic adapters exist only when official credentials are configured. Africa/Antananarivo defines service days; instants are stored in UTC. Redis backs rate limiting, queue Pub/Sub and notification queues in production, with an in-memory fallback when `REDIS_URL` is absent. Queue notifications are dispatched from `NotificationOutbox` by a scheduled or dedicated worker calling `POST /api/worker/run`; live queue updates use RBAC-protected SSE on `/api/events`.

## Capabilities and Constraints

- Roles: user, manager, super admin and limited water-point agents.
- One active reservation per user; one queue per water point per local day; atomic server-side ticket numbering.
- Water points are either `WATER_POINT` or `PUMP`, with status `ACTIVE`, `SUSPENDED` or `TEMP_CLOSED`, configurable `gracePeriodMinutes` and `maxContainersPerPerson`.
- Subscription plans: Free 0 Ar/5 reservations per 30 days; RANOTSIKA 2 000 Ar/20 reservations and 3 000 Ar/30 reservations, both valid until the quota is used (`durationDays: null`). No plan changes queue order or water quotas.
- Notifications originate in `Notification` and `NotificationOutbox` across channels `SMS`, `WHATSAPP`, `PUSH`, `INTERNAL`, unique per `(notificationId, channel)`, with retry/backoff up to five attempts and delivery logs.
- Payment webhooks require HMAC signature verification, a 15-minute replay window and idempotency on `(provider, eventId)`; payment proofs are uploaded to private storage (`UPLOAD_DIR`) and reviewed by an admin.
- `APP_ENV=production` forbids all `mock` provider modes and `/api/admin/demo/*` simulation endpoints; migrations are applied via a controlled pipeline, and encrypted PostgreSQL backups have verification and restore procedures (`docs/BACKUP.md`).
- Open decisions recorded in `docs/DECISIONS.md`: grace period, absence procedure, cancellation/refund policy, closure procedure, operator API access and real water-point capacity. Keep them configurable.
- External integrations must never be presented as operational without official credentials and documentation. OTP test mode is development-only.
- No invented statistics, partners, owners or testimonials. Demo data must be labelled as demo.

## Brand Commitments

- Official and only name: **RANOTSIKA**. Never RANO, never Ranomind, never another owner or partner.
- Slogan: **« Mora, Tsotra, Mahomby »**.
- Promise: **« Réservez votre place. Évitez les longues files d'attente. »** (Malagasy UI copy carries the same promise).
- Identity: blue-dominant with yellow attention accents; local SVG logo; all interface copy in Malagasy.
- Accessibility and trust are part of the brand; the UI must not fabricate confirmations or hide queue rules.

## Evidence on Hand

Existing Next.js MVP in `src/`, Prisma schema, migrations and seed in `prisma/`, architecture notes in `docs/ARCHITECTURE.md`, deployment and backup procedures in `docs/DEPLOYMENT.md` and `docs/BACKUP.md`, and unit/E2E tests in `tests/`. No real users, official operator contracts, verified statistics or production credentials are available. Remote Unsplash photographs are illustrative only.

## Product Principles

1. Fairness before speed: one chronological queue for everyone.
2. The server is the only source of truth for tickets, quotas and payments.
3. Physical presence is verified before service; an app confirmation is not presence.
4. Simplicity for customers, completeness for operators.
5. Never claim an integration, payment or reservation that has not been validated.

## Accessibility & Inclusion

Customers may use low-end Android phones, intermittent connectivity or no smartphone at all; managers can register walk-in clients on their behalf. Interface copy is Malagasy, controls are labelled, and focus/contrast states must be usable in daylight at water points.
