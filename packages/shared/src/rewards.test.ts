import { describe, expect, it } from "vitest";
import { canonicalEmail, isDisposableEmail, isoWeekKey, parseQuestions, parseTiers, tierFor, formatQuestions, displayNameSchema } from "./rewards";

describe("Rewards", () => {
  it("normalise les adresses pour bloquer les doublons déguisés", () => {
    expect(canonicalEmail("Jean.Dupont+promo@Gmail.com")).toBe("jeandupont@gmail.com");
    expect(canonicalEmail("jean.dupont@googlemail.com")).toBe("jeandupont@gmail.com");
    expect(canonicalEmail("jean.dupont+x@agence.fr")).toBe("jean.dupont@agence.fr");
    expect(isDisposableEmail("a@yopmail.com")).toBe(true);
    expect(isDisposableEmail("a@agence.fr")).toBe(false);
  });
  it("calcule la semaine ISO en heure de Paris", () => {
    expect(isoWeekKey(new Date("2026-12-18T12:00:00Z"))).toBe("2026-W51");
    expect(isoWeekKey(new Date("2027-01-01T12:00:00Z"))).toBe("2026-W53");
    // Dimanche 23 h 30 UTC = lundi à Paris.
    expect(isoWeekKey(new Date("2026-12-20T23:30:00Z"))).toBe("2026-W52");
  });
  it("situe un membre dans les paliers", () => {
    const tiers = [
      { name: "Membre", min: 0 },
      { name: "Ambassadeur", min: 500 },
      { name: "Fondateur", min: 1500 },
    ];
    expect(tierFor(tiers, 250)).toMatchObject({ current: { name: "Membre" }, next: { name: "Ambassadeur" }, progress: 0.5 });
    expect(tierFor(tiers, 2000)).toMatchObject({ current: { name: "Fondateur" }, next: null, progress: 1, level: 3 });
    expect(parseTiers("Membre:0, Pro:100").success).toBe(true);
    expect(parseTiers("Membre:10, Pro:100").success).toBe(false);
    expect(parseTiers("Membre:0, Pro:0").success).toBe(false);
  });
  it("lit les questionnaires écrits une question par ligne", () => {
    const q = parseQuestions("Combien ? | Peu / Beaucoup\nTon défi ?\n\n x");
    expect(q).toEqual([
      { label: "Combien ?", options: ["Peu", "Beaucoup"] },
      { label: "Ton défi ?", options: [] },
    ]);
    expect(parseQuestions(formatQuestions(q))).toEqual(q);
  });
  it("refuse les liens dans les pseudonymes", () => {
    expect(displayNameSchema.safeParse("Julie M.").success).toBe(true);
    expect(displayNameSchema.safeParse("www.spam.fr").success).toBe(false);
    expect(displayNameSchema.safeParse("<b>").success).toBe(false);
  });
});
