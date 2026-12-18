import type { MarketingPath } from "@swaycall/shared/marketing";
type EditorialFormat = "guide" | "article" | "étude" | "comparatif" | "tutoriel" | "modèle" | "ressource";
type Guide = {
  format: EditorialFormat;
  category: string;
  download?: { href: string; label: string };
  title: string;
  intro: string;
  author: string;
  date: string;
  sections: [string, string, string][];
  links: MarketingPath[];
};
export const guides: Partial<Record<MarketingPath, Guide>> = {
  "/guides/defendre-son-devis": {
    format: "guide",
    category: "Objections commerciales",
    title: "Comment répondre à un devis moins cher ?",
    intro:
      "Un écart de 800 € entre deux devis de refonte peut venir du périmètre, du calendrier ou tout simplement du prix. Voici comment le vérifier avec ton client.",
    author: "SwayCall",
    date: "2026-12-17",
    sections: [
      [
        "Fais préciser la comparaison",
        "Commence par reconnaître l’écart. Demander le devis concurrent peut mettre ton interlocuteur mal à l’aise. Demande-lui plutôt ce qu’il sait déjà des deux propositions.",
        "« Quelles prestations vous semblent identiques dans les deux offres ? »",
      ],
      [
        "Compare le travail après livraison",
        "Trace deux colonnes et trois lignes sur une feuille. Note pour chaque devis ce qui est livré, ce qui doit être fait par le client et ce qui sera facturé ensuite. Inscris « à vérifier » quand une information manque.",
        "Par exemple, une refonte à 3 200 € avec deux ateliers et une refonte à 2 400 € sans formation ne demandent pas le même travail à l’équipe interne.",
      ],
      [
        "Vérifie si la différence compte",
        "Si ton client dispose déjà d’une équipe autonome, tes deux ateliers auront peu de valeur pour lui. Demande quel livrable il garderait si le budget était fixe.",
        "« Si on confie la formation à votre équipe, de quel accompagnement aurez-vous encore besoin au lancement ? »",
      ],
      [
        "Écris ce que vous avez décidé",
        "Envoie une version courte de la comparaison, avec les hypothèses encore ouvertes. Si les deux périmètres sont identiques, assume ton tarif et laisse au client une vraie possibilité de décliner.",
        "« Je vous envoie les deux périmètres jeudi. Vous me confirmez d’ici vendredi qui assurera les mises à jour ? »",
      ],
    ],
    links: [
      "/exemples/objection-prix",
      "/outils/generateur-reponses-objections",
      "/fonctionnalites/objections",
      "/guides/premier-rendez-vous",
    ],
  },
  "/guides/premier-rendez-vous": {
    format: "guide",
    category: "Découverte",
    title: "Que demander au premier rendez-vous commercial ?",
    intro:
      "Pour un échange de trente minutes, réserve du temps à un exemple réel, à ses conséquences et à la décision. Voici une trame à adapter à ton interlocuteur.",
    author: "SwayCall",
    date: "2026-12-17",
    sections: [
      [
        "0 à 5 minutes · poser le cadre",
        "Demande ce qui a déclenché la prise de contact cette semaine. Reformule le résultat attendu de cet échange et vérifie le temps disponible.",
        "« Qu’aimeriez-vous avoir clarifié à la fin de cet appel ? »",
      ],
      [
        "5 à 15 minutes · retrouver un incident précis",
        "Ton prospect te dit que son suivi commercial est compliqué. Demande-lui de revenir au dernier devis envoyé. Note les outils, les personnes impliquées et le moment où le dossier a cessé d’avancer.",
        "« La dernière fois qu’un devis est resté sans réponse, comment vous en êtes-vous rendu compte ? »",
      ],
      [
        "15 à 25 minutes · mesurer les conséquences",
        "Cherche une fréquence et un impact que ton interlocuteur peut vérifier. Si une donnée manque, demande qui pourrait la retrouver. Évite d’extrapoler un chiffre annuel à partir d’un seul incident.",
        "« Sur vos dix derniers devis, combien ont reçu une relance à la date prévue ? »",
      ],
      [
        "25 à 30 minutes · convenir de la suite",
        "Résume le problème avec ses mots. S’il est prioritaire, propose une étape courte qui permet de tester une hypothèse. Si le besoin reste flou, convenez de la donnée à recueillir avant de décider.",
        "« Vous vérifiez les dix devis et je prépare une trame de suivi. On compare les deux mardi ? »",
      ],
    ],
    links: [
      "/outils/generateur-questions-decouverte",
      "/fonctionnalites/preparation-appel",
      "/exemples/decouverte",
      "/guides/defendre-son-devis",
    ],
  },
};
