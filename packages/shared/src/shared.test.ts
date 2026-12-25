import { describe, expect, it } from "vitest";
import { DemoSuggestionEngine, detectCue } from "./suggestions/demo-engine";
import { DEMO_SCRIPT } from "./suggestions/demo-script";
import { offerSchema, optionalUrl, segmentsBatchSchema, extensionTokenRequestSchema, waitlistSchema, siteEventSchema, suggestRequestSchema } from "./schemas";

const seg = (text: string, source: "user" | "prospect" = "prospect") => ({
  clientId: "x", source, text, offsetMs: 1000, final: true,
});

describe("DemoSuggestionEngine", () => {
  it("détecte une objection tarifaire et propose une réponse", async () => {
    const out = await new DemoSuggestionEngine().suggest({ recentSegments: [] }, seg("C'est intéressant mais votre prestation est trop chère."));
    expect(out.map((s) => s.kind)).toEqual(["objection", "reply"]);
    expect(out[1]!.body).toContain("budget");
  });
  it("ignore les propos du commercial", async () => {
    const out = await new DemoSuggestionEngine().suggest({ recentSegments: [] }, seg("C'est trop cher ?", "user"));
    expect(out).toEqual([]);
  });
  it("produit des suggestions variées sur le script de démo", async () => {
    const engine = new DemoSuggestionEngine();
    const kinds = new Set<string>();
    for (const line of DEMO_SCRIPT) {
      for (const s of await engine.suggest({ recentSegments: [] }, seg(line.text, line.source))) kinds.add(s.kind);
    }
    expect([...kinds]).toEqual(expect.arrayContaining(["objection", "reply", "buying_signal", "key_info", "opportunity"]));
  });
});

describe("schémas", () => {
  it("normalise les URL", () => {
    expect(optionalUrl.parse("swaycall.fr")).toBe("https://swaycall.fr");
    expect(optionalUrl.parse("")).toBeNull();
    expect(optionalUrl.safeParse("javascript:alert(1)").success).toBe(false);
  });
  it("valide une offre minimale", () => {
    const o = offerSchema.parse({ name: " Accompagnement ", description: "", objections: [{ objection: "", response: "" }] });
    expect(o).toMatchObject({ name: "Accompagnement", description: null, objections: [] });
  });
  it("refuse une offre sans nom", () => {
    expect(offerSchema.safeParse({ name: "  " }).success).toBe(false);
  });
  it("borne les lots de segments", () => {
    expect(segmentsBatchSchema.safeParse({ segments: [] }).success).toBe(false);
  });
  it("valide les requêtes de jeton", () => {
    expect(extensionTokenRequestSchema.safeParse({ grant_type: "refresh_token", refresh_token: "short" }).success).toBe(false);
  });
});

import { emphasisParts } from "./suggestions/emphasis";
describe("emphasisParts", () => {
  it("découpe le gras sans HTML", () => {
    expect(emphasisParts("Parle du **budget** et de la <b>valeur</b>")).toEqual([
      { text: "Parle du ", bold: false },
      { text: "budget", bold: true },
      { text: " et de la <b>valeur</b>", bold: false },
    ]);
  });
});
describe("DemoSuggestionEngine.help", () => {
  it("renvoie toujours une suggestion", () => {
    const e = new DemoSuggestionEngine();
    expect(e.help({ recentSegments: [] }).title).toBeTruthy();
    const s = e.help({ recentSegments: [{ clientId: "1", source: "prospect", text: "C'est trop cher", offsetMs: 10, final: true }] });
    expect(s.title).toBe("Clarifie l'objection");
  });
});

describe("siteEventSchema", () => {
  it("nettoie et raccourcit les textes", () => {
    const r = siteEventSchema.parse({ kind: "click", path: "/", label: `  Rejoindre\n la liste ${"x".repeat(200)}`, zone: "" });
    expect(r.label).toHaveLength(80);
    expect(r.label?.startsWith("Rejoindre la liste")).toBe(true);
    expect(r.zone).toBeUndefined();
  });
  it("refuse une page non mesurée et un clic sans libellé", () => {
    expect(siteEventSchema.safeParse({ kind: "view", path: "/accueil" }).success).toBe(false);
    expect(siteEventSchema.safeParse({ kind: "click", path: "/" }).success).toBe(false);
  });
});

describe("waitlistSchema", () => {
  it("normalise l'adresse et accepte les champs facultatifs vides", () => {
    const r = waitlistSchema.parse({ email: "  Camille@Exemple.FR ", firstName: "", activity: "" });
    expect(r).toMatchObject({ email: "camille@exemple.fr", firstName: null, activity: null });
  });
  it("refuse une activité inconnue et le champ piège rempli", () => {
    expect(waitlistSchema.safeParse({ email: "a@b.fr", activity: "pirate" }).success).toBe(false);
    expect(waitlistSchema.safeParse({ email: "a@b.fr", website: "spam" }).success).toBe(false);
  });
});

