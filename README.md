# SwayCall

Copilote commercial en temps réel. Pendant tes rendez-vous Google Meet, SwayCall écoute la conversation (avec l'accord des participants), la transcrit et te suggère les bons mots au bon moment. Après l'appel, tu retrouves la transcription dans ton espace.

Ce dépôt contient la **V0** : l'application web (auth bêta privée, onboarding, espace client), le backend Supabase et l'extension Chrome (overlay Meet, panneau latéral, capture audio, transcription et suggestions).

## Structure

```
swaycall/
├── apps/
│   ├── web/          Application Next.js 16 (App Router) : espace client + API de l'extension
│   └── extension/    Extension Chrome MV3 (WXT + React)
├── packages/
│   ├── shared/       Types, schémas zod, constantes, moteur de suggestions de démo
│   └── ui/           Tokens de design (couleurs, rayons, ombres) partagés web + extension
├── supabase/         Configuration locale, migrations SQL, modèles d'e-mails
├── scripts/          invite.mjs (gestion de la liste bêta)
└── docs/             Architecture, installation, état de la V0
```

## Démarrage rapide (local)

Prérequis : Node 22+, pnpm 10, Docker (pour Supabase en local), Google Chrome.

```bash
pnpm install
pnpm db:start                          # lance Supabase en local (Docker) et applique les migrations
cp .env.example apps/web/.env.local    # puis colle les clés affichées par db:start
pnpm invite ajouter ton@email.fr       # autorise ton adresse à s'inscrire (bêta privée)
pnpm dev:web                           # http://localhost:3000
pnpm --filter @swaycall/extension build   # extension dans apps/extension/.output/chrome-mv3
```

Puis dans Chrome : `chrome://extensions` > Mode développeur > **Charger l'extension non empaquetée** > `apps/extension/.output/chrome-mv3`.

Les e-mails (invitation, mot de passe oublié) arrivent en local dans Mailpit : http://127.0.0.1:54324.

Le guide complet (Supabase hébergé, Google OAuth, OpenAI, Vercel) est dans [docs/setup.md](docs/setup.md).

## Scripts utiles

| Commande | Rôle |
| --- | --- |
| `pnpm dev:web` | Application web en développement |
| `pnpm dev:extension` | Extension en développement (rechargement auto, ouvre un Chrome dédié) |
| `pnpm build` | Build de tout le monorepo |
| `pnpm typecheck` / `pnpm test` | Vérification TypeScript / tests unitaires |
| `pnpm test:rls` | Contrôle de l'isolation des données entre comptes (Supabase local uniquement) |
| `pnpm db:start` / `db:stop` / `db:reset` | Supabase local |
| `pnpm db:types` | Régénère les types TypeScript de la base |
| `pnpm invite ajouter\|retirer\|liste\|attente` | Liste d'accès à la bêta et inscrits de la liste d'attente |

## Documentation

- [docs/setup.md](docs/setup.md) : installation locale, Supabase, Google OAuth, OpenAI, extension, Vercel
- [docs/architecture.md](docs/architecture.md) : choix techniques et fonctionnement de chaque module
- [docs/etat-v0.md](docs/etat-v0.md) : fonctionnalités livrées, expérimentales, limites connues, tests restants, prochaines étapes
- [CLAUDE.md](CLAUDE.md) : conventions pour les futures interventions

## Sécurité, en bref

- Aucune clé privée dans le frontend, l'extension ou le dépôt. Les clés vivent dans `apps/web/.env.local` (ignoré par git) ou dans les variables d'environnement de l'hébergeur.
- La transcription utilise des **clés OpenAI éphémères** délivrées par le backend, jamais la clé permanente.
- RLS activé sur toutes les tables, stockage des documents privé, inscription limitée aux adresses invitées (contrôle côté serveur par un hook Supabase).
- Avant toute capture réelle, l'utilisateur doit confirmer avoir obtenu l'accord des participants. Cet écran est provisoire et **ne constitue pas une garantie de conformité** : le lancement auprès de vrais clients reste conditionné à la validation du processus de consentement et de conservation des données.
