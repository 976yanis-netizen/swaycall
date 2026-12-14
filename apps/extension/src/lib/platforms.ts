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
}

export const PLATFORMS: PlatformAdapter[] = [
  {
    id: "google_meet",
    label: "Google Meet",
    supported: true,
    matches: (url) => url.startsWith("https://meet.google.com/"),
    isInMeeting: (url) => /^https:\/\/meet\.google\.com\/[a-z]{3,4}-[a-z]{3,4}-[a-z]{3,4}/i.test(url),
  },
  { id: "teams", label: "Microsoft Teams", supported: false, matches: (u) => u.startsWith("https://teams.microsoft.com/"), isInMeeting: () => false },
  { id: "zoom", label: "Zoom", supported: false, matches: (u) => /^https:\/\/[^/]*zoom\.us\//.test(u), isInMeeting: () => false },
];

export function platformFor(url: string | undefined | null): PlatformAdapter | null {
  if (!url) return null;
  return PLATFORMS.find((p) => p.matches(url)) ?? null;
}
