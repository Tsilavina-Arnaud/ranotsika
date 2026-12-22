# RANO — Architecture (Phase 1-6 livrées, MVP)

## Stack
- Next.js 16 (App Router) + TypeScript + Tailwind v4
- PostgreSQL + Prisma 6
- Auth: JWT signé (jose) en cookie httpOnly (`rano_session`), hash bcrypt
- RBAC serveur: `src/lib/auth.ts`, `src/lib/admin.ts`, garde `src/proxy.ts` + vérification dans layouts/actions

## Rôles
- `SUPER_ADMIN` (Ranotsika): `/super-admin/*`
- `MANAGER` (tompon'andraikitra): `/tompon-toerana/*`
- `USER` (mpampiasa): `/mpampiasa/*`

## Règles métier implémentées
- File unique par point d'eau et par jour (`Queue` unique `waterPointId+queueDate`, jour calculé UTC+3 `src/lib/queue.ts`).
- Numérotation atomique en transaction (`Queue.nextTicketNo` incrémenté) + unicité `(queueId,ticketNumber)`.
- Ajout physique et réservation RANO dans la même file (source `PHYSICAL|RANO`).
- Réservation: vérifie point d'eau actif, filaharana ouverte, abonnement actif, quota restant, 1 réservation active max, quota siny.
- Annulation avant service: restaure 1 crédit si formule à quota.
- Abonnement jamais prioritaire: ordre = `ticketNumber` (chronologique).
- Paiement manuel: enregistrement `PENDING`, activation uniquement après validation admin (action serveur auditée). Aucune confirmation automatique.
- Mots de passe hashés; mot de passe temporaire manager => `mustChangePassword` + redirection `/ovaina-tenimiafina`.

## Modules
- Public (MG): accueil, mombamomba, fomba-fiasana, fifandraisana, inscription, connexion.
- Super admin: dashboard stats, CRUD point d'eau + création manager, liste users + attribution abonnement manuelle, historique abonnements, validation paiements, vue managers/settings.
- Manager: dashboard, file du jour, ajout client physique, appeler suivant, statuts (antsoy/tonga/karahina/vita/tsy tonga/foanana), ouverture/fermeture file.
- Utilisateur: dashboard, points d'eau du fokontany, détail file publique (sans infos perso), réservation/annulation, suivi rang, compte + historique + demande paiement manuel.

## Intégrations (à configurer, NON simulées)
- `src/lib/payments/*` adaptateurs MVola/Airtel/Orange (retournent non configuré).
- Webhooks `src/app/api/webhooks/{mvola,airtel,orange}`: stubs 202, à implémenter avec vérification signature fournisseur + idempotence `externalReference`.
- SMS/WhatsApp/push: non branchés (prévoir provider).

## Sécurité / limites connues
- Rate-limit en mémoire (à remplacer par Redis en prod multi-instance).
- Pas encore: OTP SMS, reset mot de passe, upload preuve paiement, audit UI complet, graphiques, RBAC granulaire par ressource sur toutes les routes API futures, tests automatisés.
- Les Server Actions doivent rester derrière vérification session+rôle (fait pour actions actuelles).
