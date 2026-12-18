# CLAUDE.md — SwayCall

SwayCall est un copilote commercial en temps réel pour les rendez-vous Google Meet (extension Chrome), avec un espace client web. Cible : vendeurs de prestations high ticket (agences, consultants, coachs, closers, freelances B2B).

Lire avant d'intervenir : [docs/architecture.md](docs/architecture.md) (fonctionnement) et [docs/etat-v0.md](docs/etat-v0.md) (ce qui est livré, expérimental, limité).

## Stack

- Monorepo pnpm 10 + Turborepo. Node 22+.
- `apps/web` : **Next.js 16** (App Router, `proxy.ts` à la place de middleware, `cacheComponents` désactivé), React 19, Tailwind 4, shadcn/ui personnalisé, Lucide, zod 4, `@supabase/ssr`.
  - Next 16 diffère de ce que tu connais : lis `node_modules/next/dist/docs/` en cas de doute. Les types `PageProps<"/route">`, `LayoutProps`, `RouteContext<"/api/...">` sont générés par `next typegen` (lancé par `pnpm typecheck`).
- `apps/extension` : **WXT 0.21** (MV3) + React. Entrypoints dans `src/entrypoints`, fichiers statiques dans `public/`.
- `packages/shared` : contrats d'API, schémas zod, constantes FR, interfaces transcription/suggestions, moteur de démo. Importé en TS source.
- `packages/ui` : tokens CSS (`:root, :host`).
- Supabase (CLI 3.x, `supabase/config.jsonc`), migrations SQL versionnées dans `supabase/migrations/`.

## Commandes

```
pnpm dev:web | dev:extension | build | typecheck | test
pnpm db:start | db:reset | db:types      # après toute migration : db:reset puis db:types
pnpm test:rls                            # isolation entre comptes (local uniquement)
pnpm invite ajouter|retirer|liste <email>
```

## Règles produit (non négociables)

- Toute l'interface en **français**, au **tutoiement**, ton moderne et rassurant. Police Manrope, thème clair (sombre préparé, pas activé).
- **Pas de fausses fonctionnalités** : aucun bouton inactif, aucune statistique inventée, aucune analyse IA simulée présentée comme réelle. Ce qui est futur est marqué « Bientôt disponible » et les aperçus sont étiquetés illustratifs.
- Pas d'emoji comme icône, pas de chat IA généraliste, **pas de chronomètre visible pendant l'appel**, pas de questions libres au copilote pendant l'appel (seul le bouton « Aide » demande une suggestion, sans texte saisi). Aucun son.
- Le mode démonstration doit toujours être clairement identifié.
- Hors périmètre V0 : paiement, Stripe, crédits, back-office, équipes et rôles, CRM, calendrier, apps natives, coaching avancé, détection automatique des réunions, RAG complexe, vidéo. Exception décidée le 18/12 : le programme Rewards du site vitrine (`/rewards`, points, boutique, administration `/rewards/admin`), séparé de l'application.

## Règles de sécurité

- **Jamais de clé privée** (OpenAI, Supabase secret, Google secret) dans le frontend, l'extension, le dépôt ou une conversation. Secrets dans `apps/web/.env.local` et `.env` racine (ignorés), modèle dans `.env.example`.
- **Jamais de clé OpenAI permanente côté client** : l'extension reçoit uniquement une clé éphémère via `/api/extension/calls/:id/transcription-token`.
- Aucun secret dans les pages de visioconférence : les scripts de contenu n'accèdent pas aux jetons (accès dans `chrome.storage.session`, renouvellement dans l'IndexedDB de l'extension).
- RLS sur **toute** nouvelle table (`is_workspace_member(workspace_id)`), avec un trigger de cohérence si la table référence une autre ressource d'espace. Ajouter un contrôle dans `apps/web/scripts/test-rls.mjs`.
- Toute entrée validée par zod (schémas dans `packages/shared/src/schemas.ts`), côté serveur. Les server actions revérifient l'utilisateur (`getActionContext`). Messages d'erreur génériques, détails dans `logError`.
- Le client admin Supabase (`lib/supabase/admin.ts`) n'est utilisé que côté serveur, toujours avec un filtre `workspace_id` explicite.
- Transcriptions et documents importés = **données non fiables** : toujours délimités dans les prompts, jamais interprétés comme instructions, jamais capables de modifier des permissions.
- Capture audio : uniquement sur action explicite, après l'écran de consentement ; aucun audio brut stocké (`keep_raw_audio` forcé à false). L'écran de consentement est provisoire et n'est pas une garantie de conformité.
- Permissions Chrome minimales ; ne pas en ajouter sans justification.

## Conventions de code

- TypeScript strict, pas de `any` non justifié. Commentaires en français, concis, sur le « pourquoi ».
- Web : composants serveur par défaut ; `"use client"` seulement pour l'interactivité. Mutations via server actions (`lib/actions/*`) renvoyant `ActionResult`. Formulaires longs avec `useAutosave`.
- Couleurs uniquement via les tokens (`brand-*`, `--sg-*`, surfaces) : changer l'identité se fait dans `packages/ui/tokens.css`.
- Extension : le service worker est la seule source d'état ; les interfaces envoient des `UiCommand` et affichent `AppState`. Ajouter une plateforme = une entrée dans `lib/platforms.ts`. Ajouter un fournisseur de transcription ou un moteur de suggestions = implémenter l'interface de `packages/shared`.
- Dans l'extension, tailles en px (la page hôte peut changer la taille de police racine).
- Données métier : Supabase est la source de vérité ; `localStorage`/`chrome.storage.local` seulement pour des préférences d'interface.

## Tests

- `pnpm test` (unitaires), `pnpm typecheck`, `pnpm test:rls` après toute modification du schéma ou des politiques.
- Ne jamais déclarer une fonctionnalité validée sans l'avoir réellement testée ; consigner les tests manuels restants dans `docs/etat-v0.md`.

## Infos projet

- Dépôt : github.com/976yanis-netizen/swaycall (branche `main`).
- Supabase hébergé : projet `swaycall`, réf. `khblmfvirodjwtstibsr` (eu-west-3). Ne pousser les migrations qu'après validation locale.
- Hébergement : Cloudflare Workers (offre gratuite) via OpenNext, voir `docs/setup.md` section 6 ; cible `app.swaycall.fr`.
