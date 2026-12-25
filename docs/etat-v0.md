# État de la V0

Mis à jour le 25 décembre 2026.

## Fonctionnalités livrées

**Accès et compte**
- Inscription sur invitation (e-mail prouvant la possession de l'adresse, puis choix du mot de passe), connexion e-mail/mot de passe, connexion Google (configuration requise), mot de passe oublié, déconnexion, redirection vers la page demandée après connexion. Pages en deux panneaux (présentation sombre à gauche, formulaire à droite dans le cadre noir de l'app), mot de passe affichable.
- Bêta privée appliquée côté serveur (hook Supabase), pour Google comme pour l'e-mail. Script `pnpm invite` pour gérer la liste.
- Liste d'attente publique (`/liste-attente`, table `waitlist_entries` côté serveur uniquement) : tous les boutons du site y mènent. Seule l'adresse e-mail est demandée (les colonnes prénom et activité restent en base, vides), limite de débit + champ piège, même réponse pour un doublon. `pnpm invite attente` liste les inscrits ; `pnpm invite ajouter` marque l'inscrit comme invité. Testé en local (inscription, doublon, RLS). Premier e-mail après inscription (25/12) : confirme la place sur la liste, demande quelle objection bloque le plus (réponse vers `CONTACT_EMAIL`, par défaut teamswaycall@gmail.com) et contient le lien Rewards, valable 24 h pour une adresse pas encore confirmée (15 min pour une simple connexion). Texte testé en unitaire ; **à vérifier** : réception réelle et réponse.
- Audience du site (17/12) : visites, clics et formulaires envoyés sur `/`, `/en` et `/liste-attente`, sans cookie ni service externe (`/api/mesure`, table `site_events`, empreinte quotidienne avec sel supprimé le lendemain, refus possible sur `/confidentialite`). Tableau de bord interne `/audience`, demandé par Ires, réservé aux comptes de `app_admins` (à ajouter en SQL : `insert into public.app_admins (user_id) select id from auth.users where email = '…';`), lien dans Paramètres. Les comptes connectés ne sont pas comptés. Testé en local sur ordinateur.
- Onboarding en 6 étapes (toi, activité, domaine, offre, objectif, extension) : progression visible, retour arrière sans perte, étapes facultatives passables, reprise là où on s'était arrêté.

