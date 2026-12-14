import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@swaycall/shared/database";
import { publicEnv } from "@/lib/env";
import { serverEnv } from "@/lib/server/env";

/**
 * Client administrateur (clé secrète) : contourne la RLS.
 * À n'utiliser que côté serveur, avec un filtrage explicite par utilisateur / espace de travail.
 */
export function createAdminClient() {
  if (!serverEnv.supabaseSecretKey) {
    throw new Error("SUPABASE_SECRET_KEY manquante");
  }
  return createClient<Database>(publicEnv.supabaseUrl, serverEnv.supabaseSecretKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
