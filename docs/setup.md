# Installation et configuration

Ce guide couvre, dans l'ordre : le démarrage local, Supabase hébergé, Google OAuth, OpenAI, l'extension Chrome et le déploiement sur Vercel.

Où vont les secrets :

| Fichier | Contenu | Versionné ? |
| --- | --- | --- |
| `apps/web/.env.local` | Variables de l'application web (Supabase, OpenAI, limites) | Non (ignoré) |
| `.env` (racine) | Secrets lus par la CLI Supabase locale (Google OAuth) | Non (ignoré) |
| `apps/extension/.env` | `WXT_APP_URL` uniquement (aucun secret) | Non |
| `.env.example` | Modèle commenté de toutes les variables | Oui |

Ne colle jamais une clé dans un fichier versionné, dans le code ou dans une discussion. Si c'est arrivé, révoque-la et crée-en une nouvelle.

---

## 1. Démarrage local

Prérequis : Node 22+, pnpm 10 (`corepack enable`), Docker Desktop lancé, Google Chrome.

```bash
git clone https://github.com/976yanis-netizen/swaycall.git && cd swaycall
pnpm install
pnpm db:start
```

`db:start` démarre Supabase dans Docker, applique les migrations de `supabase/migrations/` et affiche les URL et les clés locales. Ensuite :

```bash
cp .env.example apps/web/.env.local
```

Dans `apps/web/.env.local`, renseigne :

- `NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=` la clé « Publishable » affichée par `db:start`
- `SUPABASE_SECRET_KEY=` la clé « Secret » affichée par `db:start`
- `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=false` tant que Google OAuth n'est pas configuré (voir section 3)

Autorise ton adresse puis lance l'app :

```bash
pnpm invite ajouter ton@email.fr
pnpm dev:web
```

Ouvre http://localhost:3000/inscription, saisis ton adresse : l'e-mail d'invitation arrive dans **Mailpit** (http://127.0.0.1:54324). Le lien te fait choisir ton mot de passe puis t'amène à l'onboarding.

Autres URL locales : Supabase Studio http://127.0.0.1:54323 (tables, utilisateurs, stockage).

Pour repartir d'une base vide : `pnpm db:reset` (efface toutes les données locales).

## 2. Supabase hébergé

Le projet `swaycall` existe déjà (région eu-west-3, référence `khblmfvirodjwtstibsr`).

1. **Migrations** : déjà appliquées le 14 décembre 2026 (21 tables, RLS partout, bucket privé, tâches pg_cron). Pour les prochaines migrations :
   ```bash
   npx supabase login
   npx supabase link --project-ref khblmfvirodjwtstibsr
   npx supabase db push
   ```
2. **Activer le hook bêta** : Dashboard > Authentication > Hooks > *Before User Created* > Postgres function `public.hook_before_user_created`. Sans ce hook, n'importe qui pourrait s'inscrire.
3. **URL** : Authentication > URL Configuration
   - Site URL : `https://app.swaycall.fr` (ou `http://localhost:3000` tant que tu travailles en local)
   - Redirect URLs : `https://app.swaycall.fr/**` et `http://localhost:3000/**`
4. **E-mails** : Authentication > Emails > Templates. Copie le contenu de `supabase/templates/invite.html`, `recovery.html` et `confirmation.html` dans les modèles correspondants (Invite user, Reset password, Confirm signup), avec les sujets en français. Les liens pointent vers `/auth/confirm`, indispensable au bon fonctionnement.
5. **Envoi d'e-mails** : le service intégré de Supabase est très limité (quelques e-mails par heure). Pour la bêta, configure un SMTP (Resend, Brevo, Postmark…) dans Authentication > Emails > SMTP Settings.
6. **Mot de passe** : Authentication > Providers > Email : longueur minimale 8, « Confirm email » activé.
7. **Tâches planifiées** : la migration active `pg_cron` (purge des transcriptions selon la durée de conservation choisie, clôture des appels abandonnés). Vérifie dans Database > Extensions que `pg_cron` est bien activé.
8. Récupère l'URL et les clés (Project Settings > API Keys) et mets-les dans les variables de l'environnement qui pointe vers ce projet.

