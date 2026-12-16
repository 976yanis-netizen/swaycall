import "server-only";
import { headers } from "next/headers";
import { createAdminClient } from "@/lib/supabase/admin";
import { logError } from "@/lib/server/log";

/** Adresse IP du client (derrière le proxy de l'hébergeur). */
export async function clientIp() {
  const h = await headers();
  // cf-connecting-ip : adresse réelle du visiteur derrière Cloudflare.
  return h.get("cf-connecting-ip") || h.get("x-forwarded-for")?.split(",")[0]?.trim() || h.get("x-real-ip") || "unknown";
}

/** Limite de débit stockée en base. En cas d'erreur, on refuse (fail closed). */
export async function rateLimit(key: string, max: number, windowSeconds: number): Promise<boolean> {
  try {
    const admin = createAdminClient();
    const { data, error } = await admin.rpc("check_rate_limit", {
      p_key: key,
      p_max: max,
      p_window_seconds: windowSeconds,
    });
    if (error) throw error;
    return data === true;
  } catch (e) {
    logError("rate-limit", e, { key: key.split(":")[0] ?? "" });
    return false;
  }
}
