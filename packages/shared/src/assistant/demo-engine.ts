import type { AssistantContext, AssistantEngine, AssistantReply } from "./types";

/**
 * Moteur de démonstration de l'assistant : détection d'intention par mots-clés.
 * Il ne comprend pas la question ; il s'appuie sur les VRAIES données de l'utilisateur
 * (offres, copilotes, connaissances) pour donner des conseils et proposer des actions.
 * L'interface l'affiche toujours comme « Mode démonstration ».
 */
const normalize = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");

type Intent = "preparation" | "copilot" | "offer" | "knowledge" | "extension" | "calls" | "greeting" | "help";

const INTENTS: { intent: Intent; pattern: RegExp }[] = [
  { intent: "preparation", pattern: /\b(prepar|rendez|rdv|appel avec|call avec|reunion avec|prochain appel)/ },
  { intent: "copilot", pattern: /\b(copilot|instruction|ton du|suggestion|methodolog)/ },
  { intent: "offer", pattern: /\b(offre|prix|tarif|objection|benefice|garantie|prestation)/ },
  { intent: "knowledge", pattern: /\b(connaissance|base|document|temoignage|etude de cas|script|fichier|pdf)/ },
  { intent: "extension", pattern: /\b(extension|chrome|meet|installer|transcri|micro)/ },
  { intent: "calls", pattern: /\b(mes appels|historique|transcription|retrouver)/ },
  { intent: "greeting", pattern: /^(bonjour|salut|hello|coucou|hey)\b/ },
];

export function detectAssistantIntent(message: string, page: string): Intent {
  const text = normalize(message);
  for (const { intent, pattern } of INTENTS) if (pattern.test(text)) return intent;
  // Sans mot-clé, on s'appuie sur la page affichée.
  if (page.startsWith("/preparation")) return "preparation";
  if (page.startsWith("/copilote")) return "copilot";
  if (page.startsWith("/offres")) return "offer";
  if (page.startsWith("/connaissances")) return "knowledge";
  if (page.startsWith("/extension")) return "extension";
  return "help";
}

