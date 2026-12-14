import "server-only";
import { z } from "zod";
import { createAdminClient } from "@/lib/supabase/admin";
import type { ExtensionAuth } from "@/lib/server/extension-auth";

/** Charge un appel en vérifiant qu'il appartient à l'espace de l'extension authentifiée. */
export async function loadOwnedCall(auth: ExtensionAuth, id: string) {
  if (!z.uuid().safeParse(id).success) return null;
  const { data } = await createAdminClient()
    .from("calls")
    .select("id, workspace_id, status, started_at, transcription_mode, suggestion_mode, offer_id, copilot_profile_id, preparation_id, title")
    .eq("id", id)
    .eq("workspace_id", auth.workspaceId)
    .maybeSingle();
  return data;
}
