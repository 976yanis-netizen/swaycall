import { describe, expect, it } from "vitest";
import { clampStep, nextAction, tourSteps } from "./tour-steps";

describe("visite guidée", () => {
  it("compte quatre écrans et salue par le prénom", () => {
    const steps = tourSteps(" Ires ");
    expect(steps).toHaveLength(4);
    expect(steps[0]!.title).toBe("Bienvenue, Ires.");
    expect(steps.at(-1)!.action).toBe("C'est parti");
  });

  it("reste naturelle sans prénom", () => {
    expect(tourSteps(null)[0]!.title).toBe("Bienvenue.");
    expect(tourSteps("  ")[0]!.title).toBe("Bienvenue.");
  });

  it("ne sort jamais des bornes", () => {
    expect(clampStep(-1, 4)).toBe(0);
    expect(clampStep(9, 4)).toBe(3);
    expect(clampStep(2, 4)).toBe(2);
  });

  it("adapte la suite à l'état réel de l'extension", () => {
    expect(nextAction(false)?.href).toBe("/extension");
    expect(nextAction(true)?.href).toBe("/preparation/nouvelle");
    expect(nextAction(null)).toBeNull();
  });
});