describe("detectCue", () => {
  it("repère un mot-clé dès la phrase partielle", () => {
    expect(detectCue("Franchement c'est un peu cher pour")?.id).toBe("price");
    expect(detectCue("Il faut que j'en parle à mon associé")?.id).toBe("decision-maker");
  });
  it("ne confond pas « cherche », « moins cher » ou « pas de problème » avec une objection", () => {
    for (const t of ["Je cherche une agence", "On a cherché longtemps", "C'est 50 % moins cher que chez les loueurs", "C'est pas cher du tout", "Pas de problème", "N'hésite pas à me dire"]) expect(detectCue(t), t).toBeNull();
  });
  it("garde les vraies objections de prix", () => {
    for (const t of ["C'est trop cher", "Votre offre est chère", "Vos prestations sont très chères", "Quel est le prix ?", "On n'a pas le budget"]) expect(detectCue(t)?.id, t).toBe("price");
    expect(detectCue("J'hésite encore")?.id).toBe("think");
    expect(detectCue("On a un vrai problème de suivi")?.id).toBe("pain");
  });
  it("ne renvoie rien sans mot-clé", () => {
    expect(detectCue("Bonjour, ravi de te rencontrer")).toBeNull();
  });
});

describe("suggestRequestSchema", () => {
  it("accepte mémoire et phrase en cours, avec des valeurs par défaut", () => {
    const parsed = suggestRequestSchema.parse({ recent: [{ source: "prospect", text: "C'est cher", offsetMs: 0 }] });
    expect(parsed.memory).toBe("");
    expect(parsed.partial).toBe(false);
    expect(suggestRequestSchema.safeParse({ recent: [{ source: "prospect", text: "x", offsetMs: 0 }], memory: "a".repeat(3000) }).success).toBe(false);
  });
});

import { detectMeetingPlatform, isoToZonedLocal, zonedLocalToIso } from "./time";
import { callOutcomeSchema, callPreparationSchema } from "./schemas";

describe("heures de rendez-vous (Europe/Paris)", () => {
  it("convertit l'heure saisie en instant UTC, été comme hiver", () => {
    expect(zonedLocalToIso("2026-12-17T14:30", "Europe/Paris")).toBe("2026-12-17T13:30:00.000Z");
    expect(zonedLocalToIso("2026-07-01T09:00", "Europe/Paris")).toBe("2026-07-01T07:00:00.000Z");
    expect(isoToZonedLocal("2026-12-17T13:30:00.000Z", "Europe/Paris")).toBe("2026-12-17T14:30");
    expect(zonedLocalToIso("2026-02-31T10:00", "Europe/Paris")).toBeNull();
    expect(zonedLocalToIso("demain", "Europe/Paris")).toBeNull();
  });
  it("reconnaît la plateforme d'un lien de visio", () => {
    expect(detectMeetingPlatform("https://meet.google.com/abc-defg-hij")).toBe("google_meet");
    expect(detectMeetingPlatform("https://us02web.zoom.us/j/123")).toBe("zoom");
    expect(detectMeetingPlatform("https://exemple.fr/salle")).toBe("other");
    expect(detectMeetingPlatform(null)).toBeNull();
  });
  it("valide la planification d'une préparation", () => {
    const ok = callPreparationSchema.parse({ scheduled_at: "2026-12-17T14:30", duration_minutes: "45", meeting_url: "meet.google.com/abc" });
    expect(ok).toMatchObject({ scheduled_at: "2026-12-17T13:30:00.000Z", duration_minutes: 45, meeting_url: "https://meet.google.com/abc" });
    expect(callPreparationSchema.safeParse({ meeting_url: "javascript:alert(1)" }).success).toBe(false);
    expect(callPreparationSchema.safeParse({ duration_minutes: "2" }).success).toBe(false);
  });
  it("n'accepte un montant que pour un contrat signé", () => {
    expect(callOutcomeSchema.parse({ outcome: "won", amount: "4 500,50" })).toEqual({ outcome: "won", amount: 4500.5 });
    expect(callOutcomeSchema.parse({ outcome: "lost", amount: "300" })).toEqual({ outcome: "lost", amount: null });
    expect(callOutcomeSchema.safeParse({ outcome: "won", amount: "-1" }).success).toBe(false);
    expect(callOutcomeSchema.safeParse({ outcome: "perdu" }).success).toBe(false);
  });
});
