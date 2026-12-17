# Accueil et parcours utilisateur

Refonte du 17 décembre 2026. L'accueil ne présente plus des fonctionnalités : il propose **une** prochaine action, calculée côté serveur à partir des données réelles du compte, puis le contexte utile (rendez-vous à venir, derniers rendez-vous, configuration, résultats).

Code : `apps/web/src/app/(app)/accueil/` (`home-rules.ts` = règles pures testées, `dashboard-data.ts` = lectures Supabase, `home-dashboard.tsx` = affichage).

## Hiérarchie

| Zone | Contenu |
| --- | --- |
| En-tête | « Bonjour / Bonsoir / Bienvenue, prénom. » + une phrase factuelle (rendez-vous du jour, prochain rendez-vous, ou ce qu'il reste à faire) + date du jour. |
| Carte principale (colonne gauche) | La seule action principale (voir priorités). |
| À venir | Liste compacte des autres rendez-vous planifiés (4 max), avec état de préparation. |
| Derniers rendez-vous | 5 derniers appels identifiés (prospect — entreprise, type, date, durée) avec une seule pastille : résultat, « Résultat à renseigner », « Démo ». |
| Colonne droite | Configuration du copilote, résultats commerciaux, activité 30 jours, évaluations des suggestions. L'ordre dépend de la maturité (résultats en premier pour un utilisateur expérimenté). |

## Priorité de la prochaine action

1. **Rendez-vous imminent** (≤ 15 min ou en cours) : « Rejoindre le rendez-vous » (lien de visio) + « Revoir ma préparation ». Passe avant la configuration incomplète.
2. **Rendez-vous réel terminé depuis moins de 24 h sans résultat** : « Quel a été le résultat de ton rendez-vous avec Thomas ? » avec les 4 résultats en un clic (montant facultatif pour un contrat signé).
3. **Prochain rendez-vous planifié** : « Préparer mon rendez-vous avec Thomas » (rien de préparé), « Reprendre ma préparation » (commencée), ou « Ton rendez-vous est préparé » + « Revoir ma préparation ».
4. **Configuration essentielle incomplète** : « Personnaliser mon copilote » (nouvel utilisateur) ou « Continuer ma configuration ».
5. **Rien de planifié** : « Planifier un rendez-vous ».

Préparation « prête » = objectif + contexte ou besoins connus ; « commencée » = au moins un champ de fond rempli.

## Configuration du copilote

Étapes essentielles (comptées dans « X sur 5 étapes essentielles ») : activité décrite (≥ 30 caractères), clients idéaux, une offre avec description ou bénéfices, arguments commerciaux, extension connectée.
Pour aller plus loin : tarifs (prix d'une offre), objections fréquentes, base de connaissances, simulation (un appel démo ou réel terminé).
Bientôt disponible (non comptées, non cliquables) : connexion d'agenda, pré-remplissage depuis le site.

Une étape n'est validée que si l'information est réellement renseignée ; une lecture en échec rend l'avancement « indisponible » sans valider l'étape. Aucun pourcentage n'est affiché.
Tant que l'essentiel est incomplet, la carte est grande et ne peut pas être masquée. Une fois l'essentiel terminé, elle devient une ligne « Copilote configuré » (masquable, avec Annuler et Réafficher) ; elle disparaît quand tout est fait. La configuration reste accessible depuis Mon copilote, Mes offres, Base de connaissances.

## Statistiques

- Activité (30 jours, appels réels uniquement) : rendez-vous accompagnés, temps en rendez-vous, suggestions reçues, préparations. Masquée tant qu'aucun appel réel n'existe. Une lecture en échec affiche « Non chargé », jamais un tiret ni un zéro.
- Résultats commerciaux (90 jours) : sur l'accueil, uniquement à partir d'une première opportunité conclue ; avant, une invitation à renseigner les résultats. Sur Performances, toujours visibles avec leurs explications.
- **Taux de closing = contrats signés ÷ (signés + perdus).** « Opportunité en cours » et « Relance prévue » ne comptent pas comme perdues. Sans opportunité conclue, le taux est « pas encore calculable » (jamais 0 %).
- CA signé = somme des montants renseignés ; les contrats signés sans montant sont signalés.

## Identification des rendez-vous

Ordre : prospect et entreprise confirmés (préparation, appel renommé ou événement d'agenda classé par l'utilisateur), puis titre personnalisé, puis type de rendez-vous. Les titres générés par l'extension (« Rendez-vous du 16 décembre ») sont ignorés : la ligne devient « Rendez-vous sans nom » et ouvre l'appel en mode renommage (`/appels/:id?renommer=1`). Aucune identité n'est déduite des adresses e-mail ou des participants.
La page d'une préparation liste les rendez-vous passés avec le même prospect (nom exact, et entreprise exacte si renseignée) : premier pas vers l'historique de la relation.

## Données (migration `20261217160000_rendez_vous.sql`)

- `call_preparations` : `scheduled_at`, `duration_minutes`, `time_zone` (Europe/Paris par défaut), `meeting_url` (https uniquement), `objections_to_anticipate` (transmis au moteur de suggestions), `calendar_event_id`.
- `calls` : `outcome` (`won`, `in_progress`, `follow_up`, `lost`), `outcome_amount` (contrat signé uniquement, contrainte en base), `outcome_recorded_at`. Saisie par `setCallOutcome` (accueil et page de l'appel).
- `calendar_connections` et `calendar_events` : socle des intégrations, lisibles par les membres, **écrits uniquement par le serveur** ; l'utilisateur ne peut modifier que le classement (`commercial` / `non_commercial`) et l'identité confirmée du prospect. Contrôles dans `scripts/test-rls.mjs`.

L'heure saisie dans la préparation est interprétée à Paris (`zonedLocalToIso` dans `packages/shared/src/time.ts`), indépendamment du fuseau du serveur ou du navigateur.

## Agendas : ce qui reste à construire

L'accueil lit déjà `calendar_events` et fusionne avec les préparations (`buildAgenda`) : quand la synchronisation existera, les événements apparaîtront sans changer l'interface. Rien n'est affiché comme connecté aujourd'hui (« Synchronisation Google Agenda et Calendly · Bientôt disponible »).

Prérequis et travail restant :
1. **Google Agenda** : client OAuth (scope `calendar.events.readonly`), écran de consentement Google (vérification des scopes sensibles), route de connexion + callback, table serveur `calendar_credentials` (jetons chiffrés, aucun accès client), synchronisation incrémentale (`syncToken`) + webhooks `events.watch` (renouvelés avant expiration) ou tâche planifiée. Le lien Meet vient de `conferenceData` / `hangoutLink`.
2. **Calendly** : OAuth Calendly, webhook `invitee.created` / `invitee.canceled` (signature vérifiée), le lien de visio vient de `location`.
3. Règles déjà codées et testées : annulations (statut `cancelled` → retiré, préparation liée masquée), changements d'horaire (l'horaire de l'agenda fait foi), doublons entre agendas (iCalUID), fuseaux (instants UTC + `time_zone` d'origine), événements privés ou sans participant externe écartés tant qu'ils ne sont pas classés commerciaux.
4. À ajouter côté interface quand la synchro existera : bouton « Connecter mon calendrier » (CTA de l'état vide), classement d'un événement non reconnu, état « reconnexion nécessaire » (`needs_reauth`).
5. Hébergement : la synchro tourne sur Cloudflare Workers (Cron Triggers pour le rattrapage).

## Pré-remplissage depuis le site ou la documentation (non construit)

Aucune analyse n'est simulée. Ce qu'il faut :
- Récupération du site côté serveur (allowlist, taille max, pas d'IP privées), extraction du texte ; documents : extraction PDF/Word (aujourd'hui les fichiers de la base de connaissances sont stockés mais pas analysés).
- Appel modèle avec sortie structurée (description, offres, bénéfices, cibles, tarifs visibles, objections probables), contenu délimité comme donnée non fiable.
- Écran de relecture : chaque proposition est éditable et doit être validée avant d'être enregistrée dans `business_profiles` / `offers` ; rien n'est écrit automatiquement.
- Point d'entrée prévu : étape « Activité » de l'onboarding (le site y est déjà demandé) et la carte de configuration.

## Onboarding : analyse

Existant : 6 étapes courtes (toi, entreprise et site, domaine, offre en une phrase, objectif, extension), facultatives sauf le prénom, reprise à l'étape interrompue (`profiles.onboarding_step`). Il reste volontairement léger : la configuration détaillée continue sur l'accueil, étape par étape, avec un bénéfice expliqué. Les réponses de l'onboarding ne valident pas d'étape essentielle (une phrase ne suffit pas à décrire une activité), ce qui est assumé.
Suites possibles : simulation guidée dans l'extension à partir de l'offre saisie ; préparation du premier rendez-vous proposée à la fin de l'onboarding ; pré-remplissage depuis le site (ci-dessus).

## Tests

- Unitaires : `accueil/home-rules.test.ts` (priorités, configuration, agenda, identification, closing, maturité), `packages/shared/src/shared.test.ts` (fuseaux, liens de visio, schémas).
- RLS : `pnpm test:rls` (agendas, résultats).
- Scénarios capturés en local le 17/12 (`/mnt/project-files/swaycall/apercus/accueil-v3/`) : nouvel utilisateur, configuration incomplète, configuré sans agenda, prochain rendez-vous, rendez-vous préparé, plusieurs anciens rendez-vous, statistiques partielles ; parcours saisie d'un résultat, renommage, planification.
- Restent à voir : Safari ; lecteur d'écran ; lectures Supabase réellement en échec (couvertes par les règles seulement). L'espace connecté n'a pas de menu mobile (barre latérale réduite manuellement) : limite antérieure à cette refonte.
