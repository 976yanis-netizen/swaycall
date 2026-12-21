import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Pricing } from "./pricing";

const primary = { href: "/liste-attente", label: "Rejoindre la liste d’attente", short: "Liste d’attente" };

describe("Page tarifs publique", () => {
  it("affiche les trois formules, leurs volumes et les trois modes de facturation", () => {
    const html = renderToStaticMarkup(<Pricing primary={primary} />);
    expect(html).toContain("Starter");
    expect(html).toContain("Pro");
    expect(html).toContain("Business");
    expect(html).toContain("Trimestriel");
    expect(html).toContain("Annuel");
    expect(html).toContain("Tarifs et volumes indicatifs");
    expect(html).toMatch(/<input(?=[^>]*checked="")(?=[^>]*value="monthly")[^>]*>/);
    expect(html).toContain('id="comparatif"');
    expect(html).toContain('href="/demo"');
    expect(html.match(/href="\/liste-attente"/g)).toHaveLength(3);
    expect(html).not.toContain("checkout");
  });
  it("respecte le lien de l’espace pour un compte connecté", () => {
    const html = renderToStaticMarkup(<Pricing primary={{ href: "/accueil", label: "Ouvrir mon espace", short: "Mon espace" }} />);
    expect(html.match(/href="\/accueil"/g)).toHaveLength(3);
    expect(html).not.toContain('href="/liste-attente"');
  });
});
