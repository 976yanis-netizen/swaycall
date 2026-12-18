import type { MarketingPath } from "@swaycall/shared/marketing";

type Field = {
  label: string;
  example?: string;
  number?: boolean;
  max?: number;
  optional?: boolean;
  multiline?: boolean;
  choices?: string[];
};
/** `ai` : texte généré par l'IA, en blocs « titre court puis contenu » séparés par une ligne vide. */
export type Result = { text: string; bars?: [string, number][]; note?: string; ai?: boolean };
/** `ai` : le résultat est généré par l'IA (/api/outils) ; `run` sert de repli si elle est indisponible. */
type Tool = { intro: string; help: string; fields: Field[]; run: (values: string[]) => Result; related: MarketingPath; ai?: boolean };
const euros = (n: number) => n.toLocaleString("fr-FR", { style: "currency", currency: "EUR" });
const percent = (n: number) => n.toLocaleString("fr-FR", { maximumFractionDigits: 2 }) + " %";
const meetings = { label: "Rendez-vous", number: true };
const offer = { label: "Ton offre", example: "une refonte de site" };
const need = { label: "Besoin exprimé", example: "publier sans dépendre d’un développeur" };
const activity = { label: "Ton activité", example: "conception web" };
const prospect = { label: "Prénom du prospect", example: "Clara" };
const proof = { label: "Argument ou preuve vérifiable", example: "Deux ateliers sont inclus à la livraison." };
const next = { label: "Prochaine étape proposée", example: "comparer les deux devis jeudi à 14 h" };
const context = { label: "Contexte du prospect", example: "migration prévue en juin" };
const closing = "/fonctionnalites/performances";
const prep = "/fonctionnalites/preparation-appel";
const responses = [
  [
    "C’est trop cher",
    "Qu’est-ce qui vous fait hésiter sur le prix, le montant à engager maintenant ou le résultat que vous attendez ?",
    "Si c’est le montant, distingue le périmètre indispensable des options.",
  ],
  [
    "Je vais réfléchir",
    "Qu’aimeriez-vous encore vérifier pour être à l’aise avec votre décision ?",
    "Laisse un silence. Propose ensuite un document qui répond au doute exprimé.",
  ],
  [
    "Un autre devis est moins cher",
    "Qu’est-ce qui est prévu de leur côté après la livraison ? On peut comparer ensemble les deux périmètres.",
    "Compare les livrables et le suivi avant de parler remise.",
  ],
  [
    "Je dois en parler à mon associé",
    "Quels points votre associé voudra-t-il valider ? Je peux préparer un résumé pour vous deux.",
    "Demande si un échange à trois serait plus simple.",
  ],
  [
    "Ce n’est pas le bon moment",
    "Qu’est-ce qui doit changer pour que le projet devienne une priorité ?",
    "Fixe une date de reprise liée à cette échéance.",
  ],
];
export const tools: Partial<Record<MarketingPath, Tool>> = {
  "/outils/calculateur-taux-closing": {
    intro: "Calcule la part de tes rendez-vous qui se sont conclus par une vente et estime le montant signé.",
    help: "Compte les rendez-vous tenus sur la même période. Si plusieurs appels concernent une vente, compte la signature une seule fois.",
    related: closing,
    fields: [
      meetings,
      { label: "Ventes signées", number: true },
      { label: "Panier moyen en € (facultatif)", number: true, optional: true },
    ],
    run: ([count, sales, average]) => {
      if (!+count || +sales > +count) throw Error("Indique au moins un rendez-vous et au maximum une vente par rendez-vous.");
      const rate = (100 * +sales) / +count;
      return {
        text:
          percent(rate) +
          " de closing\n" +
          sales +
          (+sales > 1 ? " ventes sur " : " vente sur ") +
          count +
          " rendez-vous." +
          (average ? "\nCA signé estimé · " + euros(+sales * +average) : ""),
        bars: [
          ["Signés", rate],
          ["Autres rendez-vous", 100 - rate],
        ],
      };
    },
  },
  "/outils/calculateur-ca-potentiel": {
    intro: "Compare deux hypothèses de conversion à volume de rendez-vous et panier moyen constants.",
    help: "Simulation indicative. Le calcul multiplie le volume mensuel par le taux de conversion et le panier moyen. L’écart annuel suppose douze mois identiques.",
    related: closing,
    fields: [
      { ...meetings, label: "Rendez-vous mensuels" },
      { label: "Conversion actuelle en %", number: true, max: 100 },
      { label: "Conversion envisagée en %", number: true, max: 100 },
      { label: "Panier moyen en €", number: true },
    ],
    run: ([count, base, target, average]) => {
      const monthly = (+count * +average) / 100;
      const diff = monthly * (+target - +base);
      return {
        text: [
          "Simulation mensuelle",
          "CA actuel estimé · " + euros(monthly * +base),
          "CA potentiel · " + euros(monthly * +target),
          "Écart mensuel · " + euros(diff),
          "Écart annuel · " + euros(12 * diff),
        ].join("\n"),
        bars: [
          ["Actuel", +base],
          ["Envisagé", +target],
        ],
      };
    },
  },
  "/outils/generateur-reponses-objections": {
    ai: true,
    intro: "Choisis une objection : l’IA prépare une réponse adaptée à ton activité, ton offre et la situation de ton prospect.",
    help: "Plus le contexte est précis, plus la réponse colle à ton rendez-vous. Relis-la et adapte-la au vocabulaire de ton prospect avant de l’utiliser.",
    related: "/fonctionnalites/objections",
    fields: [activity, offer, context, { label: "Objection", choices: responses.map((r) => r[0]) }],
    run: ([job, product, situation, reason]) => {
      const [, reply, advice] = responses.find((r) => r[0] === reason)!;
      return {
        text:
          job +
          " · " +
          reason +
          "\n\n« Je comprends. On a parlé de votre contexte (" +
          situation +
          ") et de ma proposition pour " +
          product +
          ". " +
          reply +
          " »\n\nÀ garder en tête\n" +
          advice,
      };
    },
  },
  "/outils/generateur-script-vente": {
    ai: true,
    intro: "L’IA construit une trame de rendez-vous en six temps autour du besoin exprimé par ton prospect.",
    help: "Utilise cette trame comme aide-mémoire, pas comme un texte à réciter. L’IA n’ajoute aucune preuve que tu n’as pas fournie.",
    related: prep,
    fields: [prospect, offer, need, proof, next],
    run: ([name, product, goal, evidence, action]) => ({
      text: [
        "Introduction\nBonjour " + name + ", je vous propose de vérifier ensemble comment " + goal + ". Ça vous convient ?",
        "Découverte\nComment faites-vous aujourd’hui ? Quand avez-vous rencontré ce problème pour la dernière fois ?",
        "Qualification\nQuel résultat justifierait l’investissement ? Qui validerait le budget et quand ?",
        "Présentation\nPour vous aider à " + goal + ", je propose " + product + ". " + evidence,
        "Objections\nQuelle partie de la proposition vous semble encore incertaine ?",
        "Conclusion\nEst-ce que cela vous conviendrait de " + action + " ?",
      ].join("\n\n"),
    }),
  },
  "/outils/generateur-relance": {
    ai: true,
    intro: "L’IA rédige ton e-mail de relance avec les mots de ton prospect et une prochaine étape précise.",
    help: "Renseigne le besoin tel que ton prospect l’a formulé et une action datée. Relis le brouillon avant de le coller dans ta messagerie.",
    related: "/fonctionnalites/transcription",
    fields: [prospect, offer, need, next, { label: "Ta signature", example: "Alex" }],
    run: ([name, product, goal, action, signature]) => ({
      text:
        "Objet — Suite à notre échange sur " +
        product +
        "\n\nBonjour " +
        name +
        ",\n\nMerci pour votre temps. Si je résume, votre priorité est de " +
        goal +
        ". Est-ce que j’ai bien compris ?\n\nPour avancer sur ma proposition, je vous propose de " +
        action +
        ". Est-ce que cela vous convient ?\n\nÀ bientôt,\n" +
        signature,
    }),
  },
  "/outils/preparation-rendez-vous": {
    ai: true,
    intro: "Donne tes notes à l’IA : elle en fait une fiche à garder sous les yeux pendant l’appel.",
    help: "Sépare les faits des hypothèses. Note dans le contexte uniquement ce que le prospect a déjà confirmé.",
    related: prep,
    fields: [prospect, context, need, offer, proof, { label: "Objection probable", choices: responses.map((r) => r[0]) }],
    run: ([name, situation, goal, product, evidence, reason]) => ({
      text: [
        name + " · " + situation,
        "Objectif à valider\nSi vous pouviez " + goal + ", qu’est-ce qui changerait pour vous ?",
        "À découvrir\nQui porte le projet ? Quelle échéance compte ? Quel budget est déjà prévu ?",
        "Proposition à tester\n" + product + " — " + evidence,
        "Si tu entends « " + reason + " »\n" + responses.find((r) => r[0] === reason)![1],
        "À convenir ensemble\nUne action, un responsable et une date.",
      ].join("\n\n"),
    }),
  },
  "/outils/generateur-questions-decouverte": {
    ai: true,
    intro: "L’IA prépare des questions ouvertes pour passer de la demande initiale aux critères de décision.",
    help: "Choisis deux ou trois questions et reformule ce que tu as appris avant d’enchaîner.",
    related: prep,
    fields: [
      need,
      { label: "Interlocuteur", choices: ["Direction", "Responsable opérationnel", "Achats"] },
      { label: "Solution actuelle", example: "un tableur partagé" },
    ],
    run: ([goal, role, current]) => ({
      text: [
        "Point de départ — Comment utilisez-vous " + current + " aujourd’hui ?",
        "Dernier incident — Pouvez-vous me raconter la dernière fois où vous avez voulu " + goal + " ?",
        "Impact — Qui a dû intervenir et combien de temps cela a-t-il pris ?",
        role === "Direction"
          ? "Priorité — Quel autre projet faudrait-il décaler pour lancer celui-ci ?"
          : role === "Achats"
            ? "Comparaison — Quels postes de coût allez-vous comparer sur un an ?"
            : "Adoption — Qui devra changer ses habitudes en premier ?",
        "Décision — À quoi verrez-vous dans trois mois que vous avez fait le bon choix ?",
      ].join("\n\n"),
    }),
  },
  "/outils/analyseur-appel": {
    ai: true,
    intro: "L’IA lit ta transcription et relève ce qui a marché, les objections, les occasions manquées et la prochaine étape.",
    help: "Colle uniquement un texte que tu as le droit d’utiliser, sans noms ni données sensibles. Le texte est envoyé à OpenAI pour l’analyse et SwayCall ne l’enregistre pas. OpenAI peut le garder jusqu’à 30 jours pour la détection des abus. Une réplique par ligne, 20 000 caractères maximum.",
    related: "/fonctionnalites/analyse-appels",
    fields: [
      {
        label: "Transcription anonymisée",
        multiline: true,
        example: "Prospect — Le budget me semble élevé.\nMoi — On compare les options jeudi ?",
      },
    ],
    run: ([text]) => {
      const lines = text
        .split(/\n+/)
        .map((l) => l.trim())
        .filter(Boolean);
      if (lines.length < 2) throw Error("Sépare au moins deux répliques par un retour à la ligne.");
      function extract(title: string, pattern: RegExp) {
        const matches = lines.filter((line) => pattern.test(line));
        return title + " · " + matches.length + "\n" + (matches.slice(0, 4).join("\n") || "Aucun indice repéré.");
      }
      return {
        text: [
          lines.length + " répliques · jusqu’à quatre extraits par rubrique",
          extract("Questions", /\?/),
          extract("Freins possibles", /cher|budget|réfléch|hésit|trop|associé|pas le moment|pas sûr|délai/i),
          extract(
            "Suivi à confirmer",
            /relanc|env[oe]i|prochain|rappel|lundi|mardi|mercredi|jeudi|samedi\b|dimanche|vendredi|demain|semaine|rendez-vous/i,
          ),
          "Vérifie qui a pris un engagement et pour quelle date.",
        ].join("\n\n"),
      };
    },
  },
  "/outils/evaluateur-pitch": {
    ai: true,
    intro: "L’IA note ton pitch sur quatre critères, estime sa durée à voix haute et te propose une version améliorée.",
    help: "Le texte est envoyé à OpenAI pour l’analyse et SwayCall ne l’enregistre pas. OpenAI peut le garder jusqu’à 30 jours pour la détection des abus. Durée indicative à 130 mots par minute.",
    related: "/fonctionnalites/coaching",
    fields: [{ label: "Ton pitch", multiline: true, example: "J’aide les agences à réduire les délais de livraison…" }],
    run: ([pitch]) => {
      const words = pitch.split(/\s+/).length;
      if (words < 6) throw Error("Écris au moins une phrase de six mots.");
      const checks: [RegExp, string, string][] = [
        [/j’aide|j'aide|pour les|pour vous|vous |tu /i, "Public", "Précise qui tu accompagnes."],
        [/gagn|rédui|augment|évite|simplifi|pour que/i, "Bénéfice", "Décris ce que le client pourra faire plus facilement."],
        [/\d|par exemple|cas client/i, "Preuve", "Ajoute un exemple vérifiable."],
        [/\?|essay|réserv|contact|planifi/i, "Invitation", "Termine par une question ou une action."],
      ];
      return {
        text: [
          words + " mots · environ " + Math.round((words * 60) / 130) + " secondes",
          ...checks.map(([re, name, tip]) => name + " — " + (re.test(pitch) ? "Indice repéré. Vérifie que le message est clair." : tip)),
        ].join("\n\n"),
      };
    },
  },
};
