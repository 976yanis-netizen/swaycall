import type { MarketingPath } from "@swaycall/shared/marketing";
export type Feature = {
  title: string;
  intro: string;
  future?: boolean;
  steps: [string, string][];
  faq: [string, string][];
  links: MarketingPath[];
};
export const features: Partial<Record<MarketingPath, Feature>> = {
  "/fonctionnalites/copilote": {
    title: "Trouve les bons mots en pleine conversation.",
    intro:
      "Pendant ton Google Meet, le prompteur SwayCall te propose une réplique liée à ce que ton prospect vient de dire et à l’offre que tu as choisie.",
    steps: [
      [
        "Donne le contexte",
        "Sélectionne la préparation, le copilote et l’offre du jour. Pour Clara, le suivi après livraison fait partie du devis.",
      ],
      [
        "Écoute jusqu’au bout",
        "Le prospect compare deux prix. Le copilote repère l’objection dans la transcription et te suggère de vérifier ce que couvre chaque devis.",
      ],
      [
        "Garde tes propres mots",
        "Lis la phrase en haut de la réunion ou ouvre son explication. Si le sujet change, demande une autre piste avec Aide.",
      ],
    ],
    faq: [
      [
        "Faut-il taper ma question pendant l’appel ?",
        "Non. Le bouton Aide s’appuie sur les derniers échanges. La pertinence de la suggestion dépend du contexte disponible.",
      ],
      [
        "Qui voit le prompteur ?",
        "Il apparaît dans ton navigateur. Si tu partages ton écran, choisis une fenêtre qui ne contient pas la réunion.",
      ],
    ],
    links: ["/extension-chrome", "/fonctionnalites/objections", "/outils/simulateur-vente"],
  },
  "/fonctionnalites/preparation-appel": {
    title: "Arrive avec un objectif précis.",
    intro: "Retrouve ce que tu sais déjà du prospect et décide de ce que tu dois encore apprendre avant de proposer une offre.",
    steps: [
      [
        "Pars du dernier échange",
        "Dans Préparation d’appel, retrouve le prospect, renseigne son entreprise et note le point resté en suspens.",
      ],
      ["Choisis tes arguments", "Associe une offre. Pour une refonte, précise qui pourra modifier le site et ce que couvre le suivi."],
      [
        "Anticipe la comparaison",
        "Note l’objection la plus probable et prépare une question. Sélectionne cette fiche dans l’extension au début du rendez-vous.",
      ],
    ],
    faq: [
      [
        "Puis-je préparer un appel sans date ?",
        "Oui, les champs sont facultatifs. Tu peux commencer par l’objectif et compléter la fiche ensuite.",
      ],
      [
        "Comment réutiliser mes arguments ?",
        "Enregistre ceux qui reviennent dans ton offre. Réserve la préparation aux détails de ce rendez-vous.",
      ],
    ],
    links: ["/outils/preparation-rendez-vous", "/guides/premier-rendez-vous", "/fonctionnalites/base-de-connaissances"],
  },
  "/fonctionnalites/objections": {
    title: "Que répondre à « c’est trop cher » ?",
    intro:
      "Un même refus peut cacher un budget bloqué, une offre mal comprise ou une priorité différente. Essaie cinq situations et compare les réponses.",
    steps: [
      [
        "Entends la réserve",
        "« C’est trop cher » ne précise ni le budget ni le point de comparaison. Évite de proposer une remise d’emblée.",
      ],
      ["Vérifie ton hypothèse", "Le prompteur propose une question courte. L’autre devis comprend-il le même suivi, par exemple ?"],
      ["Décide de la suite", "Selon la réponse, revois le périmètre, envoie un comparatif ou accepte de clore le dossier."],
    ],
    faq: [
      [
        "Puis-je prévoir mes propres objections ?",
        "Oui. Dans ton offre, renseigne les objections courantes et tes réponses. Précise les réserves propres au prospect dans la préparation.",
      ],
      [
        "Puis-je demander de l’aide si rien ne s’affiche ?",
        "Oui. Clique sur Aide pendant l’écoute pour demander une piste à partir de la conversation.",
      ],
    ],
    links: ["/outils/generateur-reponses-objections", "/exemples/objection-prix", "/guides/defendre-son-devis"],
  },
  "/fonctionnalites/transcription": {
    title: "Retrouve les mots exacts de ton prospect.",
    intro:
      "Le panneau de l’extension distingue ta voix du son de l’onglet Meet. Après l’appel, tu peux relire les échanges dans ton espace.",
    steps: [
      ["Préviens les participants", "Explique la transcription et obtiens leur accord avant d’activer l’écoute."],
      [
        "Suis la conversation",
        "Ouvre le panneau en mode Complet. Remonte dans le texte pour retrouver une date sans interrompre la personne qui parle.",
      ],
      [
        "Vérifie avant d’envoyer",
        "Dans Mes appels, relis le passage et vérifie les noms, montants et échéances. Une transcription peut contenir des erreurs.",
      ],
    ],
    faq: [
      [
        "Chaque participant est-il identifié ?",
        "SwayCall sépare le micro et le son de l’onglet. Plusieurs personnes dans l’onglet peuvent apparaître sous la même étiquette.",
      ],
      [
        "Combien de temps le texte est-il conservé ?",
        "Tu peux régler la durée de conservation des transcriptions dans tes paramètres et supprimer un appel depuis ton espace.",
      ],
    ],
    links: ["/securite", "/outils/analyseur-appel", "/fonctionnalites/compte-rendu"],
  },
  "/fonctionnalites/base-de-connaissances": {
    title: "Garde les bonnes références avec chaque offre.",
    intro:
      "Classe tes notes, scripts et études de cas. Associe-les aux offres et aux copilotes concernés pour retrouver tes exemples quand tu prépares une vente.",
    steps: [
      [
        "Rassemble tes sources",
        "Ajoute un texte, un lien ou un fichier. Donne-lui un titre précis, comme « Atelier de prise en main après livraison ».",
      ],
      ["Classe par usage", "Sépare les objections, les scripts et les cas clients. Relie chaque ressource à la prestation concernée."],
      [
        "Sélectionne ce qui compte",
        "Avant l’appel, reprends les arguments essentiels dans ton offre ou ta préparation. L’analyse automatique des fichiers reste à venir.",
      ],
    ],
    faq: [
      ["Puis-je déposer une présentation ?", "Oui, tu peux par exemple importer sa version PDF. La limite est de 20 Mo par fichier."],
      [
        "Un document enregistré est-il automatiquement analysé ?",
        "Non. Le statut de la source distingue son enregistrement de son analyse.",
      ],
    ],
    links: ["/fonctionnalites/preparation-appel", "/outils/generateur-script-vente", "/securite"],
  },
  "/fonctionnalites/compte-rendu": {
    future: true,
    title: "Du rendez-vous à la relance.",
    intro:
      "Le compte rendu automatique est en projet. Voici comment transformer dès maintenant une transcription en trois notes utiles pour ta relance.",
    steps: [
      ["Faits", "Recopie le besoin dans les mots du prospect. Évite de transformer « on pourrait avancer » en accord ferme."],
      ["Points ouverts", "Relève les objections sans réponse et la personne qui doit arbitrer chaque point."],
      ["Engagements", "Note qui doit faire quoi et quand. Utilise cette liste pour rédiger une relance que ton prospect peut corriger."],
    ],
    faq: [
      ["Que puis-je consulter aujourd’hui ?", "La transcription et les suggestions reçues sont disponibles dans Mes appels."],
      ["L’e-mail est-il envoyé automatiquement ?", "Non. Notre outil gratuit prépare un brouillon à copier dans ta messagerie."],
    ],
    links: ["/outils/generateur-relance", "/exemples/analyse-appel", "/fonctionnalites/transcription"],
  },
  "/fonctionnalites/analyse-appels": {
    future: true,
    title: "Quel échange a fait basculer la vente ?",
    intro:
      "L’analyse automatique est en préparation. Découvre la relecture commentée d’un appel et les questions à poser à ton prochain rendez-vous.",
    steps: [
      [
        "Repère le premier signal",
        "Camille a insisté sur les ventes de décembre dès l’ouverture. C’est le premier indice d’un risque opérationnel.",
      ],
      ["Relis ta réponse", "Tu as parlé d’un test de panier. Elle voulait savoir ce qui arriverait aux commandes en cours."],
      [
        "Teste une autre question",
        "« Qu’est-ce qui ne doit surtout pas s’interrompre pendant le changement de site ? » ouvre la discussion plus tôt.",
      ],
    ],
    faq: [
      [
        "D’où vient cette analyse ?",
        "Elle a été rédigée pour illustrer le scénario. La bêta permet de relire la transcription et les suggestions.",
      ],
      [
        "Comment relire mon propre appel ?",
        "Colle une transcription anonymisée dans notre analyseur d’appel gratuit : l’IA relève ce qui a marché, les objections et la prochaine étape.",
      ],
    ],
    links: ["/exemples/analyse-appel", "/outils/analyseur-appel", "/fonctionnalites/coaching"],
  },
  "/fonctionnalites/coaching": {
    future: true,
    title: "Un réflexe à travailler à chaque appel.",
    intro:
      "Le coaching personnalisé est à l’étude. En attendant, essaie cet exercice sur trois rendez-vous pour apprendre à creuser une objection.",
    steps: [
      [
        "Premier appel · observe",
        "Après le rendez-vous, retrouve la première objection. As-tu argumenté immédiatement ou posé une question ?",
      ],
      [
        "Deuxième appel · essaie",
        "Écris une question de clarification avant l’appel. Laisse au prospect le temps de répondre avant de présenter une preuve.",
      ],
      [
        "Troisième appel · compare",
        "Relis tes deux réponses. Laquelle a permis d’obtenir un critère de décision précis ? Garde cette formulation dans ton offre.",
      ],
    ],
    faq: [
      ["SwayCall me donne-t-il une note ?", "Non. Cet exercice te permet d’identifier toi-même un comportement à améliorer."],
      [
        "Comment pratiquer sans prospect ?",
        "Le simulateur gratuit propose des mises en situation avec plusieurs réponses et un retour écrit pour chaque choix.",
      ],
    ],
    links: ["/outils/simulateur-vente", "/outils/evaluateur-pitch", "/fonctionnalites/performances"],
  },
  "/fonctionnalites/performances": {
    title: "Suis les ventes qui se décident après l’appel.",
    intro:
      "Dans Performances, retrouve les résultats que tu as renseignés sur les 90 derniers jours. Distingue les dossiers encore ouverts des décisions prises.",
    steps: [
      ["Renseigne l’issue", "Après un vrai appel, indique si la vente est gagnée, perdue, en cours ou à relancer."],
      ["Lis ton taux", "Le tableau de bord divise les ventes gagnées par les décisions prises. Les dossiers ouverts restent à part."],
      [
        "Vérifie le montant",
        "Renseigne le montant des ventes gagnées. Une vente sans montant compte dans le taux, mais ne contribue pas au total en euros.",
      ],
    ],
    faq: [
      [
        "Pourquoi mon calcul manuel peut-il différer ?",
        "Le calculateur public prend le nombre de rendez-vous que tu indiques. Pour reproduire le taux du tableau de bord, saisis uniquement les décisions gagnées et perdues.",
      ],
      [
        "Les appels de démonstration sont-ils inclus ?",
        "Ils sont exclus des résultats commerciaux. Les tendances automatiques sur les objections restent en projet.",
      ],
    ],
    links: ["/outils/calculateur-taux-closing", "/outils/calculateur-ca-potentiel", "/fonctionnalites/analyse-appels"],
  },
  "/extension-chrome": {
    title: "Ton copilote, dans l’onglet de ta réunion.",
    intro:
      "L’extension Chrome relie la préparation de ton espace SwayCall à ton appel Google Meet. Choisis la place que prend le copilote à l’écran.",
    steps: [
      ["Discret", "La barre seule reste visible. Une pastille signale qu’une nouvelle suggestion t’attend."],
      ["Prompteur", "La réplique s’affiche au-dessus de la visio. Tu peux la relire ou consulter l’explication."],
      ["Complet", "Le panneau latéral réunit les suggestions et la transcription. Change de mode sans interrompre l’écoute."],
    ],
    faq: [
      ["Où trouver l’extension ?", "Les participants à la bêta retrouvent les instructions dans Extension Chrome, depuis leur espace."],
      [
        "Comment arrêter l’écoute ?",
        "Ouvre le menu du copilote pour mettre en pause ou désactiver le copilote. Masquer le prompteur ne coupe pas la capture.",
      ],
    ],
    links: ["/integrations/google-meet", "/fonctionnalites/copilote", "/securite"],
  },
  "/integrations/google-meet": {
    title: "Retrouve ta préparation dans Google Meet.",
    intro: "Ouvre ton lien habituel dans Chrome sur ordinateur. L’extension SwayCall affiche ses suggestions dans ta réunion.",
    steps: [
      [
        "Avant la visio",
        "Connecte l’extension à ton compte. Vérifie que le bon micro est sélectionné et garde ton lien Meet à portée de main.",
      ],
      [
        "Dans l’onglet Meet",
        "Ouvre SwayCall, sélectionne ta préparation et informe tous les participants. Après leur accord, confirme et lance le copilote.",
      ],
      ["À la fin", "Désactive le copilote. Dans Mes appels, vérifie les derniers échanges et renseigne le résultat du rendez-vous."],
    ],
    faq: [
      [
        "Le prospect doit-il installer l’extension ?",
        "Non, elle s’exécute dans ton navigateur. Informe les participants et recueille leur accord.",
      ],
      [
        "Puis-je partager mon écran ?",
        "Partage uniquement la fenêtre du document que tu présentes afin de garder tes suggestions privées.",
      ],
    ],
    links: ["/extension-chrome", "/fonctionnalites/transcription", "/securite"],
  },
};
