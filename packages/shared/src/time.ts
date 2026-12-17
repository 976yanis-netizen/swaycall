/*
 * Conversions entre une heure « murale » (saisie dans un champ datetime-local) et un instant UTC,
 * dans un fuseau IANA donné. Indépendant du fuseau de la machine (serveur ou navigateur).
 */

/** Décalage (ms) du fuseau à l'instant donné : heure locale − UTC. */
function offsetAt(utcMs: number, timeZone: string): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(new Date(utcMs));
  const get = (t: string) => Number(parts.find((p) => p.type === t)?.value);
  const asUtc = Date.UTC(get("year"), get("month") - 1, get("day"), get("hour"), get("minute"), get("second"));
  return asUtc - Math.floor(utcMs / 1000) * 1000;
}

const LOCAL_RE = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/;

/** « 2026-12-17T14:30 » à Paris → instant ISO UTC. `null` si la saisie est invalide. */
export function zonedLocalToIso(local: string, timeZone: string): string | null {
  const m = LOCAL_RE.exec(local);
  if (!m) return null;
  const [y, mo, d, h, mi] = m.slice(1).map(Number) as [number, number, number, number, number];
  const wall = Date.UTC(y, mo - 1, d, h, mi);
  if (Number.isNaN(wall)) return null;
  // Deux passes pour tenir compte d'un changement d'heure entre l'estimation et le résultat.
  let utc = wall - offsetAt(wall, timeZone);
  utc = wall - offsetAt(utc, timeZone);
  const check = new Date(wall);
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== mo - 1 || check.getUTCDate() !== d) return null;
  return new Date(utc).toISOString();
}

/** Instant ISO → « 2026-12-17T14:30 » dans le fuseau donné (valeur d'un champ datetime-local). */
export function isoToZonedLocal(iso: string, timeZone: string): string {
  const ms = new Date(iso).getTime();
  const local = new Date(ms + offsetAt(ms, timeZone));
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${local.getUTCFullYear()}-${pad(local.getUTCMonth() + 1)}-${pad(local.getUTCDate())}T${pad(local.getUTCHours())}:${pad(local.getUTCMinutes())}`;
}

/** Plateforme de visioconférence reconnue à partir d'un lien. */
export function detectMeetingPlatform(url: string | null | undefined): "google_meet" | "zoom" | "teams" | "other" | null {
  if (!url) return null;
  let host: string;
  try {
    host = new URL(url).hostname.toLowerCase();
  } catch {
    return null;
  }
  if (host === "meet.google.com") return "google_meet";
  if (host === "zoom.us" || host.endsWith(".zoom.us")) return "zoom";
  if (host === "teams.microsoft.com" || host === "teams.live.com") return "teams";
  return "other";
}
