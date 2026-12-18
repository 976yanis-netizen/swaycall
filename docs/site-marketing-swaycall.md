# SwayCall · Livraison du site marketing

Version locale du 17 décembre 2026. Aucune publication en production.

## Pages existantes améliorées

L’accueil français conserve la promesse, la typographie, les portraits et l’animation de la hero. La deuxième icône représente Chrome, la visioconférence prise en charge étant Google Meet. L’accueil anglais conserve sa version courte. La liste d’attente garde son action serveur. Les pages légales et l’espace connecté restent en place.

## 52 pages supplémentaires prêtes pour la bêta

Les pages sur les fonctions futures présentent des exercices ou des exemples et indiquent leur statut. Les outils utilisent des calculs, des règles locales et des scénarios écrits. Les exemples sont fictifs.

| Page | Chemin |
| --- | --- |
| Toutes les fonctionnalités | `/fonctionnalites` |
| Préparation d’appel | `/fonctionnalites/preparation-appel` |
| Base de connaissances | `/fonctionnalites/base-de-connaissances` |
| Copilote en direct | `/fonctionnalites/copilote` |
| Gestion des objections | `/fonctionnalites/objections` |
| Transcription en direct | `/fonctionnalites/transcription` |
| Compte rendu | `/fonctionnalites/compte-rendu` |
| Analyse commerciale | `/fonctionnalites/analyse-appels` |
| Coaching personnalisé | `/fonctionnalites/coaching` |
| Suivi des performances | `/fonctionnalites/performances` |
| Extension Chrome | `/extension-chrome` |
| Intégrations | `/integrations` |
| Google Meet | `/integrations/google-meet` |
| Tous les exemples | `/exemples` |
| Rendez-vous de découverte | `/exemples/decouverte` |
| Objection tarifaire | `/exemples/objection-prix` |
| Présentation d’une offre | `/exemples/presentation-offre` |
| Rendez-vous de closing | `/exemples/closing` |
| Négociation commerciale | `/exemples/negociation` |
| Analyse d’un appel | `/exemples/analyse-appel` |
| Démo interactive | `/demo` |
| Tous les métiers | `/solutions` |
| Freelances | `/solutions/freelances` |
| Agences | `/solutions/agences` |
| Consultants | `/solutions/consultants` |
| Coachs | `/solutions/coachs` |
| Closers | `/solutions/closers` |
| Prestataires B2B | `/solutions/prestataires-b2b` |
| Formateurs | `/solutions/formateurs` |
| Équipes commerciales | `/solutions/equipes-commerciales` |
| Tous les outils gratuits | `/outils` |
| Réponses aux objections | `/outils/generateur-reponses-objections` |
| Calculateur de taux de closing | `/outils/calculateur-taux-closing` |
| Simulateur de chiffre d’affaires | `/outils/calculateur-ca-potentiel` |
| Générateur de script de vente | `/outils/generateur-script-vente` |
| Simulateur de vente | `/outils/simulateur-vente` |
| Générateur de relance | `/outils/generateur-relance` |
| Préparateur de rendez-vous | `/outils/preparation-rendez-vous` |
| Questions de découverte | `/outils/generateur-questions-decouverte` |
| Analyseur d’appel | `/outils/analyseur-appel` |
| Évaluateur de pitch | `/outils/evaluateur-pitch` |
| Guides de vente | `/guides` |
| Défendre son devis | `/guides/defendre-son-devis` |
| Réussir son premier rendez-vous | `/guides/premier-rendez-vous` |
| Bibliothèque d’objections | `/bibliotheque-objections` |
| Tarifs | `/tarifs` |
| Rewards (programme de points, remplace l’Affiliation) | `/rewards` |
| Feuille de route | `/roadmap` |
| Nouveautés | `/nouveautes` |
| Contact | `/contact` |
| Sécurité et données | `/securite` |
| À propos | `/a-propos` |

## À maintenir hors du site public

Les brouillons couvrent le blog, les modèles, études, lexique, comparatifs, alternatives, ambassadeurs et l’aide publique. La route /aide reste réservée aux comptes connectés. Google Agenda, Gmail, Zoom, Teams, Calendly, HubSpot et Pipedrive restent hors catalogue.

## Composants et configuration

- Le registre dans packages/shared/src/marketing.ts pilote les chemins autorisés, le sitemap et la mesure d’audience. Les pages ont un titre, une description, une URL canonique et des métadonnées de partage. Les nouvelles pages ajoutent un fil d’Ariane JSON-LD.
- Dans apps/web/src/components/marketing, config.ts regroupe le bouton principal, les groupes de navigation, les offres, les preuves sociales et les brouillons. Les prix et les témoignages restent masqués. Le formulaire partenaire ouvre un brouillon dans la messagerie du visiteur. Il ne crée aucune inscription et ne garantit aucune rémunération.
- Demo, Objections, Directory, Workbench, Training, Partner, ProductView, Results et les gabarits de contenu réutilisent les portraits, le décor WebcamScene, PrepareScene, PlatformShowcase, HeroBackdrop, la structure SheetMain et le bouton animé. Deux compositions originales françaises et anglaises servent aux quatre fichiers Open Graph et Twitter.
- Les clics et vues utilisent SiteMeasure. Aucune saisie des outils ne fait partie des événements. Un clic sur la préparation du message partenaire ne confirme aucun envoi.

## Vérification et mise en ligne

Les 76 tests incluent 19 nouveaux contrôles du catalogue, des outils et de la liste d’attente. Supabase a été simulé pour les inscriptions. Le contrôle HTTP a couvert les 55 URL du sitemap, 66 liens internes et les redirections des routes privées. Les contrôles visuels ont porté sur les pages principales entre 360 et 1 440 pixels. Les six démonstrations et les dix outils ont été parcourus. Le lint signale une directive inutilisée préexistante dans use-autosave.ts.

Avant la production, vérifier NEXT_PUBLIC_APP_URL sur l’hébergeur et effectuer une inscription de bout en bout dans un environnement de recette. Renseigner NEXT_PUBLIC_EXTENSION_STORE_URL à la publication de l’extension. Valider les futures offres, les conditions partenaires et les preuves clients avant de les activer.
