// Hypothèses de lancement : tarifs et quotas de présentation, sans facturation ni contrôle d'accès.
export const billingPeriods = [
  { id: "monthly", label: "Mensuel", months: 1, discount: 0, invoice: "par mois" },
  { id: "quarterly", label: "Trimestriel", months: 3, discount: 10, invoice: "par trimestre" },
  { id: "annual", label: "Annuel", months: 12, discount: 20, invoice: "par an" },
] as const;
export type BillingPeriod = (typeof billingPeriods)[number];

export const pricingPlans = [
  { name: "Starter", description: "Pour tes premiers rendez-vous.", monthly: 30, hours: 5, copilots: 1, offers: 3, featured: false },
  { name: "Pro", description: "Pour vendre chaque semaine.", monthly: 60, hours: 20, copilots: 3, offers: 10, featured: true },
  { name: "Business", description: "Pour un rythme de vente intensif.", monthly: 100, hours: 50, copilots: 10, offers: 30, featured: false },
] as const;

export const includedFeatures = [
  "Préparation des rendez-vous",
  "Prompteur IA en direct",
  "Aide et réponses aux objections",
  "Transcription et historique",
  "Base de connaissances",
  "Suivi des performances",
] as const;

export function priceFor(monthly: number, period: BillingPeriod) {
  const perMonth = Math.round(monthly * (100 - period.discount)) / 100;
  return { perMonth, total: perMonth * period.months, savings: (monthly - perMonth) * period.months };
}

const formatter = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 2, minimumFractionDigits: 0 });
export const euros = (amount: number) => formatter.format(amount);
