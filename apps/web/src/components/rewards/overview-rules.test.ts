import { describe, expect, it } from "vitest";
import { benefitAccess, nextBenefit, splitActions, splitBenefits } from "./overview-rules";
import type { MissionStatus, ShopItem } from "@/lib/server/rewards/queries";

const action = (id: string, icon = "clipboard-list", validation = "form", event_id: string | null = null) => ({ id, icon, validation, event_id });
const item = (id: string, cost: number, category = "minutes", state: ShopItem["state"] = "available", per_member_limit = 1) => ({ id, cost, category, state, per_member_limit });
const done: MissionStatus = { state: "done", count: 1, note: null };

describe("Rewards simplifiés", () => {
  it("sépare les actions utiles des partages et événements sans supprimer les actions publiées", () => {
    const missions = [action("signup", "mail-check", "auto"), action("referral", "user-plus", "auto"), action("social", "share-2", "manual"), action("survey"), action("feedback", "message-square", "manual"), action("event", "video", "manual", "event-id"), action("beta", "video", "manual"), action("extra")];
    const { primary, secondary } = splitActions(missions, { survey: done });
    expect(primary.map((m) => m.id)).toEqual(["feedback", "beta", "extra"]);
    expect(secondary.map((m) => m.id)).toEqual(["social", "survey", "event"]);
    expect(splitActions([])).toEqual({primary: [], secondary: []});
  });
  it("limite les avantages principaux à quatre, sans perdre les anciennes récompenses", () => {
    const items = [item("physical", 100, "physique"), item("used", 100), item("core1", 200), item("core2", 300, "abonnement"), item("core3", 400, "reduction"), item("core4", 500, "acces"), item("upcoming", 600, "acces", "upcoming"), item("soldout", 700, "minutes", "sold_out")];
    const { primary, secondary } = splitBenefits(items, new Map([["used", 1]]));
    expect(primary.map((i) => i.id)).toEqual(["core1", "core2", "core3", "core4"]);
    expect(secondary.map((i) => i.id)).toEqual(["physical", "used", "upcoming", "soldout"]);
    expect(primary.length + secondary.length).toBe(items.length);
  });
  it("ne propose pas en objectif les avantages indisponibles ou déjà obtenus à la limite", () => {
    const items = [item("used", 20), item("ended", 30, "minutes", "ended"), item("upcoming", 40, "minutes", "upcoming"), item("soldout", 50, "minutes", "sold_out"), item("physical", 60, "physique"), item("core", 500), item("more", 800), item("repeat", 900, "minutes", "available", 2)];
    const counts = new Map([["used", 1], ["repeat", 1]]);
    expect(nextBenefit(items, 100, counts)?.id).toBe("core");
    expect(nextBenefit(items, 500, counts)?.id).toBe("core");
    expect(nextBenefit(items.slice(0, 4), 500, counts)).toBeUndefined();
    expect(nextBenefit(items.slice(0, 5), 500, counts)?.id).toBe("physical");
    expect(nextBenefit([items[7]!], 900, counts)?.id).toBe("repeat");
  });
  it("distingue les échanges possibles, le manque de points et les limites", () => {
    const benefit = item("a", 500, "minutes", "available", 2);
    expect(benefitAccess(benefit, 499, new Map())).toBe("short");
    expect(benefitAccess(benefit, 500, new Map([["a", 1]]))).toBe("redeem");
    expect(benefitAccess(benefit, 1000, new Map([["a", 2]]))).toBe("limit");
    expect(benefitAccess({...benefit, state: "sold_out"}, 1000, new Map())).toBe("sold_out");
  });
});
