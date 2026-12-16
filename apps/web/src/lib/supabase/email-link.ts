import "server-only";
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@swaycall/shared/database";
import { publicEnv } from "@/lib/env";

/**
 * Client sans session pour envoyer les emails de réinitialisation.
 * Flux « implicit » : le lien marche depuis n'importe quel appareil (pas de code PKCE
 * lié au navigateur qui a fait la demande), avec ou sans modèles d'email personnalisés.
 */
export function createEmailLinkClient() {
  return createClient<Database>(publicEnv.supabaseUrl, publicEnv.supabasePublishableKey, {
    auth: { flowType: "implicit", autoRefreshToken: false, persistSession: false, detectSessionInUrl: false },
  });
}
