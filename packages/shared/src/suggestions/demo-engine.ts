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
  /** Suggestion complémentaire facultative (ex. objection + réponse). */
  followUp?: { kind: SuggestionKind; title: string; body: (ctx: SuggestionContext) => string };
}

const normalize = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");

const RULES: Rule[] = [
  {
    id: "price",
    kind: "objection",
    pattern: /\b(trop cher|cher|prix|budget|tarif|couteu|cout\b|investissement)/,
    title: "Objection tarifaire",
    body: () => "Le prospect remet en question le prix.",
    followUp: {
      kind: "reply",
      title: "Clarifie l'objection",
      body: () =>
        "Demande-lui si son hésitation concerne le budget disponible ou la valeur qu'il perçoit dans ton accompagnement.",
    },
  },
  {
    id: "think",
    kind: "objection",
    pattern: /\b(reflechi|y penser|pas pret|pas sur|hesit|prendre le temps)/,
    title: "Hésitation",
    body: () => "Le prospect veut repousser sa décision.",
    followUp: {
      kind: "question",
      title: "Identifie ce qui manque",
      body: () => "Demande-lui ce qui lui manque aujourd'hui pour prendre sa décision en toute confiance.",
    },
  },
  {
    id: "after-signature",
    kind: "buying_signal",
    pattern: /\b(apres la signature|comment se passe|on commence quand|demarr|prochaines etapes|onboarding)/,
    title: "Signal d'intérêt",
    body: () =>
      "C'est un signal d'intérêt. Explique concrètement les prochaines étapes et le déroulement de l'onboarding.",
  },
  {
    id: "goal",
    kind: "key_info",
    pattern: /\b(objectif|doubler|tripler|croissance|prochains mois)/,
    title: "Objectif à retenir",
    body: () => "Retiens cet objectif pour relier les bénéfices de ton offre à ses ambitions.",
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
      body: () => "Demande-lui quels critères compteront le plus dans son choix final.",
    },
  },
  {
    id: "decision-maker",
    kind: "question",
    pattern: /\b(associe|mon boss|ma direction|en parler a|valider avec|comite)/,
    title: "Autre décideur",
    body: () => "Demande qui d'autre participe à la décision et ce qui comptera pour cette personne.",
  },
  {
    id: "pain",
    kind: "opportunity",
    pattern: /\b(probleme|galere|difficile|on perd|frustr|ca ne marche pas)/,
    title: "Douleur exprimée",
    body: () => "Fais-lui préciser l'impact concret de ce problème : temps, argent, opportunités perdues.",
  },
];

let counter = 0;
const nextId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${(counter++).toString(36)}`;

export class DemoSuggestionEngine implements SuggestionEngine {
  readonly id = "demo" as const;
  private fired = new Set<string>();

  async suggest(context: SuggestionContext, latest: TranscriptSegment): Promise<Suggestion[]> {
    if (latest.source !== "prospect" || !latest.final) return [];
    const text = normalize(latest.text);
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
          triggerText: latest.text,
          offsetMs: latest.offsetMs,
          engine: "demo",
        });
      }
      break;
    }
    return out;
  }
}
