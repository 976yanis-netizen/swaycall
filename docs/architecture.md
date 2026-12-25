# Architecture de la V0

## Vue d'ensemble

```
 Navigateur (app web)            Extension Chrome (MV3)                     Services
 ─────────────────────           ──────────────────────────────            ──────────
 Next.js 16 (App Router)         Popup ┐                                   Supabase
   pages serveur + actions       Overlay Meet (Shadow DOM) ├─ port "ui" ─┐  (Auth, Postgres,
   API /api/extension/*  ◀──────── Panneau latéral ┘                     │   Storage, pg_cron)
        │   Bearer (jetons        Service worker (état, API, suggestions) ◀┘
        │   d'extension hachés)        │ messages
        ▼                              ▼
     Supabase  ◀──────────────  Document hors écran (offscreen)
                                 capture micro + onglet, AudioWorklet 24 kHz
                                 WebSocket ─────────────────────▶ ElevenLabs Scribe / OpenAI Realtime
                                   (clé éphémère fournie par l'API)          (transcription)
```

Principe directeur : chaque brique peut évoluer seule. La capture audio ne connaît pas le fournisseur de transcription, la transcription ne connaît pas le moteur de suggestions, et les interfaces ne font qu'afficher un état central.

## Monorepo

- **pnpm + Turborepo**, deux applications et deux paquets. Pas de paquet `config` séparé : la configuration TypeScript est simple et locale à chaque app.
- `packages/shared` : la seule source des contrats (types d'API extension, schémas zod de validation, constantes métier en français, interfaces `TranscriptionProvider` et `SuggestionEngine`, moteur de démo). Importé directement en TypeScript (pas de build).
- `packages/ui` : tokens CSS (palette verte de la landing, surfaces, couleurs des types de suggestions, ombres). `:root, :host` pour fonctionner aussi dans le Shadow DOM de l'overlay. Un bloc `.dark` est préparé, non activé.

## Application web (`apps/web`)

- **Next.js 16**, `proxy.ts` (ex-middleware) qui rafraîchit la session Supabase et protège les routes privées avec redirection `?next=` sûre (chemins internes uniquement).
- **Rendu serveur par défaut**. Les mutations passent par des *server actions* (`lib/actions/*`) qui revalident l'utilisateur, valident les entrées avec zod et renvoient un `ActionResult` sans détail technique.
- **Accès aux données** : client Supabase de l'utilisateur (RLS) partout côté app. Le client administrateur (clé secrète) est réservé aux routes de l'extension, toujours filtré explicitement par `workspace_id`.
- **UI** : Tailwind 4, composants shadcn/ui personnalisés, Lucide, Manrope (next/font). Orbe animé en CSS pur pour l'identité du copilote.
- **Sauvegarde automatique** (`use-autosave`) pour les formulaires longs (offres, copilotes, préparation, activité).

## Authentification et bêta privée

- Supabase Auth : e-mail + mot de passe, Google, réinitialisation, déconnexion.
- **Restriction côté serveur** : hook Postgres *Before User Created* (`hook_before_user_created`). Toute création de compte (Google, invitation, inscription API) est refusée si l'adresse n'est pas dans `beta_invitations` (non révoquée).
- **Inscription par e-mail = invitation prouvant la possession de l'adresse** : `/inscription` envoie un e-mail d'invitation (`inviteUserByEmail`) dont le lien (`/auth/confirm`, `verifyOtp`) mène au choix du mot de passe. La réponse est toujours la même, invitée ou non, pour ne pas révéler la liste.
- Un trigger `handle_new_user` crée à la première connexion : espace de travail, adhésion, profil (prénom/nom/avatar Google), préférences, profil commercial et notification de bienvenue.

## Données (Supabase / Postgres)

- **Un utilisateur = un espace de travail** via `workspace_members` (unique par utilisateur aujourd'hui). Toutes les données métier portent `workspace_id` : passer aux équipes revient à lever cette unicité et à ajouter des rôles.
- Tables principales : `profiles`, `user_preferences`, `workspaces`, `workspace_members`, `beta_invitations`, `business_profiles`, `offers`, `copilot_profiles` (+ `copilot_profile_offers`, `copilot_profile_knowledge`), `knowledge_sources`, `call_preparations`, `calls`, `transcript_segments`, `suggestions`, `notifications`, `feedback`, `extension_auth_codes`, `extension_sessions`, `ai_usage`, `rate_limit_hits`.
- **RLS sur toutes les tables**, via `is_workspace_member()`. Des triggers empêchent de référencer une ressource d'un autre espace (ex. une offre d'un autre compte). Droits par colonne sur les tables sensibles (on ne peut que marquer une notification comme lue, révoquer une session d'extension, etc.).
- **Stockage** : bucket privé `knowledge`, chemins `workspace_id/source_id/fichier`, politiques basées sur l'espace, 20 Mo max, types autorisés.
- **Base de connaissances prête pour le RAG** : statut `saved` / `pending` / `processing` / `processed` / `error`. En V0 tout est `saved` (« Enregistrée, pas encore analysée »), jamais présenté comme traité par l'IA.
- **Méthodologie commerciale** : champ libre `methodology` + `behavior` (jsonb) sur les profils de copilote, pour accueillir plus tard des cadres (SPIN, MEDDIC…) sans migration lourde.
- **Rétention** : `purge_expired_transcripts()` (pg_cron quotidien) applique la durée choisie dans les paramètres ; `close_stale_calls()` clôture les appels restés ouverts. `keep_raw_audio` est forcé à `false` : aucun audio n'est stocké.
- Les **migrations** sont versionnées dans `supabase/migrations/`. Les types TS sont générés (`pnpm db:types`).

## Extension Chrome (`apps/extension`)

### Association au compte (sans ressaisir de mot de passe)

Flux de type OAuth « authorization code + PKCE » :

1. L'extension génère un vérificateur secret et ouvre `/extension/connecter?challenge=…&state=…&ext=<id>`.
2. L'utilisateur (déjà connecté à l'app) clique sur **Autoriser**. Le serveur enregistre le haché d'un code à usage unique (120 s) lié au défi PKCE et à l'identifiant de l'extension.
3. La page transmet le code au script de contenu « pont » (injecté **uniquement** sur l'origine de l'app), qui le passe au service worker.
4. Le service worker échange code + vérificateur sur `POST /api/extension/token` et reçoit un jeton d'accès (1 h) et un jeton de renouvellement (30 j, rotation à chaque usage). Seuls leurs hachés sont en base.
5. Stockage : jeton d'accès dans `chrome.storage.session` (inaccessible aux scripts de contenu), jeton de renouvellement dans l'IndexedDB de l'extension. Rien sur les pages Meet.
6. Révocation : depuis les paramètres de l'app (sessions d'extension) ou « Déconnecter » dans l'extension.

