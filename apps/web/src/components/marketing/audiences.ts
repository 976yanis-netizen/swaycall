import type { MarketingPath } from "@swaycall/shared/marketing";
import type { PortraitKey } from "../landing/scene-bits";

type Audience = {
  title: string;
  intro: string;
  portrait: PortraitKey;
  issue: string;
  reply: string;
  action: string;
  example: MarketingPath;
  links: MarketingPath[];
};
export const audiences: Partial<Record<MarketingPath, Audience>> = {
  "/solutions/freelances": {
    title: "Défends ton devis sans brader ta mission.",
    intro: "Tu sais créer le site. Le plus difficile, c’est parfois d’expliquer en dix minutes ce que couvre un mois de travail.",
    portrait: "freelance",
    issue: "On a trouvé quelqu’un qui peut nous le faire pour moitié moins.",
    reply: "Qui va publier les nouvelles pages et gérer les correctifs une fois le site en ligne ?",
    action:
      "Dans ta fiche d’offre, sépare la création, la formation et la maintenance. Pendant l’appel, reviens au poste qui compte pour le client.",
    example: "/exemples/objection-prix",
    links: ["/fonctionnalites/objections", "/guides/defendre-son-devis", "/outils/generateur-reponses-objections"],
  },
  "/solutions/agences": {
    title: "Cadre la mission avant de présenter le budget.",
    intro: "Un prospect te demande une campagne. Commence par identifier ce qui bloque entre le premier clic et la prise de rendez-vous.",
    portrait: "founder",
    issue: "On veut juste plus de trafic d’ici le salon.",
    reply: "Sur les visites du mois dernier, combien ont donné lieu à un échange avec un commercial ?",
    action:
      "Note la date du salon et le volume de demandes dans ta préparation. Compare ensuite deux scénarios de conversion pour dimensionner la mission.",
    example: "/exemples/decouverte",
    links: ["/fonctionnalites/preparation-appel", "/outils/calculateur-ca-potentiel", "/outils/generateur-questions-decouverte"],
  },
  "/solutions/consultants": {
    title: "Rends la valeur de ton expertise tangible.",
    intro: "Entre une direction qui arbitre le budget et une équipe qui doit appliquer tes recommandations, les attentes peuvent diverger.",
    portrait: "consultant",
    issue: "Pouvez-vous livrer uniquement le rapport ?",
    reply: "Quelle décision l’équipe devra-t-elle être capable de prendre avec ce rapport ?",
    action:
      "Prépare une question par décideur et un exemple de livrable. Dans la transcription, relève qui prend en charge la mise en œuvre.",
    example: "/exemples/negociation",
    links: ["/fonctionnalites/transcription", "/outils/preparation-rendez-vous", "/outils/generateur-relance"],
  },
  "/solutions/coachs": {
    title: "Vérifie que le programme tient dans son quotidien.",
    intro:
      "Ton prospect a envie de changer ses habitudes. Aide-le à évaluer le temps et l’énergie qu’il peut réellement consacrer au coaching.",
    portrait: "trainer",
    issue: "J’ai déjà abandonné deux programmes faute de temps.",
    reply: "À quel moment de la semaine le dernier programme est-il devenu difficile à suivre ?",
    action:
      "Prépare deux formats de séance et demande à la personne de décrire sa semaine type. Propose un premier exercice compatible avec ses contraintes.",
    example: "/exemples/presentation-offre",
    links: ["/fonctionnalites/copilote", "/outils/generateur-questions-decouverte", "/outils/evaluateur-pitch"],
  },
  "/solutions/closers": {
    title: "Clarifie la décision avant de raccrocher.",
    intro:
      "Une objection de dernière minute change parfois la suite de l’appel. Identifie la personne qui manque ou l’information à vérifier.",
    portrait: "consultant",
    issue: "Tout est bon pour moi, je vous confirme ça plus tard.",
    reply: "Avant qu’on se quitte, qu’est-ce qui doit encore être validé et avec qui ?",
    action:
      "Configure le ton de ton copilote pour le closing. À la fin de l’appel, distingue un accord de principe d’une vente signée et note le résultat.",
    example: "/exemples/closing",
    links: ["/fonctionnalites/performances", "/outils/simulateur-vente", "/outils/calculateur-taux-closing"],
  },
  "/solutions/prestataires-b2b": {
    title: "Fais préciser ce que le client attend de la livraison.",
    intro: "Migration, maintenance ou déploiement, les détails opérationnels déterminent souvent le périmètre et le coût de la prestation.",
    portrait: "provider",
    issue: "On ne peut pas se permettre une interruption de service.",
    reply: "Quelle opération doit absolument rester disponible le jour du changement ?",
    action:
      "Liste les dépendances dans la préparation. Après l’échange, transforme chacune en test d’acceptation avec un responsable identifié.",
    example: "/exemples/analyse-appel",
    links: ["/fonctionnalites/base-de-connaissances", "/outils/analyseur-appel", "/outils/generateur-relance"],
  },
  "/solutions/formateurs": {
    title: "Montre ce que l’élève saura faire après la formation.",
    intro:
      "Face à un programme coûteux, un futur participant a besoin de savoir comment il se servira du contenu et quel suivi il recevra.",
    portrait: "trainer",
    issue: "Est-ce que les vidéos suffiront pour que je progresse ?",
    reply: "Sur quel cas réel aimeriez-vous obtenir un retour pendant le premier atelier ?",
    action:
      "Prépare un extrait de cours et un exercice corrigé. Précise les prérequis, le temps de pratique et les modalités de retour avant toute inscription.",
    example: "/exemples/closing",
    links: ["/fonctionnalites/preparation-appel", "/outils/generateur-script-vente", "/outils/evaluateur-pitch"],
  },
  "/solutions/equipes-commerciales": {
    title: "Garde le fil entre la découverte et la proposition.",
    intro:
      "Quand plusieurs personnes interviennent sur une vente, un critère décisif peut se perdre au passage de relais. Prépare une synthèse à partager toi-même.",
    portrait: "founder",
    issue: "J’ai déjà expliqué tout ça à votre collègue.",
    reply: "J’ai retenu que la date de lancement était prioritaire. Qu’est-ce qui a changé depuis votre premier échange ?",
    action:
      "Après l’appel, relève les besoins, les réserves et les engagements dans ta transcription. Prépare une note autorisée pour ton collègue sans transférer l’intégralité de l’appel.",
    example: "/exemples/decouverte",
    links: ["/fonctionnalites/transcription", "/outils/preparation-rendez-vous", "/guides/premier-rendez-vous"],
  },
};
