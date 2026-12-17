import { describe, expect, it } from "vitest";
import { clickEventFor, EVENTS } from "./analytics-events";

describe("clickEventFor", () => {
  it("reconnaît les appels à l'action", () => {
    expect(clickEventFor("/liste-attente", "/")?.event).toBe(EVENTS.listeAttente);
    expect(clickEventFor("/connexion", "/en")?.event).toBe(EVENTS.connexion);
    expect(clickEventFor("/inscription", "/liste-attente")?.event).toBe(EVENTS.activerInvitation);
  });
  it("distingue ancres, langue et logo", () => {
    expect(clickEventFor("#piliers", "/")).toEqual({ event: EVENTS.ancre, props: { cible: "piliers" } });
    expect(clickEventFor("/en#faq", "/en")).toEqual({ event: EVENTS.ancre, props: { cible: "faq" } });
    expect(clickEventFor("/en", "/")).toEqual({ event: EVENTS.langue, props: { cible: "en" } });
    expect(clickEventFor("/", "/")?.event).toBe(EVENTS.logo);
    expect(clickEventFor("/", "/confidentialite")?.event).toBe(EVENTS.logo);
  });
  it("gère les liens externes et l'attribut explicite", () => {
    expect(clickEventFor("https://elevenlabs.io/privacy-policy", "/confidentialite")).toEqual({
      event: EVENTS.lienExterne,
      props: { cible: "elevenlabs.io" },
    });
    expect(clickEventFor("", "/", "ouverture_menu_mobile")?.event).toBe("ouverture_menu_mobile");
    expect(clickEventFor("", "/")).toBeNull();
  });
});
