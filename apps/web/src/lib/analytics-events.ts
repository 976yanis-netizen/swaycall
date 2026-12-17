/*
 * Mesure d'audience des pages publiques : noms des événements et déduction de l'événement d'un clic.
 * Module pur (testé à part) ; l'envoi vers PostHog est dans components/analytics.
 */

/** Événements suivis. Les noms restent stables : le tableau de bord PostHog s'appuie dessus. */
export const EVENTS = {
  pageVue: "$pageview",
  listeAttente: "clic_liste_attente",
  connexion: "clic_connexion",
  activerInvitation: "clic_activer_invitation",
  ouvrirEspace: "clic_ouvrir_espace",
  ancre: "clic_ancre",
  langue: "clic_langue",
  logo: "clic_logo",
  pageLegale: "clic_page_legale",
  lienExterne: "clic_lien_externe",
  lien: "clic_lien",
  /** Conversion : inscription réussie à la liste d'attente. */
  inscription: "inscription_liste_attente",
} as const;

export type TrackedClick = { event: string; props: Record<string, string> };

const HOMES = new Set(["/", "/en"]);

/**
 * Déduit l'événement d'un clic sur un lien, à partir de sa cible et de la page courante.
 * `explicit` (attribut data-track) l'emporte toujours.
 */
export function clickEventFor(href: string, currentPath: string, explicit?: string | null): TrackedClick | null {
  if (explicit) return { event: explicit, props: {} };
  if (!href) return null;
  let url: URL;
  try {
    url = new URL(href, "https://app.swaycall.fr" + currentPath);
  } catch {
    return null;
  }
  if (url.origin !== "https://app.swaycall.fr") return { event: EVENTS.lienExterne, props: { cible: url.hostname } };

  const path = url.pathname;
  const samePage = path === currentPath;
  if (url.hash && (samePage || HOMES.has(path))) return { event: EVENTS.ancre, props: { cible: url.hash.slice(1) } };

  switch (path) {
    case "/liste-attente":
      return { event: EVENTS.listeAttente, props: {} };
    case "/connexion":
      return { event: EVENTS.connexion, props: {} };
    case "/inscription":
      return { event: EVENTS.activerInvitation, props: {} };
    case "/accueil":
      return { event: EVENTS.ouvrirEspace, props: {} };
    case "/mentions-legales":
    case "/confidentialite":
      return { event: EVENTS.pageLegale, props: { cible: path.slice(1) } };
  }
  if (HOMES.has(path)) {
    // Accueil vers l'autre langue = changement de langue ; vers la même page = logo / retour.
    if (HOMES.has(currentPath) && !samePage) return { event: EVENTS.langue, props: { cible: path === "/en" ? "en" : "fr" } };
    return { event: EVENTS.logo, props: {} };
  }
  return { event: EVENTS.lien, props: { cible: path } };
}
