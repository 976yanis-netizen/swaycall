import type { ExtensionContextPayload } from "@swaycall/shared";
import { createAdminClient } from "@/lib/supabase/admin";
import { SERVER_ERROR, UNAUTHORIZED, apiJson, authenticateExtension } from "@/lib/server/extension-auth";
import { logError } from "@/lib/server/log";

/** Profils de copilote, offres et préparations récentes de l'utilisateur. */
export async function GET(request: Request) {
  const auth = await authenticateExtension(request);
  if (!auth) return UNAUTHORIZED();
  try {
    const admin = createAdminClient();
    const ws = auth.workspaceId;
    const [copilots, offers, preparations] = await Promise.all([
      admin.from("copilot_profiles").select("id, name, description, meeting_type, is_default").eq("workspace_id", ws).order("is_default", { ascending: false }).order("name"),
      admin.from("offers").select("id, name, price_label").eq("workspace_id", ws).order("name"),
      admin
        .from("call_preparations")
        .select("id, title, prospect_name, prospect_company, objective, offer_id, copilot_profile_id, updated_at")
        .eq("workspace_id", ws)
        .is("used_at", null)
        .order("updated_at", { ascending: false })
        .limit(20),
    ]);
    const body: ExtensionContextPayload = {
      copilots: copilots.data ?? [],
      offers: offers.data ?? [],
      preparations: preparations.data ?? [],
    };
    return apiJson(body);
  } catch (e) {
    logError("ext-context", e);
    return SERVER_ERROR();
  }
}