### État unique, plusieurs surfaces

- Le **service worker** est la source de vérité (`AppState`) : compte, contexte (copilotes, offres, préparations), appel en cours, segments, suggestions, mode d'affichage.
- Popup, overlay et panneau latéral s'y connectent par un port `ui` et ne font qu'afficher l'état et envoyer des commandes. **Changer de surface ne relance jamais l'appel.** Un instantané est gardé dans `chrome.storage.session` pour survivre à un redémarrage du service worker.
- **Overlay** : script de contenu Meet, React dans un Shadow DOM (styles isolés, événements clavier isolés). Pendant l'appel : le prompteur seul (barre + réplique, modes Discret / Prompteur via `ui.display`, Complet = panneau latéral ouvert) ; avant / après : carte de démarrage déplaçable et redimensionnable ; masquable avec languette de réouverture. Détecte la fin du rendez-vous (`hasCallControls` de `lib/platforms.ts`) et prévient le service worker (`meeting/left`). Police injectée dans le document (les `@font-face` sont ignorés dans un Shadow DOM).
- **Panneau latéral** natif (`chrome.sidePanel`), même composant `CopilotApp`.
- **Plateformes** : `lib/platforms.ts` décrit chaque plateforme (détection d'URL de réunion). Teams et Zoom y sont déclarés non pris en charge ; les ajouter ne touche ni l'audio ni l'UI.

### Capture audio

- Démarrage uniquement sur action explicite après l'écran de consentement. `chrome.tabCapture.getMediaStreamId` exige que l'extension ait été « invoquée » sur l'onglet (clic sur l'icône ou raccourci Alt+Maj+S).
- **Document hors écran** (`offscreen.html`, raisons `USER_MEDIA` + `AUDIO_PLAYBACK`) : il survit à la fermeture du popup.
  - Onglet (prospect) : `getUserMedia` avec l'identifiant de flux ; l'audio est **réinjecté vers les haut-parleurs** pour que l'utilisateur continue d'entendre l'appel.
  - Micro (toi) : `getUserMedia` avec annulation d'écho. L'autorisation se donne une fois sur `permission.html` (un document hors écran ne peut pas afficher la demande). Refus géré (transcription du prospect seule, message clair). Changement de périphérique : le micro est repris automatiquement.
  - Chaque source a son `AudioContext` à 24 kHz et un `AudioWorklet` qui produit des trames PCM16 mono de 100 ms + niveau sonore.
- Fermeture/navigation de l'onglet Meet : l'appel est clôturé proprement (`interrupted`). Pause : l'audio n'est plus envoyé (ni transcrit ni facturé).

### Transcription

