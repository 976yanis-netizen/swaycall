import type { ExtensionMe } from "@swaycall/shared";
import { createAdminClient } from "@/lib/supabase/admin";
import { serverEnv, openaiConfigured, realTranscriptionConfigured } from "@/lib/server/env";
import { SERVER_ERROR, UNAUTHORIZED, apiJson, authenticateExtension } from "@/lib/server/extension-auth";
import { logError } from "@/lib/server/log";

export async function GET(request: Request) {
  const auth = await authenticateExtension(request);
  if (!auth) return UNAUTHORIZED();
  try {
    const admin = createAdminClient();
    const [{ data: user }, { data: profile }, { data: ws }] = await Promise.all([
      admin.auth.admin.getUserById(auth.userId),
      admin.from("profiles").select("first_name, last_name").eq("id", auth.userId).single(),
      admin.from("workspaces").select("id, name").eq("id", auth.workspaceId).single(),
    ]);
    const body: ExtensionMe = {
      user: { id: auth.userId, email: user.user?.email ?? null, firstName: profile?.first_name ?? null, lastName: profile?.last_name ?? null },
      workspace: { id: auth.workspaceId, name: ws?.name ?? "Mon espace" },
      features: {
        transcription: realTranscriptionConfigured() ? "openai" : "demo",
        suggestions: openaiConfigured() && serverEnv.suggestionsEngine === "openai" ? "openai" : "demo",
        maxSessionMinutes: serverEnv.maxSessionMinutes,
      },
    };
    return apiJson(body);
  } catch (e) {
    logError("ext-me", e);
    return SERVER_ERROR();
  }
}
