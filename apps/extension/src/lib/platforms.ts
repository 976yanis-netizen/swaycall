/**
 * Adaptateurs de plateformes de visioconférence.
 * V0 : seul Google Meet est pris en charge. Teams et Zoom pourront être ajoutés
 * en implémentant cette interface (détection d'URL, titre de réunion), sans toucher
 * à la capture audio ni au reste de l'extension.
 */
export interface PlatformAdapter {
  id: "google_meet" | "teams" | "zoom";
  label: string;
  supported: boolean;
  matches(url: string): boolean;
  /** true si l'URL correspond à une réunion en cours (et pas à la page d'accueil). */
  isInMeeting(url: string): boolean;
  /**
   * true si les commandes d'appel de la plateforme sont affichées (l'utilisateur est dans l'appel).
   * Sert à détecter la fin du rendez-vous ; absent = pas de détection automatique.
   */
  hasCallControls?(doc: Document): boolean;
}

/** Bouton « Quitter l'appel » de Meet : attribut interne stable, puis libellés FR / EN en secours. */
const MEET_LEAVE_SELECTORS = [
  '[jsname="CQylAd"]',
  'button[aria-label*="Quitter l\'appel" i]',
  'button[aria-label*="Leave call" i]',
  '[data-tooltip*="Quitter l\'appel" i]',
  '[data-tooltip*="Leave call" i]',
].join(",");

export const PLATFORMS: PlatformAdapter[] = [
  {
    id: "google_meet",
    label: "Google Meet",
    supported: true,
    matches: (url) => url.startsWith("https://meet.google.com/"),
    isInMeeting: (url) => /^https:\/\/meet\.google\.com\/[a-z]{3,4}-[a-z]{3,4}-[a-z]{3,4}/i.test(url),
    hasCallControls: (doc) => doc.querySelector(MEET_LEAVE_SELECTORS) != null,
  },
  { id: "teams", label: "Microsoft Teams", supported: false, matches: (u) => u.startsWith("https://teams.microsoft.com/"), isInMeeting: () => false },
  { id: "zoom", label: "Zoom", supported: false, matches: (u) => /^https:\/\/[^/]*zoom\.us\//.test(u), isInMeeting: () => false },
];

export function platformFor(url: string | undefined | null): PlatformAdapter | null {
  if (!url) return null;
  return PLATFORMS.find((p) => p.matches(url)) ?? null;
}
