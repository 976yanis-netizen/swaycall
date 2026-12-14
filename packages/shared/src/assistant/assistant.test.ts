import { describe, expect, it } from "vitest";
import { DemoAssistantEngine, detectAssistantIntent, extractProspect } from "./demo-engine";
import { sanitizeAssistantAction, type AssistantContext } from "./types";

const ctx: AssistantContext = {
  firstName: "Ires",
  page: "/accueil",
  business: { company_name: "Atelier", offer_summary: "Accompagnement commercial", ideal_customer: null, common_objections: "C'est trop cher", selling_points: null, guarantees: null },
  offers: [{ id: "11111111-1111-4111-8111-111111111111", name: "Coaching", price_label: null, description: null, benefits: null, guarantees: null, differentiators: null, objections: [] }],
  copilots: [{ id: "22222222-2222-4222-8222-222222222222", name: "Closing", is_default: true, main_goal: null, tone: null, meeting_type: "closing", instructions: [] }],
  preparations: [],
  knowledge: [],
  callCount: 0,
  extensionConnected: false,
};

describe("assistant (démo)", () => {
  it("détecte l'intention, avec repli sur la page", () => {
    expect(detectAssistantIntent("Aide-moi à préparer mon rdv", "/accueil")).toBe("preparation");
    expect(detectAssistantIntent("Que me conseilles-tu ?", "/offres/abc")).toBe("offer");
    expect(detectAssistantIntent("Salut", "/accueil")).toBe("greeting");
  });

  it("extrait le prospect et l'entreprise", () => {
    expect(extractProspect("Prépare mon appel avec Julie Martin de chez Acme")).toEqual({ name: "Julie Martin", company: "Acme" });
    expect(extractProspect("prépare un appel")).toEqual({ name: null, company: null });
  });

  it("propose des actions valides et rattachées aux données de l'utilisateur", async () => {
    const engine = new DemoAssistantEngine();
    const prep = await engine.reply({ message: "Prépare mon appel avec Julie Martin", history: [], context: ctx });
    expect(prep.actions[0]?.type).toBe("create_preparation");
    expect(prep.actions[0]?.payload).toMatchObject({ prospect_name: "Julie Martin", offer_id: ctx.offers[0]!.id, copilot_profile_id: ctx.copilots[0]!.id });
    for (const message of ["Prépare mon appel avec Julie", "Améliore mon copilote", "Travaille mon offre", "Enrichir ma base de connaissances", "Comment installer l'extension ?", "bonjour"]) {
      const reply = await engine.reply({ message, history: [], context: ctx });
      expect(reply.content.length).toBeGreaterThan(20);
      for (const a of reply.actions) expect(sanitizeAssistantAction(a), `${message} → ${a.type}`).not.toBeNull();
    }
  });

  it("refuse les actions invalides ou vers l'extérieur", () => {
    expect(sanitizeAssistantAction({ type: "open_page", label: "x", payload: { href: "https://evil.example" } })).toBeNull();
    expect(sanitizeAssistantAction({ type: "open_page", label: "x", payload: { href: "//evil.example" } })).toBeNull();
    expect(sanitizeAssistantAction({ type: "delete_everything", label: "x", payload: {} })).toBeNull();
    expect(sanitizeAssistantAction({ type: "add_copilot_instruction", label: "", payload: { copilot_profile_id: "pas-un-uuid", instruction: "x" } })).toBeNull();
    expect(sanitizeAssistantAction({ type: "open_page", label: "", payload: { href: "/offres/nouvelle" } })?.label).toBe("Ouvrir la page");
  });
});