**Site d'accueil public** (`/`)
- Aligné sur le positionnement « plateforme de développement commercial » : promesse « Tout ce dont tu as besoin pour transformer tes rendez-vous en clients », signature « Mieux répondre aujourd'hui. Mieux vendre demain. », l'IA présentée comme le moyen et non la promesse.
- Sections (ordre de la maquette du 15/12) : hero avec aperçu animé du prompteur (« Aperçu illustratif »), galerie « Pour qui », **Fonctionnalités** (3 entrées Préparation d'appel / Copilote en direct / Suivi après l'appel, une scène par entrée dans le même cadre : fiche de préparation de démo, visio avec la vraie barre du prompteur en mode démo, suivi de devis aux données fictives dont les lignes apparaissent à 150 ms d'intervalle), **La plateforme** (sélecteur App web / Extension : le contour de la pilule active se trace en 7 s puis l'aperçu bascule ; pause manuelle, suspendu hors écran, onglet masqué ou focus clavier ; pas de rotation en mouvement réduit), « Comment ça marche » (6 étapes, de l'activité à l'après-appel : liste collante à gauche qui suit le défilement, grandes cartes en dégradé vert avec un fait du produit chacune, exemples étiquetés), « Bientôt disponible », appel final, FAQ courte (5 questions), pied de page. Le bandeau défilant des profils a été retiré (absent de la maquette), puis les sections « Au quotidien » (bento), « Notre parti pris » / « En chiffres » et « Confidentialité » à la demande d'Ires ; le lien « Confidentialité » de la navigation et du pied de page a suivi.
- Le portrait de la visio de démo est un personnage 3D du projet (`public/landing/personas/prestataire.webp`) posé dans un décor dessiné en CSS : aucune photo sous licence n'est encore disponible. Pour une vraie photo, remplacer `PROSPECT_PORTRAIT` dans `components/landing/call-scene.tsx`.
- Le bloc « Features 18 » de React Bits Pro n'est pas installé (licence Pro absente) : le bloc d'onglets est une réécriture maison du même principe.
- Aucun logo client, avis ou nombre d'utilisateurs ; données des visuels étiquetées « Exemple ».
- Testé : rendu desktop et mobile (Chromium), aucune erreur console. Rotation App web / Extension (bascule à 7 s après le tracé complet, pause, focus clavier, mouvement réduit), sélection clavier des fonctionnalités et liens de la FAQ et du pied de page vérifiés par script Playwright. Restent à voir à l'œil : Safari, et le pied de page connecté (lien « Mon espace »).
- Navigation (16/12) : pilule en verre avec méga menu « Fonctionnalités » (6 fonctionnalités réelles + encart « Aperçu illustratif », survol ou clic, Échap et clic extérieur ferment), Comment ça marche, FAQ ; à droite Se connecter, Liste d'attente et choix de langue FR / EN (lien vers la même page dans l'autre langue). Sous 1024 px : bouton menu plein écran (fonctionnalités, liens, langue, appels à l'action). Le chevauchement à ~1024 px est corrigé (pilule dans le flux jusqu'à 1280 px).
- Version anglaise (`/en`) : mêmes sections et aperçus, textes traduits (`t("fr", "en")` dans les composants, `components/landing/i18n.ts`), balises hreflang. L'espace connecté, la liste d'attente et les pages de connexion restent en français : les boutons « Join the waitlist » mènent au formulaire français.
- Page Affiliation retirée le 16/12 à la demande d'Ires (« pour l'instant ») : plus de route ni de lien. Elle reste récupérable dans l'historique git (PR #37, `components/landing/affiliate-page.tsx`).
- Testé (16/12) : rendu 1440 / 1280 / 1024 / 390 px en FR et EN, ouverture du méga menu et du sélecteur de langue, menu mobile, aucune erreur console. Restent à voir : Safari, navigation clavier complète du méga menu au lecteur d'écran.