/** Nom propre après « avec » / « pour » : « prépare mon appel avec Julie Martin de Acme ». */
export function extractProspect(message: string): { name: string | null; company: string | null } {
  const name = /\b(?:avec|pour)\s+((?:[A-ZÀ-Ý][\p{L}'-]+)(?:\s+[A-ZÀ-Ý][\p{L}'-]+)?)/u.exec(message)?.[1] ?? null;
  const company = /\b(?:de chez|chez|de la société|de l'entreprise)\s+([A-ZÀ-Ý0-9][\p{L}0-9&'.-]*(?:\s+[A-ZÀ-Ý0-9][\p{L}0-9&'.-]*)?)/u.exec(message)?.[1] ?? null;
  return { name, company };
}

const focusId = (page: string, section: string) => {
  const m = new RegExp(`^/${section}/([0-9a-f-]{36})`).exec(page);
  return m?.[1] ?? null;
};

function preparationReply(message: string, ctx: AssistantContext): AssistantReply {
  const { name, company } = extractProspect(message);
  const copilot = ctx.copilots.find((c) => c.is_default) ?? ctx.copilots[0];
  const offer = ctx.offers[0];
  const lines = [
    "Une bonne préparation tient en quatre points :",
    "- **Qui** : le prospect, son entreprise, son rôle dans la décision.",
    "- **Pourquoi maintenant** : ce qui l'a poussé à prendre ce rendez-vous.",
    "- **Ce que tu sais déjà** : budget, outils actuels, échanges précédents.",
    "- **Ton objectif** : la décision que tu veux obtenir à la fin de l'appel.",
    "",
    name
      ? `Je te propose un brouillon pour ton rendez-vous avec **${name}**${company ? ` (${company})` : ""}${offer ? `, rattaché à ton offre « ${offer.name} »` : ""}${copilot ? ` et à ton copilote « ${copilot.name} »` : ""}. Tu pourras le compléter ensuite.`
      : `Je te propose un brouillon de préparation${offer ? ` rattaché à ton offre « ${offer.name} »` : ""}. Dis-moi le nom du prospect (« prépare mon appel avec Julie Martin ») pour que je le pré-remplisse.`,
  ];
  return {
    content: lines.join("\n"),
    actions: [
      {
        type: "create_preparation",
        label: "Créer cette préparation",
        payload: {
          title: name ? `Rendez-vous avec ${name}` : "Nouveau rendez-vous",
          prospect_name: name ?? "",
          prospect_company: company ?? "",
          meeting_type: copilot?.meeting_type ?? "discovery",
          objective: "",
          offer_id: offer?.id ?? null,
          copilot_profile_id: copilot?.id ?? null,
        },
      },
    ],
  };
}

function copilotReply(ctx: AssistantContext): AssistantReply {
  if (ctx.copilots.length === 0) {
    return {
      content:
        "Tu n'as pas encore de profil de copilote. Commence par un modèle (découverte, closing, négociation…) : il règle le ton et les comportements, et tu ajoutes ensuite tes propres instructions.",
      actions: [{ type: "open_page", label: "Créer mon copilote", payload: { href: "/copilote" } }],
    };
  }
  const copilot = ctx.copilots.find((c) => c.is_default) ?? ctx.copilots[0]!;
  const gaps = [
    !copilot.main_goal && "il n'a pas d'objectif principal",
    copilot.instructions.length === 0 && "il n'a aucune instruction personnalisée",
    !copilot.tone && "son ton n'est pas défini",
  ].filter(Boolean);
  const suggestion = "Avant de parler prix, vérifie que j'ai reformulé le besoin du prospect et obtenu son accord.";
  return {
    content: [
      `Ton copilote principal est **${copilot.name}**${copilot.instructions.length ? ` avec ${copilot.instructions.length} instruction${copilot.instructions.length > 1 ? "s" : ""}` : ""}.`,
      gaps.length ? `À améliorer : ${gaps.join(", ")}.` : "Il est bien configuré. Tu peux encore l'affiner avec des instructions précises.",
      "",
      "Une bonne instruction est courte, concrète et dit **quand** intervenir. Par exemple :",
      `- « ${suggestion} »`,
      "- « Si le prospect parle d'un concurrent, rappelle-moi nos différenciateurs. »",
    ].join("\n"),
    actions: [
      {
        type: "add_copilot_instruction",
        label: "Ajouter la première instruction",
        payload: { copilot_profile_id: copilot.id, instruction: suggestion },
      },
      { type: "open_page", label: "Ouvrir le copilote", payload: { href: `/copilote/${copilot.id}` } },
    ],
  };
}

function offerReply(ctx: AssistantContext): AssistantReply {
  const focused = focusId(ctx.page, "offres");
  const offer = ctx.offers.find((o) => o.id === focused) ?? ctx.offers[0];
  if (!offer) {
    const summary = ctx.business?.offer_summary;
    return {
      content: summary
        ? `Tu n'as pas encore d'offre détaillée. À partir de ce que tu as indiqué à l'inscription (« ${summary.slice(0, 160)} »), je te propose un brouillon à compléter : bénéfices, garanties et objections fréquentes.`
        : "Tu n'as pas encore d'offre. Décris-la en quelques lignes : à qui elle s'adresse, ce qu'elle change pour le client et son prix. Le copilote s'en servira pendant tes appels.",
      actions: summary
        ? [{ type: "create_offer", label: "Créer ce brouillon d'offre", payload: { name: "Mon offre principale", description: summary.slice(0, 5000), objections: [] } }]
        : [{ type: "open_page", label: "Ajouter une offre", payload: { href: "/offres/nouvelle" } }],
    };
  }
  const gaps = [
    !offer.benefits && "les bénéfices concrets pour le client",
    !offer.differentiators && "ce qui te différencie",
    !offer.guarantees && "les garanties que tu peux annoncer",
    offer.objections.length === 0 && "les objections fréquentes et tes réponses",
    !offer.price_label && "le prix ou la fourchette",
  ].filter(Boolean) as string[];
  return {
    content: [
      `Regardons **${offer.name}**.`,
      gaps.length
        ? `Pour que le copilote t'aide vraiment pendant l'appel, il manque :\n${gaps.map((g) => `- ${g}`).join("\n")}`
        : "Ton offre est complète. Pense à mettre à jour les objections après chaque appel difficile.",
      "",
      "Astuce : formule les bénéfices du point de vue du client (« tu gagnes 5 h par semaine ») plutôt que les fonctionnalités.",
    ].join("\n"),
    actions: [{ type: "open_page", label: "Compléter l'offre", payload: { href: `/offres/${offer.id}` } }],
  };
}

function knowledgeReply(ctx: AssistantContext): AssistantReply {
  const kinds = new Set(ctx.knowledge.map((k) => k.kind));
  const missing = [
    !kinds.has("objection") && "des objections avec tes meilleures réponses",
    !kinds.has("case_study") && "une étude de cas client",
    !kinds.has("testimonial") && "des témoignages",
    !kinds.has("script") && "ton script ou ta trame d'appel",
  ].filter(Boolean) as string[];
  const objections = ctx.business?.common_objections;
  return {
    content: [
      ctx.knowledge.length
        ? `Ta base contient ${ctx.knowledge.length} source${ctx.knowledge.length > 1 ? "s" : ""}.`
        : "Ta base de connaissances est vide pour l'instant.",
      missing.length ? `Ce qui aide le plus le copilote et qui te manque :\n${missing.map((m) => `- ${m}`).join("\n")}` : "Elle couvre déjà l'essentiel. Ajoute de nouveaux témoignages au fil de l'eau.",
      objections && !kinds.has("objection")
        ? "\nTu as déjà listé des objections dans ton activité : je peux les ajouter à ta base en un clic."
        : "",
    ]
      .filter(Boolean)
      .join("\n"),
    actions: [
      ...(objections && !kinds.has("objection")
        ? [{ type: "add_knowledge" as const, label: "Ajouter mes objections", payload: { title: "Objections fréquentes", kind: "objection", content: objections.slice(0, 20000) } }]
        : []),
      { type: "open_page", label: "Ouvrir ma base", payload: { href: "/connaissances" } },
    ],
  };
}

function extensionReply(ctx: AssistantContext): AssistantReply {
  return {
    content: ctx.extensionConnected
      ? "Ton extension est connectée. Pendant un Google Meet, ouvre le copilote depuis l'icône SwayCall, choisis ta préparation, puis lance l'écoute après l'écran de consentement. Les suggestions apparaissent dans l'overlay ou le panneau latéral."
      : "Ton extension n'est pas encore connectée. Installe-la depuis la page Extension, puis clique sur « Connecter » : l'association se fait sans mot de passe, avec un code temporaire.",
    actions: [{ type: "open_page", label: ctx.extensionConnected ? "Gérer l'extension" : "Installer l'extension", payload: { href: "/extension" } }],
  };
}

function helpReply(ctx: AssistantContext, greeting: boolean): AssistantReply {
  const hello = greeting ? `Bonjour${ctx.firstName ? ` ${ctx.firstName}` : ""} ! ` : "";
  return {
    content: `${hello}Je peux t'aider à :\n- **préparer un appel** (« prépare mon appel avec Julie Martin »)\n- **régler ton copilote** et ses instructions\n- **travailler une offre** : bénéfices, objections, garanties\n- **enrichir ta base de connaissances**\n- répondre à tes questions sur SwayCall et l'extension`,
    actions: [],
  };
}

export class DemoAssistantEngine implements AssistantEngine {
  readonly id = "demo" as const;
  async reply({ message, context }: Parameters<AssistantEngine["reply"]>[0]): Promise<AssistantReply> {
    switch (detectAssistantIntent(message, context.page)) {
      case "preparation":
        return preparationReply(message, context);
      case "copilot":
        return copilotReply(context);
      case "offer":
        return offerReply(context);
      case "knowledge":
        return knowledgeReply(context);
      case "extension":
        return extensionReply(context);
      case "calls":
        return {
          content: `Tu as ${context.callCount} appel${context.callCount > 1 ? "s" : ""} enregistré${context.callCount > 1 ? "s" : ""}. Chaque appel garde sa transcription et les suggestions affichées, dans la limite de ta durée de conservation.`,
          actions: [{ type: "open_page", label: "Voir mes appels", payload: { href: "/appels" } }],
        };
      case "greeting":
        return helpReply(context, true);
      default:
        return helpReply(context, false);
    }
  }
}
