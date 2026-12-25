import type { SuggestionKind } from "../constants";
import type { TranscriptSegment } from "../transcription/types";
import type { Suggestion, SuggestionContext, SuggestionEngine } from "./types";

/**
 * Moteur de démonstration : règles simples sur les propos du prospect.
 * Il ne prétend pas comprendre la conversation ; il sert à tester l'expérience
 * en temps réel et sera remplacé par un vrai moteur sans changer l'interface.
 */
interface Rule {
  id: string;
  kind: SuggestionKind;
  pattern: RegExp;
  title: string;
  body: (ctx: SuggestionContext) => string;
  say?: string;
  /** Suggestion complémentaire facultative (ex. objection + réponse). */
  followUp?: { kind: SuggestionKind; title: string; body: (ctx: SuggestionContext) => string; say?: string };
}

export const normalizeForCue = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");

const RULES: Rule[] = [
  {
    id: "price",
    kind: "objection",
    // « cherche » n'est pas « cher » ; « moins cher » ou « pas cher » n'est pas une objection.
    pattern: /(?<!\b(?:moins|pas|pas (?:tres|si|trop|extremement|specialement)) )\bchere?s?\b|\b(prix|budget|tarif|couteu|cout\b|investissement)/,
    title: "Objection tarifaire",
    body: () => "Le prospect remet en question le prix.",
    followUp: {
      kind: "reply",
      title: "Clarifie l'objection",
      say: "Quand tu dis que c'est cher, tu compares à ton **budget** ou au **résultat** que tu attends ?",
      body: () =>
        "Demande-lui si son hésitation porte sur le **budget disponible** ou sur la **valeur perçue** de ton accompagnement.",
    },
  },
  {
    id: "think",
    kind: "objection",
    pattern: /\b(reflechi|y penser|pas pret|pas sur|hesit(?!e[sz]? (?:surtout )?pas)|prendre le temps)/,
    title: "Hésitation",
    body: () => "Le prospect veut repousser sa décision.",
    followUp: {
      kind: "question",
      title: "Identifie ce qui manque",
      say: "Qu'est-ce qui te manquerait aujourd'hui pour **décider sereinement** ?",
      body: () => "Demande-lui **ce qui lui manque** aujourd'hui pour décider en toute confiance.",
    },
  },
  {
    id: "after-signature",
    kind: "buying_signal",
    pattern: /\b(apres la signature|comment se passe|on commence quand|demarr|prochaines etapes|onboarding)/,
    title: "Signal d'intérêt",
    say: "On démarre par un **atelier de cadrage**, puis on construit ton plan ensemble. On cale une date ?",
    body: () =>
      "Signal d'intérêt : explique concrètement les **prochaines étapes** et le **déroulement de l'onboarding**.",
  },
  {
    id: "goal",
    kind: "key_info",
    pattern: /\b(objectif|doubler|tripler|croissance|prochains mois)/,
    title: "Objectif à retenir",
    body: () => "Relie les bénéfices de ton offre à **son objectif**.",
  },
  {
    id: "competitor",
    kind: "objection",
    pattern: /\b(concurren|autre prestataire|autre agence|on travaille deja avec|on compare)/,
    title: "Comparaison en cours",
    body: () => "Le prospect compare plusieurs solutions.",
    followUp: {
      kind: "question",
      title: "Comprends ses critères",
      say: "Qu'est-ce qui comptera **le plus** dans ton choix final ?",
      body: () => "Demande-lui quels **critères** compteront le plus dans son choix final.",
    },
  },
  {
    id: "decision-maker",
    kind: "question",
    pattern: /\b(associe|mon boss|ma direction|en parler a|valider avec|comite)/,
    title: "Autre décideur",
    say: "Qui d'autre participe à la décision, et **qu'est-ce qui comptera pour lui** ?",
    body: () => "Demande **qui d'autre décide** et ce qui comptera pour cette personne.",
  },
  {
    id: "pain",
    kind: "opportunity",
    pattern: /\b((?<!\b(?:pas de|pas|sans|aucun) )probleme|galere|difficile|on perd|frustr|ca ne marche pas)/,
    title: "Douleur exprimée",
    say: "Ça te coûte combien aujourd'hui, en **temps** ou en **clients perdus** ?",
    body: () => "Fais-lui chiffrer l'impact : **temps**, **argent**, **opportunités perdues**.",
  },
];