Inviter des bêta-testeurs sur le projet hébergé : mets l'URL et la clé secrète du projet hébergé dans `apps/web/.env.local` (ou exporte-les) puis `pnpm invite ajouter adresse@exemple.fr`. Tu peux aussi insérer une ligne dans la table `beta_invitations` depuis le Table Editor.

Liste d'attente du site : `pnpm invite attente` affiche les inscrits (table `waitlist_entries`, visible aussi dans le Table Editor). Pour en faire entrer un : `pnpm invite ajouter son@email.fr`, puis préviens-le qu'il peut activer son accès sur `/inscription`.

## 3. Google OAuth

1. Google Cloud Console > APIs & Services > **OAuth consent screen** : type External, nom « SwayCall », e-mail d'assistance, domaine `swaycall.fr`. Ajoute les testeurs tant que l'app n'est pas publiée.
2. **Credentials > Create credentials > OAuth client ID** > Web application.
   - Authorized JavaScript origins : `http://localhost:3000`, `https://app.swaycall.fr`
   - Authorized redirect URIs :
     - local : `http://127.0.0.1:54321/auth/v1/callback`
     - hébergé : `https://khblmfvirodjwtstibsr.supabase.co/auth/v1/callback`
3. **Local** : crée `.env` à la racine du dépôt (jamais versionné) :
   ```
   SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID=...apps.googleusercontent.com
   SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET=...
   ```
   puis `pnpm db:stop && pnpm db:start`.
4. **Hébergé** : Dashboard > Authentication > Providers > Google : colle le Client ID et le Client secret.
5. Passe `NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=true`.

La restriction bêta s'applique aussi à Google : une adresse Google non invitée est refusée par le hook et voit un message explicite.

## 4. OpenAI (transcription réelle et suggestions expérimentales)

Sans clé, tout fonctionne en **mode démonstration** (conversation simulée, clairement signalée).

1. Crée une clé sur https://platform.openai.com/api-keys (idéalement dans un projet dédié « SwayCall », avec une limite de dépense mensuelle définie dans Settings > Limits).
2. Dans `apps/web/.env.local` :
   ```
   OPENAI_API_KEY=sk-...
   OPENAI_TRANSCRIPTION_MODEL=gpt-live-transcribe
   OPENAI_TRANSCRIPTION_LANGUAGE=fr
   TRANSCRIPTION_MAX_SESSION_MINUTES=60
   TRANSCRIPTION_MAX_DAILY_MINUTES=180
   ```
3. Redémarre `pnpm dev:web`. Dans l'extension, le mode « Écoute réelle » devient disponible.
4. Suggestions générées par l'IA (expérimental, désactivé par défaut) : `SUGGESTIONS_ENGINE=openai`, `OPENAI_SUGGESTIONS_MODEL=gpt-5.4-mini`, `SUGGESTIONS_MAX_DAILY=4000`. En cas d'erreur, l'extension revient automatiquement au moteur de démonstration. La mémoire de l'appel (résumé mis à jour en fond) utilise `OPENAI_MEMORY_MODEL` (par défaut le modèle des suggestions).

### Transcription ElevenLabs (recommandée, la plus rapide)

Avec `ELEVENLABS_API_KEY` (Worker : type **Secret**), la transcription passe par ElevenLabs Scribe (`ELEVENLABS_STT_MODEL`, par défaut `scribe_v3_live`) : texte partiel en ~0,1 s et détection de fin de phrase. Le serveur crée un jeton à usage unique (15 min) via `POST /v1/single-use-token/realtime_scribe` ; la clé reste sur le serveur. `TRANSCRIPTION_PROVIDER=openai` force OpenAI. Sans clé ElevenLabs, OpenAI est utilisé.

La clé reste sur le serveur. L'extension reçoit uniquement une clé éphémère (quelques minutes) pour ouvrir la connexion de transcription.

Pour forcer le mode démo même avec une clé : `TRANSCRIPTION_FORCE_DEMO=true`.

## 5. Extension Chrome (installation locale)

```bash
# URL de l'app que l'extension doit utiliser (par défaut http://localhost:3000)
echo "WXT_APP_URL=http://localhost:3000" > apps/extension/.env
pnpm --filter @swaycall/extension build
```