**Espace client**
- Sidebar rétractable (logo, sections, état actif, badge bêta, statut de l'extension, compteur de notifications, accès au compte).
- Accueil (refonte du 17/12, détail dans [accueil-parcours.md](accueil-parcours.md)) : une seule action principale selon une priorité calculée côté serveur (rendez-vous imminent, résultat d'un rendez-vous terminé, prochain rendez-vous à préparer, configuration, planification) ; rendez-vous à venir issus des préparations planifiées ; derniers rendez-vous identifiés (prospect — entreprise, type, durée, résultat ; « Rendez-vous sans nom » renommable) ; configuration du copilote en 5 étapes essentielles + 4 facultatives ; résultats commerciaux (CA signé, contrats, closing = signés ÷ conclus) et activité sur 30 jours, sans tiret ni zéro inventé. Règles testées dans `accueil/home-rules.test.ts`.
  - Agendas Google / Calendly : socle en base (`calendar_connections`, `calendar_events`) et règles de fusion testées, **synchronisation non construite** (affichée « Bientôt disponible »).
  - Tests manuels restants (accueil) : Safari, lecteur d'écran, lectures Supabase réellement en échec ; transcription OpenAI réelle à vérifier sur le Mac.
- Mes appels : liste, recherche, filtres, détail (infos, transcription, suggestions affichées), renommage, suppression. Les analyses futures sont signalées comme telles.
- Préparation d'appel : parcours question par question comme l'onboarding (9 questions, toutes facultatives, réponses enregistrées à chaque « Continuer »), puis fiche dont chaque réponse se modifie seule ; suppression ; date, durée et lien de visio (heure de Paris), objections à anticiper, historique avec le même prospect ; récupérée par l'extension.
- Mon copilote : profils multiples (modèles closing, découverte, négociation, démo, personnalisé), création, modification, duplication, suppression, profil par défaut, ton, comportements, instructions, méthodologie libre, offres et connaissances associées. Onglet « Mon activité » (personnalisation niveau 2).
- Mes offres : même parcours question par question (9 questions, seul le nom est obligatoire) et même fiche, duplication, suppression, objections et réponses. Composant commun : `components/forms/question-editor.tsx`.
- Base de connaissances : texte, notes, scripts, objections, présentations, études de cas, témoignages, fichiers (PDF, texte, Word…, 20 Mo, stockage privé), liens ; recherche, catégories, renommage, association à une offre et à des copilotes, statut « Enregistrée, pas encore analysée ».
- Notifications en base (bienvenue, extension connectée, appel terminé, document importé…), lecture et « tout marquer comme lu ».
- Paramètres : profil, entreprise, e-mail et mot de passe, copilote par défaut, préférences de notifications, durée de conservation des transcriptions, sessions de l'extension (révocation), déconnexion, suppression du compte.
- Aide et feedback (enregistré en base).
- Visite guidée (22/12, `components/product-tour/`) : fenêtre animée en quatre écrans (bienvenue, avant, pendant, après l'appel), ouverte une seule fois à la première arrivée sur l'accueil après l'onboarding, facultative, relançable depuis « Aide et feedback ». Scènes en composants React et CSS, données d'exemple locales, aucune capture ni requête IA. État par compte dans `user_preferences.product_tour_seen_at` (migration `20261222013435_product_tour.sql`, appliquée sur le projet hébergé le 22/12). Les comptes déjà configurés sont marqués « vue » par la migration. Testé en local dans Chromium : onboarding réel, navigation, clavier, passage, reconnexion, relance, mouvement réduit, 7 tailles d'écran. **À vérifier** : Safari, lecteur d'écran.
- **Assistant intégré** (panneau à droite, bouton « Assistant » de la barre latérale ou ⌘J / Ctrl+J) : conversations enregistrées (« Récents »), agrandir, fermer, propositions de départ selon la page. Il lit tes offres, copilotes, préparations et connaissances, et **propose** des actions (créer une préparation, un brouillon d'offre, une source de connaissances, ajouter une instruction au copilote, ouvrir une page) que tu confirmes d'un clic ; rien n'est modifié sans confirmation. Moteur OpenAI dès que `OPENAI_API_KEY` est renseignée, sinon mode démonstration affiché comme tel (mots-clés + tes données, sans IA). Limites : 20 messages / 5 min, 200 / jour (`ASSISTANT_MAX_DAILY`).
- Performances : résultats commerciaux réels (90 jours) à partir des résultats saisis sur les appels, activité sur la même période hors démonstrations, analyses futures regroupées sous une seule mention « Bientôt disponible ». Coaching : page « Bientôt disponible » avec un seul exemple, explicitement marqué comme illustratif.
- Résultat commercial d'un appel (Contrat signé + montant facultatif, Opportunité en cours, Relance prévue, Opportunité perdue) : saisie sur l'accueil et sur la page de l'appel.

**Extension Chrome**
- Association au compte sans mot de passe (code temporaire + PKCE), renouvellement automatique, déconnexion, révocation.
- Popup, overlay Meet (déplacer, réduire, agrandir, masquer, rouvrir), panneau latéral natif ; même session partout.
- **Refonte de l'interface pendant l'appel (17/12)** : principe « intervenir au bon moment, se faire oublier le reste du temps ».
  - **Barre du prompteur** : logo, indicateur d'état (point + un mot, détail en infobulle : En écoute, En pause, Démo, Connexion…, Reconnexion…, Micro non capté, Écoute interrompue, Désactivé), navigation entre suggestions (seulement si la réplique est affichée et qu'il y en a plusieurs), **Aide** (remplacée par **Reprendre** pendant la pause), menu **⋯**. Plus de bouton Pause, replier, carte ou fermer dans la barre.
  - **Menu ⋯** (même menu dans le prompteur, le panneau et le popup) : Affichage **Discret / Prompteur / Complet**, Mettre en pause / Reprendre, Masquer SwayCall (Alt+Maj+H), Paramètres, **Désactiver le copilote** (icône d'alimentation, confirmation « Ton rendez-vous continuera normalement »). Le gros bouton rouge « Terminer » a disparu. Clavier : flèches, Échap, focus rendu au bouton.
  - **Paramètres** (dans le menu) : thème clair / sombre, taille du texte (petite / normale / grande), position du prompteur (gauche / centre / droite), lecture guidée, repli automatique (1 min), fin automatique. Préférences locales (`chrome.storage.local`, clé `prefs`), partagées entre les surfaces.
  - **Réplique** : contexte discret (catégorie courte « Objection », « Signal d'intérêt », « Découverte »… + titre s'il apporte quelque chose), réplique dominante entre guillemets, mots clés surlignés, largeur qui suit le texte, « **Pourquoi cette réponse ?** » (raisonnement + propos du prospect ; « Contexte » s'il n'y a pas de réplique). Épingler et replier n'apparaissent qu'au survol. Repliée, il reste une pastille dans la barre (catégorie de la dernière suggestion) pour la rouvrir.
  - **Modes** : Discret = la barre seule, une nouvelle suggestion s'annonce par la pastille (aperçu au clic, et affichage direct après Aide) ; Prompteur = par défaut ; Complet = prompteur + panneau latéral (ouvert dans la foulée du clic ; revenir à Discret ou Prompteur ferme le panneau). Changer de mode ne touche jamais à la capture.
  - **Mode démonstration** : une seule indication par surface (l'état « Démo » avec infobulle « aucune conversation réelle n'est captée ») ; le message et la pastille en double ont été retirés.
  - **Panneau latéral** : en-tête logo + état + ⋯ (Aide seulement si le prompteur est masqué, pour éviter le doublon) ; onglets Suggestions / Transcription soulignés (compteur seulement pour les suggestions arrivées pendant la lecture de la transcription) ; suggestion actuelle mise en avant, épinglées puis précédentes en lignes compactes dépliables ; transcription en lignes regroupées par interlocuteur (filet vert pour toi), défilement qui suit la conversation sauf si tu remontes lire (bouton « Derniers échanges »). Plus de rangées de boutons en bas ; ligne copilote / offre déplacée en tête du menu.
  - **Fin automatique du rendez-vous** : une fois le bouton « Quitter l'appel » de Meet repéré, sa disparition pendant 5 s clôt la session comme « Désactiver » (envois terminés, appel enregistré, message « Rendez-vous terminé »). Si Meet change ses attributs, rien n'est déclenché (désactivation manuelle). Désactivable dans les paramètres. **À vérifier** sur un vrai Meet (sélecteur `jsname="CQylAd"` + libellés FR/EN).
  - Pendant l'appel, la réunion n'accueille que le prompteur ; la carte flottante sert au démarrage et à l'après-appel (double-clic sur son en-tête pour l'agrandir). Au démarrage, le panneau latéral ne s'ouvre plus d'office (mode Prompteur par défaut).
  - Captures : `apercus/extension-refonte/` (dossier du projet).
- Testé en démo sur une fausse page Meet (Chromium, API factice, 11 contrôles automatisés le 17/12) : réplique, un seul « Démo », menu, paramètres, thème sombre, mode discret et pastille, mode complet (panneau ouvert puis refermé par le changement de mode), transcription qui ne ramène pas en bas pendant la relecture, pause / reprendre, masquer, confirmation, fin automatique en quittant la réunion. **À vérifier** sur un vrai Meet : superposition avec les éléments de Meet en haut de l'écran, raccourci Alt+Maj+H, ouverture du panneau latéral depuis le menu, Aide avec le moteur OpenAI, états de capture réels (micro refusé, reconnexion).
- Sélection de la préparation, du copilote, de l'offre, saisie rapide du prospect.
- Écran de consentement avant toute capture réelle (case obligatoire, mention « pas une garantie de conformité »).
- Capture micro + onglet séparées, son de la réunion conservé, indicateurs de capture, pause/reprise, arrêt, fermeture d'onglet, refus du micro, changement de périphérique.
- Transcription OpenAI en temps réel (partiels et finaux, par source, reconnexion, limites) ; segments sauvegardés et visibles dans l'app.
- Mode démonstration clairement identifié ; six types de cartes de suggestions ; retour utile / pas utile enregistré.

### Programme Rewards (site vitrine, 18/12)

- Remplace la page Affiliation (`/affiliation` redirige vers `/rewards`). Vit entièrement sur le site vitrine : aucune page de l'application n'est modifiée.
- Compte Rewards distinct du compte SwayCall : connexion par lien e-mail à usage unique (15 min, jeton stocké en empreinte, consommé au clic sur un bouton pour résister aux antivirus de messagerie), cookie `sc_rewards` httpOnly de 30 jours. E-mails envoyés par l'API Resend (`RESEND_API_KEY`) ; sans clé en local, le lien s'affiche dans la console du serveur.
- Inscription commune avec la liste d'attente (`enrollMember`) : une adresse = une entrée de liste d'attente + un membre. Les inscrits existants sont repris par la migration et reçoivent leurs points à leur première connexion.
- Espace membre `/rewards/espace` : vue d'ensemble (solde, palier, progression), missions (automatiques, questionnaire validé à l'envoi, preuve vérifiée par l'équipe ; permanentes, hebdomadaires, répétables, événements avec multiplicateur), boutique (drops, stocks, limite par membre, échange transactionnel en SQL), parrainage, classement (mois et général, pseudonyme, retrait possible), historique.
- Administration `/rewards/admin` (comptes `app_admins`) : statistiques, validations, membres (ajustement, suspension), missions, récompenses avec visuel (stockage public `rewards`), échanges (remise, annulation remboursée), parrainages signalés, événements, réglages. Actions tracées dans `rewards_admin_log`.
- Anti-fraude : points après confirmation de l'adresse, adresses jetables refusées, adresse canonique (Gmail), limite d'inscriptions par réseau, empreintes salées réseau et appareil, parrainages signalés en attente de décision, période de vérification et plafond hebdomadaire, grand livre à clé unique (pas de double attribution).
- Testé en local le 18/12 (Playwright) : inscription depuis `/rewards` et un lien de parrainage, connexion par lien, questionnaire (+50), retour produit validé, partage refusé avec motif, parrainage signalé « même réseau » puis accepté (+150 parrain, +50 filleul), échange « Accès anticipé » (stock 100 → 99, adresse ajoutée à `beta_invitations`), variante `+` d'une adresse existante sans doublon. `pnpm test:rls` : 82 contrôles, dont les tables et fonctions Rewards.
- Limites : les avantages d'abonnement (mois offerts, réductions, heures) sont réservés jusqu'à l'existence de la facturation ; association à un compte SwayCall seulement avec la même adresse ; « Suivre sur LinkedIn / X » est vérifié à la main (pas d'API d'abonnés) ; site en français uniquement. Captures : `apercus/rewards/`.

## Fonctionnalités expérimentales

- **Moteur de suggestions OpenAI** (`SUGGESTIONS_ENGINE=openai`), désactivé par défaut, signalé « expérimental » dans l'extension.
- **Moteur temps réel** (décembre 2026) : transcription ElevenLabs Scribe v3 (jeton à usage unique, prédiction de fin de phrase) ; **mémoire de l'appel** depuis le début (résumé structuré mis à jour en fond toutes les ~8 phrases ou 90 s par `/api/extension/calls/:id/memory`, gardé dans l'extension, rien en base) envoyée avec chaque suggestion ; **anticipation** : suggestion préparée pendant que le prospect parle (toutes les ~1,5 s et à la fin de phrase prévue), affichée tout de suite si la phrase finale est presque identique ; **repère instantané** (« Repère : Objection tarifaire »…) par mots-clés, affiché comme simple repère ; contexte commercial mis en cache 5 min et `prompt_cache_key` par appel. Testé contre une API factice : suggestion affichée 31 ms après la fin de phrase quand l'anticipation correspond, ~1,2 s sinon (délai du faux serveur). **À tester** sur un vrai appel : ElevenLabs réel (non joignable depuis mon environnement), qualité des suggestions anticipées.
- **Fil logique (25/12)**, après le premier vrai appel (22/12, 39 min transcrites, 82 suggestions) :
  - l'IA reçoit ses 6 dernières répliques avec la mention « reprise » ou non par le vendeur, 20 phrases récentes au lieu de 12 et la fin des longues phrases (avant : le début) ;
  - la mémoire de l'appel tient la situation (qui présente quoi à qui), l'étape, le sujet en cours et les points à creuser ;
  - aucune suggestion sur un mot de remplissage (« Hop. », « Ouais. ») ni réplique équivalente à une récente ; si le prospect enchaîne pendant la réponse, seule la dernière phrase compte (`lib/thread-rules.ts`) ;
  - silence de l'IA respecté : le moteur à mots-clés ne sert plus que si l'IA est injoignable (`failed`).
  - Règles et parcours testés avec une fausse API (`lib/background.test.ts`). **À vérifier** sur un vrai appel : la qualité des répliques avec le vrai modèle.
- **Clôture d'appel (25/12)** : l'extension réessaie jusqu'à confirmation du serveur, y compris au redémarrage de Chrome ; en secours, la base clôt après 1 h sans activité avec la durée réelle (`20261225194343_close_stale_calls.sql`, appliquée sur le projet hébergé le 25/12).
- **Transcription réelle** : ElevenLabs validé sur le vrai appel du 22/12 ; repli OpenAI Realtime pas encore validé.

## Limites connues

- **Offre gratuite Cloudflare Workers : 10 ms de calcul par requête**, alors que les routes de l'extension en prennent environ 14. Pendant l'appel du 22/12, Cloudflare a coupé une partie des requêtes (`exceededCpu`), dont des suggestions, la mémoire et la fin d'appel. Les requêtes ont été espacées le 25/12, mais seule une offre payante (ou des routes hors Next.js) supprime la cause.
- La transcription utilise une connexion WebSocket authentifiée par clé éphémère (sous-protocole `openai-insecure-api-key`), méthode navigateur prévue par OpenAI mais à confirmer lors du premier test réel. Repli possible : WebRTC, même clé éphémère.
- Démarrage d'une écoute réelle depuis l'overlay : Chrome exige un clic sur l'icône de l'extension (ou Alt+Maj+S) avant de pouvoir capter l'onglet. L'interface le dit clairement si besoin.
- Le micro doit être autorisé une fois sur une page dédiée de l'extension.
- Un seul interlocuteur « Prospect » : plusieurs participants distants ne sont pas distingués.
- Le moteur de démo repose sur des mots-clés ; il ne comprend pas la conversation.
- L'analyse de site internet et l'analyse des documents ne sont pas encore développées (statut affiché « pas encore analysée »).
- Si le service worker de Chrome redémarre pendant une démonstration, la suite du scénario simulé peut s'interrompre (l'appel reste enregistré). Sans effet sur l'écoute réelle.
- Le logo est une approximation en attendant le SVG officiel.
- Fuseau horaire d'affichage fixé à Europe/Paris.
- Assistant : réponses non diffusées en continu (affichées d'un bloc), pas de lecture du contenu des fichiers importés (titres et textes saisis seulement). Le moteur OpenAI a été testé contre un faux serveur local, **pas encore avec la vraie API** (à tester avec ta clé).
- Le service d'e-mails intégré de Supabase hébergé est très limité : un SMTP est nécessaire pour la bêta.

## Validation des 20 scénarios

Légende : **Testé** = exécuté automatiquement dans un vrai Chrome (headless) contre Supabase local ; **Partiel** = une partie testée ; **À tester** = nécessite un service externe ou ton matériel.

| # | Scénario | Statut |
| --- | --- | --- |
| 1 | Un utilisateur invité peut créer un compte | Testé (invitation, e-mail, mot de passe) ; refus d'une adresse non invitée testé |
| 2 | Connexion Google ou e-mail | E-mail testé ; Google **à tester** (identifiants OAuth requis) |
| 3 | Terminer ou reprendre l'onboarding | Testé (retour arrière sans perte inclus) |
| 4 | Accès à l'espace personnel | Testé (19 pages, aucune erreur console) |
| 5 | Créer et modifier plusieurs offres | Testé via l'interface (voir ci-dessous) |
| 6 | Plusieurs profils de copilote | Testé via l'interface |
| 7 | Enrichir la base de connaissances | Testé via l'interface |
| 8 | Importer et retrouver un document privé | Testé : dépôt, lecture par le propriétaire, refus pour un autre compte et en accès public |
| 9 | Préparer un rendez-vous | Testé via l'interface |
| 10 | Installer et associer l'extension | Testé (chargement non empaqueté, association complète) |
| 11 | Ouvrir le copilote pendant un appel Meet | Partiel : testé sur une page Meet simulée ; **à tester** sur une vraie réunion |
| 12 | Basculer overlay / panneau latéral sans perdre la session | Partiel : même session vérifiée dans les deux interfaces ; ouverture du panneau par Chrome **à tester** à la main |
| 13 | Démarrer / arrêter une capture autorisée | Partiel : démarrage, pause, arrêt testés en mode démo ; capture micro + onglet **à tester** |
| 14 | Transcription en temps réel | **À tester** avec ta clé OpenAI (non joignable depuis mon environnement) |
| 15 | Suggestions simulées | Testé |
| 16 | Terminer le rendez-vous | Testé |
| 17 | Retrouver l'appel et sa transcription | Testé |
| 18 | Données conservées après reconnexion | Testé (nouvelle session, appel retrouvé) |
| 19 | Un autre utilisateur ne peut pas accéder aux données | Testé (`pnpm test:rls` : 25 contrôles) |
| 20 | Futur clairement distingué du disponible | Vérifié visuellement (Performances, Coaching, analyses d'appel, statut des connaissances) |

## Tests manuels restants (ton côté)

1. **Google OAuth** : connexion avec une adresse invitée, puis avec une adresse non invitée (message de refus).
2. **Vraie réunion Meet** avec un participant prévenu et d'accord :
   - démarrer l'écoute depuis l'icône SwayCall, autoriser le micro à la première utilisation ;
   - vérifier que tu entends toujours ton interlocuteur ;
   - vérifier la transcription des deux voix (« Toi » / « Prospect »), les partiels puis les finaux ;
   - fermer le popup, basculer overlay ↔ panneau latéral : la transcription continue ;
   - couper le Wi-Fi quelques secondes : reconnexion ;
   - débrancher / changer de casque ;
   - terminer, puis retrouver l'appel et la transcription dans l'app.
3. **Refus du micro** : refuser l'autorisation, vérifier que le prospect reste transcrit et que le message s'affiche.
4. **Limites** : baisser `TRANSCRIPTION_MAX_SESSION_MINUTES` à 1 et vérifier l'arrêt propre.
5. **Moteur expérimental** : `SUGGESTIONS_ENGINE=openai`, vérifier la pertinence et le repli en cas d'erreur.
6. **Supabase hébergé** : migrations poussées, hook activé, e-mails reçus via SMTP.
7. **Rewards en ligne** : après la migration `20261218151714_rewards.sql` (appliquée le 18/12) et le secret `RESEND_API_KEY`, s'inscrire sur `/rewards`, recevoir le lien, ouvrir l'espace ; publier les missions sociales (liens LinkedIn et X) et les récompenses depuis `/rewards/admin`.

## Prochaines étapes techniques

1. Valider la transcription réelle sur Meet et ajuster (latence, VAD, qualité en français).
2. Configurer Google OAuth et un SMTP, puis pousser les migrations sur le projet hébergé.
3. Logo SVG officiel et icônes de l'extension.
4. Extraction du contenu des documents et liens, puis embeddings (pgvector) et recherche pour alimenter les suggestions (RAG simple).
5. Faire évoluer le moteur de suggestions : contexte complet (offre, préparation, connaissances), résumé glissant de la conversation, évaluation sur des transcriptions de test.
6. Compte rendu automatique après l'appel (`calls.analysis`), puis premiers indicateurs de Performances.
7. Processus de consentement définitif (information des participants, mentions, durée de conservation validée) avant toute ouverture à de vrais clients.
8. Publication de l'extension sur le Chrome Web Store : dossier prêt dans [chrome-web-store.md](chrome-web-store.md) (fiche, captures, permissions, politique de confidentialité complétée), reste l'envoi et l'identifiant dans `EXTENSION_ALLOWED_IDS`. Puis Teams et Zoom via `lib/platforms.ts`.
9. Déploiement Cloudflare Workers (`pnpm cf:deploy`, voir setup.md section 6), domaine `app.swaycall.fr`, monitoring des erreurs.
