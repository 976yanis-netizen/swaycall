/*
 * Langues du site public (accueil). L'espace connecté reste en français.
 * Traductions écrites en ligne, côte à côte : `t("Texte français", "English text")`.
 * Le français reste la langue de référence ; l'anglais vit sous /en.
 */

/** Version anglaise : false masque /en (redirection vers l’accueil) et les sélecteurs de langue. */
export const ENGLISH_ENABLED = false;

export type Locale = "fr" | "en";

export type T = <V>(fr: V, en: V) => V;

export const tr =
  (locale: Locale): T =>
  (fr, en) =>
    locale === "en" ? en : fr;

/** Pages publiques et leur adresse dans chaque langue. */
export const ROUTES = {
  home: { fr: "/", en: "/en" },
} as const;

export type PublicPage = keyof typeof ROUTES;

/** Lien vers une section de l'accueil dans la langue donnée (« /#faq », « /en#faq »). */
export const homeSection = (locale: Locale, id: string) => `${ROUTES.home[locale]}#${id}`;

/** Balises hreflang communes aux deux versions d'une page. */
export const alternates = (page: PublicPage, locale: Locale) => ({
  canonical: ROUTES[page][locale],
  ...(ENGLISH_ENABLED ? { languages: { fr: ROUTES[page].fr, en: ROUTES[page].en } } : {}),
});
