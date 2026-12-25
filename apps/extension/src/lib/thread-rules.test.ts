import { describe, expect, it } from "vitest";
import { closeEnough, isFiller, sameLine, wasSaid } from "./thread-rules";

describe("isFiller", () => {
  it("ignore les mots de remplissage et les phrases coupées", () => {
    for (const t of ["Hop.", "Ouais.", "Hmm.", "OK, ça roule-", "Euh, tac.", "Que-", "Alors.", "Voilà. Ah voilà."]) expect(isFiller(t), t).toBe(true);
  });
  it("garde les phrases courtes qui disent quelque chose", () => {
    for (const t of ["C'est trop cher.", "Combien ?", "Et le prix ?", "Je dois y réfléchir."]) expect(isFiller(t), t).toBe(false);
  });
  it("garde un oui ou un non qui répond à une question du vendeur", () => {
    expect(isFiller("Oui.", "Tu décides seul ?")).toBe(false);
    expect(isFiller("Oui.", "Je t'explique le déroulé.")).toBe(true);
  });
});

describe("fil des répliques", () => {
  it("reconnaît deux répliques équivalentes", () => {
    expect(sameLine("Lequel de ces **services** te parle le plus ?", "Parmi ces services, lequel te parle le plus ?")).toBe(true);
    expect(sameLine("Lequel de ces services te paraît utile ?", "Tu décides seul ou avec un associé ?")).toBe(false);
  });
  it("sait si le vendeur a repris la réplique", () => {
    expect(wasSaid("Et ton **activité**, ça marche en ce moment ?", ["OK.", "Du coup ton activité, elle marche bien en ce moment ? ça marche ?"])).toBe(true);
    expect(wasSaid("Et ton **activité**, ça marche en ce moment ?", ["Ouais.", "OK."])).toBe(false);
  });
  it("réutilise une suggestion anticipée seulement si la phrase est presque la même", () => {
    expect(closeEnough("je trouve que c'est un peu", "Je trouve que c'est un peu cher.")).toBe(true);
    expect(closeEnough("je trouve que c'est", "Je trouve que c'est bien mais il faut que j'en parle à mon associé.")).toBe(false);
  });
});