- Interface `TranscriptionProvider` / flux par source. Implémentation `OpenAIRealtimeStream` : WebSocket `wss://api.openai.com/v1/realtime?intent=transcription`, événements `…input_audio_transcription.delta` (partiel) et `.completed` (final).
- **ElevenLabs Scribe (par défaut)** : `wss://api.elevenlabs.io/v1/speech-to-text/realtime`, PCM 24 kHz, `commit_strategy=turn_prediction` (v3) ; `partial_transcript` / `committed_transcript`, `eager_end_of_turn` déclenche une suggestion anticipée.
- **Clé éphémère** : l'extension demande un accès à `POST /api/extension/calls/:id/transcription-token` ; le serveur vérifie l'appel, les limites, puis crée un *client secret* OpenAI de courte durée. La clé permanente ne quitte jamais le serveur.
- Pas de connexion longue côté serveur : compatible Cloudflare Workers (requêtes courtes uniquement).
- Reconnexion avec délai croissant et nouvel accès à chaque tentative. Détection de tours par le serveur (`server_vad`) ou, pour les modèles qui l'exigent, VAD locale par énergie (`lib/vad.ts`).
- Garde-fous configurables : minutes max par appel, minutes max par jour, débit de requêtes (`check_rate_limit` en Postgres), consommation tracée dans `ai_usage`.
- **Mode démonstration** : si OpenAI n'est pas configuré (ou forcé), aucune capture n'a lieu, une conversation scénarisée est jouée et l'interface l'indique en permanence.
- Segments finalisés envoyés par lots toutes les 15 s, idempotents (`client_id`), consultables ensuite dans « Mes appels ».

### Suggestions

- Interface `SuggestionEngine.suggest(context, latestSegment)`. Le `SuggestionContext` prévoit déjà transcription récente, résumé, profil commercial, offre, copilote, préparation, extraits de connaissances, suggestions précédentes.
- **Moteur de démo** (`DemoSuggestionEngine`) : règles sur le texte normalisé (objection prix, hésitation, signal d'intérêt, objectif, douleur…). Six types de cartes : réponse, objection, question, information importante, signal d'achat, opportunité.
- **Moteur expérimental OpenAI** (`SUGGESTIONS_ENGINE=openai`) : côté serveur (`/suggest`), API Responses avec sortie JSON structurée, contexte métier chargé depuis la base. La transcription et les documents y sont explicitement traités comme **données non fiables** (délimités, jamais interprétés comme instructions), avec interdiction des promesses non autorisées et des techniques trompeuses. Une liste vide est un silence voulu ; seul un échec retombe sur le moteur de démo, sans perturber la capture.
- Retour « utile / pas utile » enregistré par suggestion.

## Assistant de l'espace client

- Panneau à droite dans le cadre de l'app (`components/assistant/*`), état d'ouverture dans `AssistantProvider` (préférence d'interface en `localStorage`). Le contenu principal est un conteneur (`@container`) : ses grilles s'adaptent quand le panneau est ouvert.
- Server actions `lib/actions/assistant.ts` : envoi, historique, suppression, exécution d'une action proposée. Tables `assistant_conversations` et `assistant_messages` (RLS : membre de l'espace **et** auteur ; trigger de cohérence conversation/espace/utilisateur).
- Moteurs : interface `AssistantEngine` (`packages/shared/src/assistant`). `DemoAssistantEngine` (mots-clés + données réelles) et `OpenAIAssistantEngine` (`lib/server/assistant.ts`, API Responses en sortie JSON structurée). Les données de l'utilisateur sont encadrées dans `<donnees_utilisateur>` et traitées comme non fiables.
- Les actions sont seulement **proposées** : chaque contenu est validé par zod à la réception puis revalidé à l'exécution, après un clic de l'utilisateur, via les server actions existantes (RLS appliquée). Pas de lien externe possible (`ASSISTANT_PAGE_PATTERN`).

## Sécurité

- Validation zod de toutes les entrées (actions et API), corps JSON bornés en taille.
- Limitation de débit en base (`check_rate_limit`) sur les routes sensibles (jetons, démarrage d'appel, transcription, suggestions, envois).
- Erreurs : messages génériques en français pour l'utilisateur, détails uniquement dans les logs serveur.
- En-têtes de sécurité (Next config), cookies de session Supabase httpOnly.
- Permissions Chrome minimales : `storage`, `tabCapture`, `offscreen`, `sidePanel`, `activeTab`, `tabs` ; accès hôte limité à Meet et à l'app.
- `EXTENSION_ALLOWED_IDS` restreint en production les extensions autorisées à s'associer.

## Évolutions prévues par la structure

- **Équipes** : `workspace_members` + rôles.
- **RAG** : extraction → segmentation → embeddings (pgvector) à partir de `knowledge_sources`, alimentant `SuggestionContext.knowledge`.
- **Analyse et coaching** : colonne `calls.analysis` (jsonb) et pages déjà prévues dans le détail d'appel, Performances et Coaching.
- **Autres fournisseurs de transcription** : nouvelle implémentation du flux, même interface.
- **Autres types de conversation** : `meeting_type` et les profils de copilote ne sont pas limités à la vente.
