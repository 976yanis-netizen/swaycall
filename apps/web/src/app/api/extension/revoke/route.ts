import { createAdminClient } from "@/lib/supabase/admin";
import { UNAUTHORIZED, apiJson, authenticateExtension } from "@/lib/server/extension-auth";

/** Déconnexion depuis l'extension : révoque la session courante. */
export async function POST(request: Request) {
  const auth = await authenticateExtension(request);
  if (!auth) return UNAUTHORIZED();
  await createAdminClient().from("extension_sessions").update({ revoked_at: new Date().toISOString() }).eq("id", auth.sessionId);
  return apiJson({ ok: true });
}
