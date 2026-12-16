import { describe, expect, it } from "vitest";
import { DemoSuggestionEngine, detectCue } from "./suggestions/demo-engine";
import { DEMO_SCRIPT } from "./suggestions/demo-script";
import { offerSchema, optionalUrl, segmentsBatchSchema, extensionTokenRequestSchema, waitlistSchema, suggestRequestSchema } from "./schemas";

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
