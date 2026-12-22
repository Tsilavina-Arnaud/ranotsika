# RANOTSIKA — Design System

## Identité

- Nom officiel : **RANOTSIKA**. Ne jamais utiliser « RANO » ni « Ranomind » dans l’interface.
- Slogan : **Mora, Tsotra, Mahomby**.
- Promesse : réserver une place dans la file d’attente d’un point d’eau, puis suivre son tour sans attendre physiquement.
- Interface visible : entièrement en malagasy.

## Palette

| Rôle | Hex |
| --- | --- |
| Primaire | `#0755C9` |
| Primaire foncé | `#063B91` |
| Encre bleue | `#082B63` |
| Primaire clair | `#2386F5` |
| Fond primaire doux | `#EAF3FF` |
| Accent | `#FFC928` |
| Accent clair | `#FFD84D` |
| Fond accent doux | `#FFF5CC` |
| Blanc | `#FFFFFF` |
| Fond neutre | `#F5F8FC` |
| Texte principal | `#10254B` |
| Texte secondaire | `#64748B` |
| Bordures | `#DFE7F2` |

Le bleu est dominant. Le jaune est réservé aux actions importantes et au ticket. Éviter les dégradés voyants, le glassmorphism et les ombres fortes.

## Typographie

- Inter, chargée via `next/font/google`.
- Titres : `font-display`, `tracking-[-0.03em]`, poids 700–800.
- Corps : `text-sm`/`text-base`, interlignage `leading-6`.
- Labels : `text-xs font-semibold uppercase tracking-[0.06em]`.

## Formes

- Cartes : `card-surface`, coins `2xl`, une seule bordure `#DFE7F2`, fond blanc.
- Boutons : `buttonStyles`, coins `xl`, hauteur `h-11` par défaut.
- Champs : `Input`, `Select`, `Textarea`, coins `xl`, focus `ring-3 ring-primary/12`.
- Badges : `Badge`, forme pilule, variantes `neutral`, `info`, `accent`, `success`, `warning`, `danger`, `outline`.
- Espacements : grilles `gap-4`, sections `space-y-8`, padding de carte `p-5 sm:p-6`.

## Navigation

- Site public : `SiteHeader`, `SiteFooter`, explorer des points d’eau.
- Espace utilisateur, responsable et Super Admin : `DashboardShell`.
- Icônes transmises aux composants client sous forme de clés sérialisables, jamais de composants Lucide.

## Pages publiques

- `/` : hero, promesse, fonctionnement, cartes des points d’eau, plans, FAQ, contact, footer.
- `/toerana-fakana-rano` : recherche, filtres, carte des points d’eau actifs.
- `/toerana-fakana-rano/[slug]` : détail du point d’eau, file publique anonymisée, réservation.
- Pages statiques : `momba-anay`, `ny-fomba-fiasany`, `vidiny`, `fanampiana`, `fanontaniana`, `fifandraisana`, `politika-ny-tsiambaratelo`, `fepetra-fampiasana`.

## Connexion et inscription

- `/miditra` et `/misoratra-anarana` utilisent le même `SiteHeader` et le même `SiteFooter` que les pages publiques.
- Desktop : panneau RANOTSIKA bleu à gauche, formulaire centré et prioritaire à droite ; mobile : formulaire pleine largeur.
- Les champs sont regroupés par intention : identité, toerana, tenimiafina. Les liens de récupération et de bascule de compte restent à proximité de l’action principale.
- Tout le texte visible est en malagasy.

## Espaces connectés

- `/app` : tableau de bord, réservation, mes tickets, points d’eau, notifications, compte, sécurité.
- `/mpitantana` : tableau de bord, filaharana, ajout physique, transitions de file, sécurité.
- `/admin` : tableau de bord, points d’eau, utilisateurs, famandrihana, fandoavana, kaonty, journal, sécurité.

## File d’attente

- Un ticket par point d’eau et par jour local.
- Code affiché : `NNN` ; code technique : `yyyyMMdd-NNN`.
- Statuts visibles : `Miandry`, `Nampandrenesina`, `Manatona`, `Efa tonga`, `Eo am-panompoana`, `Vita`, `Tsy tonga`, `Nofoanana`.
- Les données personnelles des files physiques ne sont jamais exposées publiquement.

## Abonnements

- `MAIMAIM-POANA` : gratuit, 5 réservations.
- `RANOTSIKA PLUS` : 5 000 Ar, 20 réservations.
- `RANOTSIKA UNLIMITED` : 7 000 Ar, illimité.
- Aucune priorité dans la file n’est accordée aux abonnés payants.

## Paiement

- MVP : paiement manuel Mobile Money puis validation Super Admin.
- Numéros administrables dans `/admin/kaonty`.
- Ne jamais prétendre qu’un webhook MVola, Airtel Money ou Orange Money est opérationnel sans vérification fournisseur.

## PWA

- Manifest : nom RANOTSIKA, `lang: mg`, icônes 192/512 et apple-touch-icon.
- Service worker : cache du shell public et des ressources statiques, repli hors ligne `/offline.html`.
- Bandeau hors ligne basé sur `useOffline`.

## À éviter

- Inventer des statistiques, partenaires ou témoignages.
- Afficher des heures ou dates calculées avec `toISOString().slice(0, 10)`.
- Lire `new Date()` ou la base de données dans un composant prerenderisé sans `Suspense`, `io()` ou `instant = false`.
- Passer des fonctions non serveur du serveur vers un composant client.
- Exposer les numéros, noms ou téléphones des personnes en file publique.
