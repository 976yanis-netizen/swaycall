import { describe as suite, it, expect } from "vitest";
import { isMarketingPath, marketingPaths } from "@swaycall/shared/marketing";
import { describe } from "./catalog";
import { features } from "./product";
import { audiences } from "./audiences";
import { drafts, featureGroups, toolGroups } from "./config";
import { stories, objections } from "./stories";
import { guides } from "./guides";
import { tools } from "./tools";

suite("Catalogue public", () => {
  it("décrit chaque page et exclut les brouillons et les espaces privés", () => {
    const intros = marketingPaths.map((path) => {
      const { title, intro } = describe(path);
      expect(title).toBeTruthy();
      expect(intro.length).toBeGreaterThan(30);
      return intro;
    });
    expect(new Set(intros).size).toBe(intros.length);
    for (const path of [...drafts, "/accueil", "/offres", "/aide", "/copilote", "/outils/inconnu", "/fonctionnalites/copilote/prive"])
      expect(isMarketingPath(path)).toBe(false);
  });
  it("relie chaque fiche à des contenus existants", () => {
    for (const page of [...Object.values(features), ...Object.values(audiences), ...Object.values(guides)])
      for (const link of page.links) expect(isMarketingPath(link)).toBe(true);
    for (const path of featureGroups.flatMap((g) => g.paths)) expect(features[path]).toBeDefined();
    for (const path of toolGroups.flatMap((g) => g.paths)) expect(path === "/outils/simulateur-vente" || !!tools[path]).toBe(true);
  });
  it("associe les métiers à des démos complètes", () => {
    expect(stories).toHaveLength(6);
    expect(objections).toHaveLength(5);
    for (const page of Object.values(audiences)) expect(stories.some((s) => s.path === page.example)).toBe(true);
    for (const story of stories) {
      expect(isMarketingPath(story.path)).toBe(true);
      expect(Object.values(story).every(Boolean)).toBe(true);
    }
  });
});
suite("Outils locaux", () => {
  for (const [path, tool] of Object.entries(tools)) {
    it("produit un résultat pour " + path, () => {
      const fields = tool.fields.map((f) => (f.number ? "10" : (f.choices?.[0] ?? f.example ?? "")));
      const result = tool.run(fields);
      expect(result.text.length).toBeGreaterThan(25);
      expect(result.text).not.toMatch(/undefined|NaN|Infinity/);
      expect(isMarketingPath(tool.related)).toBe(true);
    });
  }
  it("calcule le taux, y compris sans montant, et rejette les volumes incohérents", () => {
    const run = tools["/outils/calculateur-taux-closing"]!.run;
    expect(run(["8", "3", "1200.50"]).bars?.[0][1]).toBe(37.5);
    expect(run(["8", "0", ""]).text).not.toContain("€");
    expect(() => run(["0", "0", ""])).toThrow();
    expect(() => run(["3", "4", ""])).toThrow();
  });
  it("simule le CA sur douze mois à volume constant", () => {
    const text = tools["/outils/calculateur-ca-potentiel"]!.run(["20", "10", "15", "1000"]).text.replace(/\s/g, "");
    expect(text).toContain("Écartmensuel·1000,00€");
    expect(text).toContain("Écartannuel·12000,00€");
  });
  it("repère les freins et invalide les textes trop courts", () => {
    const run = tools["/outils/analyseur-appel"]!.run;
    expect(() => run(["Bonjour"])).toThrow();
    expect(run(["C’est trop cher.\nOn en reparle jeudi ?"]).text).toContain("Freins possibles · 1");
    expect(() => tools["/outils/evaluateur-pitch"]!.run(["Bonjour"])).toThrow();
  });
});
