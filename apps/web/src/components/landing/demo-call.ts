import type { T } from "./i18n";

export const demoCall = (t: T) => ({
  prospect: "Clara Martin",
  company: "Atelier Nord",
  offer: t("Refonte du site + suivi 3 mois", "Website redesign + 3-month follow-up"),
  goal: t("Valider le périmètre et la prochaine étape", "Agree on scope and the next step"),
  objection: t("J'ai reçu un devis moins cher.", "I got a cheaper quote."),
});

/** Noms fictifs, identiques dans les deux langues. */
export const DEMO_NAMES = { prospect: "Clara Martin", company: "Atelier Nord" } as const;
