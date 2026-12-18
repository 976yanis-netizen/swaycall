import type { T } from "../landing/i18n";
import type { MarketingPath } from "@swaycall/shared/marketing";

// Lors du lancement, modifier ce point d’entrée et renseigner les offres validées.
export const access = {
  href: "/liste-attente",
  fr: "Rejoindre la liste d'attente",
  en: "Join the waitlist",
  shortFr: "Liste d’attente",
  shortEn: "Waitlist",
};
export function primaryCta(signedIn: boolean, t: T) {
  return signedIn
    ? { href: "/accueil", label: t("Ouvrir mon espace", "Open my workspace"), short: t("Mon espace", "My workspace") }
    : { href: access.href, label: t(access.fr, access.en), short: t(access.shortFr, access.shortEn) };
}
export type Primary = ReturnType<typeof primaryCta>;
export const drafts = [
  "/blog",
  "/modeles",
  "/etudes",
  "/lexique",
  "/comparatifs",
  "/alternatives",
  "/aide",
  "/ambassadeurs",
  ...["google-agenda", "gmail", "zoom", "microsoft-teams", "calendly", "hubspot", "pipedrive"].map((name) => "/integrations/" + name),
];
export const plans: { name: string; monthly: string; yearly?: string; limits: Record<string, string>; href: string }[] = [];
export const proof: {
  kind: "avis" | "témoignage" | "cas client" | "logo" | "statistique";
  source: string;
  text: string;
  logo?: string;
  href?: string;
}[] = [];
export const featureGroups: { name: string; paths: MarketingPath[] }[] = [
  { name: "Avant l’appel", paths: ["/fonctionnalites/preparation-appel", "/fonctionnalites/base-de-connaissances"] },
  { name: "Pendant l’appel", paths: ["/fonctionnalites/copilote", "/fonctionnalites/objections", "/fonctionnalites/transcription"] },
  {
    name: "Après l’appel",
    paths: [
      "/fonctionnalites/compte-rendu",
      "/fonctionnalites/analyse-appels",
      "/fonctionnalites/coaching",
      "/fonctionnalites/performances",
    ],
  },
];
export const toolGroups: { name: string; paths: MarketingPath[] }[] = [
  {
    name: "Préparer",
    paths: ["/outils/preparation-rendez-vous", "/outils/generateur-questions-decouverte", "/outils/generateur-script-vente"],
  },
  { name: "S’entraîner", paths: ["/outils/generateur-reponses-objections", "/outils/simulateur-vente", "/outils/evaluateur-pitch"] },
  {
    name: "Suivre et mesurer",
    paths: [
      "/outils/generateur-relance",
      "/outils/analyseur-appel",
      "/outils/calculateur-taux-closing",
      "/outils/calculateur-ca-potentiel",
    ],
  },
];