1. Chrome > `chrome://extensions` > active le **Mode développeur**.
2. **Charger l'extension non empaquetée** > sélectionne `apps/extension/.output/chrome-mv3`.
3. Épingle l'icône SwayCall dans la barre d'outils.
4. Clique sur l'icône > **Connecter mon compte** > autorise l'extension dans l'onglet SwayCall qui s'ouvre (tu dois être connecté à l'app).
5. Rejoins une réunion Google Meet. Pour l'écoute réelle, **démarre depuis l'icône SwayCall** (ou Alt+Maj+S) : Chrome n'autorise la capture d'un onglet qu'après un clic sur l'extension.
6. Au premier démarrage réel, autorise le micro sur la page qui s'ouvre (une seule fois).

Après chaque modification du code : relance le build puis clique sur « Recharger » dans `chrome://extensions`. En développement, `pnpm dev:extension` recharge tout seul (il ouvre un Chrome séparé).

Production : `pnpm --filter @swaycall/extension zip:store` produit l'archive pour le Chrome Web Store, déjà réglée sur `https://app.swaycall.fr`. La publication (fiche, permissions, identifiant définitif dans `EXTENSION_ALLOWED_IDS`, lien d'installation dans l'app) est décrite dans [chrome-web-store.md](chrome-web-store.md).

## 6. Mise en ligne sur Cloudflare Workers (offre gratuite)

L'application web tourne sur Cloudflare Workers grâce à l'adaptateur OpenNext (`@opennextjs/cloudflare`, config dans `apps/web/wrangler.jsonc` et `apps/web/open-next.config.ts`). Aucune connexion longue côté serveur : la transcription passe directement de l'extension au service de transcription (ElevenLabs ou OpenAI).

Commandes (dans `apps/web`) :

- `pnpm cf:preview` : build Cloudflare puis aperçu local dans le moteur Workers (http://localhost:8787).
- `pnpm cf:deploy` : build puis mise en ligne sur le compte Cloudflare connecté (`npx wrangler login` la première fois).

Points d'attention :

- **Toujours construire depuis une copie propre**, sans `apps/web/.env.local` : OpenNext embarque les fichiers `.env*` présents au moment du build dans le worker, et Next y fige les `NEXT_PUBLIC_*`. Exemple : `git worktree add ../swaycall-deploy main`, puis dans `../swaycall-deploy/apps/web` un fichier `.env.production` avec uniquement les valeurs publiques :
  ```
  NEXT_PUBLIC_SUPABASE_URL=https://khblmfvirodjwtstibsr.supabase.co
  NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
  NEXT_PUBLIC_APP_URL=https://<url du worker ou app.swaycall.fr>
  NEXT_PUBLIC_GOOGLE_AUTH_ENABLED=false
  ```
- **Les secrets se mettent dans Cloudflare**, jamais dans un fichier du build : tableau de bord Cloudflare > Workers > `swaycall-web` > Settings > Variables and Secrets, type « Secret » : `SUPABASE_SECRET_KEY` (obligatoire), puis `OPENAI_API_KEY` et les autres variables serveur de `.env.example` au besoin. Pour le programme Rewards : `RESEND_API_KEY` (clé API Resend, domaine swaycall.fr vérifié), qui envoie les liens de connexion.
- Une variable `NEXT_PUBLIC_*` modifiée demande un nouveau build et un nouveau déploiement.
- Le `proxy.ts` (rafraîchissement de session) tourne en mode Node, signalé « expérimental » par OpenNext : testé en local avec `pnpm cf:preview` (connexion, pages protégées, server actions).
- Après la mise en ligne : Supabase > Authentication > URL Configuration, mets la Site URL sur l'adresse publique et ajoute `<adresse>/**` aux Redirect URLs. Même chose pour les origines Google OAuth quand il sera activé, et `WXT_APP_URL` pour l'extension.
- Domaine personnalisé : Workers > `swaycall-web` > Settings > Domains & Routes > Add custom domain (le domaine doit être géré par Cloudflare), puis rebuild avec le nouveau `NEXT_PUBLIC_APP_URL`.
