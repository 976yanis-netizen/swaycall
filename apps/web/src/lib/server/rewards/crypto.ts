import "server-only";
import { REFERRAL_ALPHABET } from "@swaycall/shared/rewards";
import { serverEnv } from "@/lib/server/env";

// Web Crypto : disponible à l'identique sur Node et Cloudflare Workers.

const toHex = (buf: ArrayBuffer) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");

/** Jeton aléatoire de 32 octets, encodé pour une URL. Seule son empreinte est stockée. */
export function randomToken(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

export async function sha256(value: string): Promise<string> {
  return toHex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)));
}

/** Empreinte salée d'un signal anti-fraude (IP, appareil) : jamais la valeur en clair. */
export async function hashSignal(kind: string, value: string | null | undefined): Promise<string | null> {
  if (!value || value === "unknown") return null;
  return sha256(`${serverEnv.rewardsHashSalt}|${kind}|${value}`);
}

export function referralCode(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  return [...bytes].map((b) => REFERRAL_ALPHABET[b % REFERRAL_ALPHABET.length]).join("");
}
