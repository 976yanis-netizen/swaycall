import { describe, expect, it } from "vitest";
import { billingPeriods, includedFeatures, priceFor, pricingPlans } from "./pricing-data";

describe("Tarifs de lancement", () => {
  it("présente trois volumes croissants et une seule offre recommandée", () => {
    expect(pricingPlans.map((plan) => plan.monthly)).toEqual([30, 60, 100]);
    expect(pricingPlans.map((plan) => plan.hours)).toEqual([5, 20, 50]);
    expect(pricingPlans.filter((plan) => plan.featured)).toHaveLength(1);
    expect(includedFeatures).toContain("Prompteur IA en direct");
  });
  it("calcule exactement le prix mensuel, le total facturé et l’économie annoncée", () => {
    for (const plan of pricingPlans) {
      for (const period of billingPeriods) {
        const { perMonth, total, savings } = priceFor(plan.monthly, period);
        expect(perMonth).toBe(plan.monthly * (100 - period.discount) / 100);
        expect(total).toBe(perMonth * period.months);
        expect(total + savings).toBe(plan.monthly * period.months);
        expect(savings).toBe(plan.monthly * period.months * period.discount / 100);
      }
    }
    expect(priceFor(60, billingPeriods[2])).toEqual({ perMonth: 48, total: 576, savings: 144 });
  });
});
