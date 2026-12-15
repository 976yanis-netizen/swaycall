/*
 * Petites pièces de décor partagées par les scènes de la page d'accueil.
 * Fil conducteur fictif, le même partout : un devis pour la refonte d'un site.
 * Les sections qui les montrent portent la mention « Aperçu illustratif, données d'exemple ».
 */

/** Portraits 3D des profils (planche SwayCall découpée en 5 images, yeux alignés). */
export const PORTRAITS = {
  freelance: "/landing/personas/freelance",
  founder: "/landing/personas/fondateur-agence",
  provider: "/landing/personas/prestataire",
  consultant: "/landing/personas/consultant",
  trainer: "/landing/personas/formatrice",
} as const;
export type PortraitKey = keyof typeof PORTRAITS;