/**
 * Repère instantané : mot-clé reconnu dans ce que dit le prospect, avant même la fin de sa phrase.
 * Ce n'est pas une analyse : l'interface l'affiche comme un simple « repère ».
 */
export interface CallCue {
  id: string;
  kind: SuggestionKind;
  label: string;
}

export function detectCue(text: string): CallCue | null {
  const t = normalizeForCue(text);
  const rule = RULES.find((r) => r.pattern.test(t));
  return rule ? { id: rule.id, kind: rule.kind, label: rule.title } : null;
}

let counter = 0;
const nextId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${(counter++).toString(36)}`;

export class DemoSuggestionEngine implements SuggestionEngine {
  readonly id = "demo" as const;
  private fired = new Set<string>();

  async suggest(context: SuggestionContext, latest: TranscriptSegment): Promise<Suggestion[]> {
    if (latest.source !== "prospect" || !latest.final) return [];
    const text = normalizeForCue(latest.text);
    const out: Suggestion[] = [];
    for (const rule of RULES) {
      if (!rule.pattern.test(text)) continue;
      // Une même règle ne se déclenche pas deux fois d'affilée.
      if (this.fired.has(rule.id) && context.previous?.at(-1)?.title === rule.title) continue;
      this.fired.add(rule.id);
      out.push({
        clientId: nextId(rule.id),
        kind: rule.kind,
        title: rule.title,
        body: rule.body(context),
        say: rule.say,
        triggerText: latest.text,
        offsetMs: latest.offsetMs,
        engine: "demo",
      });
      if (rule.followUp) {
        out.push({
          clientId: nextId(`${rule.id}-f`),
          kind: rule.followUp.kind,
          title: rule.followUp.title,
          body: rule.followUp.body(context),
          say: rule.followUp.say,
          triggerText: latest.text,
          offsetMs: latest.offsetMs,
          engine: "demo",
        });
      }
      break;
    }
    return out;
  }

  /**
   * Bouton « Aide » : le vendeur demande une piste maintenant. On réutilise la règle qui
   * correspond aux derniers propos du prospect, sinon une relance générique (jamais présentée
   * comme une analyse : le mode démonstration est signalé dans l'interface).
   */
  help(context: SuggestionContext): Suggestion {
    const lastProspect = [...context.recentSegments].reverse().find((s) => s.source === "prospect");
    const offsetMs = context.recentSegments.at(-1)?.offsetMs ?? 0;
    const text = lastProspect ? normalizeForCue(lastProspect.text) : "";
    const seen = new Set(context.previous?.map((p) => p.title));
    const rule = RULES.find((r) => r.pattern.test(text));
    const pick = rule?.followUp ?? (rule ? { kind: rule.kind, title: rule.title, body: rule.body, say: rule.say } : null);
    // Pas de doublon : si la piste a déjà été affichée, on passe à une relance générique.
    if (pick && !seen.has(pick.title)) {
      return { clientId: nextId("help"), kind: pick.kind, title: pick.title, body: pick.body(context), say: pick.say, triggerText: lastProspect?.text, offsetMs, engine: "demo" };
    }
    const fresh = HELP_FALLBACKS.filter((f) => !seen.has(f.title));
    const pool = fresh.length > 0 ? fresh : HELP_FALLBACKS;
    const g = pool[this.helpIndex++ % pool.length]!;
    return { clientId: nextId("help"), kind: g.kind, title: g.title, body: g.body, say: g.say, offsetMs, engine: "demo" };
  }
  private helpIndex = 0;
}

const HELP_FALLBACKS: { kind: SuggestionKind; title: string; body: string; say: string }[] = [
  { kind: "question", title: "Relance ouverte", body: "Ouvre la discussion sur ses priorités.", say: "Qu'est-ce qui est **le plus important** pour toi dans ce projet ?" },
  { kind: "question", title: "Creuse l'enjeu", body: "Fais-lui mesurer le coût de l'inaction.", say: "Et si rien ne change d'ici six mois, **qu'est-ce que ça donne** pour toi ?" },
  { kind: "reply", title: "Reformule", body: "Montre que tu as compris avant d'avancer.", say: "Si je reformule bien ce que tu me dis… **c'est bien ça ?**" },
];
