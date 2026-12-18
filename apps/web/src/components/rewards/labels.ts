export const nf = new Intl.NumberFormat("fr-FR");
export const pts = (n: number) => `${nf.format(n)} pt${Math.abs(n) > 1 ? "s" : ""}`;

export const CADENCE: Record<string, string> = { once: "Une fois", weekly: "Chaque semaine", repeatable: "Répétable" };
export const VALIDATION: Record<string, string> = {
  auto: "Validation automatique",
  form: "Validée à l'envoi",
  manual: "Vérifiée par l'équipe sous 48 h",
};
export const ITEM_STATE: Record<string, string> = {
  available: "Disponible",
  upcoming: "Bientôt",
  sold_out: "Épuisée",
  ended: "Terminée",
};

const dateFmt = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
const dayFmt = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "short", year: "numeric" });
export const formatWhen = (iso: string) => dateFmt.format(new Date(iso));
export const formatDay = (iso: string) => dayFmt.format(new Date(iso));

export const ordinal = (n: number) => (n === 1 ? "1er" : `${nf.format(n)}e`);
export const FLAG_LABEL: Record<string, string> = {
  meme_reseau: "Même réseau que le parrain",
  meme_appareil: "Même appareil que le parrain",
  parrain_inactif: "Parrain suspendu ou non confirmé",
};
export const flagsText = (flags: string[]) => flags.map((f) => FLAG_LABEL[f] ?? f).join(", ");
