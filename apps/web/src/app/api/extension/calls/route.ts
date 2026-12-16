import { startCallSchema, type StartCallResponse } from "@swaycall/shared";
import { createAdminClient } from "@/lib/supabase/admin";
import { realTranscriptionConfigured, serverEnv } from "@/lib/server/env";
import { BAD_REQUEST, RATE_LIMITED, SERVER_ERROR, UNAUTHORIZED, apiJson, authenticateExtension, readJson } from "@/lib/server/extension-auth";
import { rateLimit } from "@/lib/server/rate-limit";
import { logError } from "@/lib/server/log";

/** Démarre un appel (action explicite de l'utilisateur dans l'extension). */
export async function POST(request: Request) {
  const auth = await authenticateExtension(request);
  if (!auth) return UNAUTHORIZED();
  if (!(await rateLimit(`ext-start-call:${auth.userId}`, 20, 3600))) return RATE_LIMITED();

  let body: unknown;
  try {
    body = await readJson(request, 8192);
  } catch {
    return BAD_REQUEST();
  }
  const parsed = startCallSchema.safeParse(body);
  if (!parsed.success) return BAD_REQUEST("Paramètres de démarrage invalides.");
  const input = parsed.data;
  const admin = createAdminClient();
  const ws = auth.workspaceId;

  try {
    // Contexte issu de la préparation, si elle appartient bien à l'espace.
    let prep: { id: string; title: string | null; prospect_name: string | null; prospect_company: string | null; meeting_type: string | null; offer_id: string | null; copilot_profile_id: string | null } | null = null;
    if (input.preparationId) {
      const { data } = await admin
        .from("call_preparations")
        .select("id, title, prospect_name, prospect_company, meeting_type, offer_id, copilot_profile_id")
        .eq("id", input.preparationId)
        .eq("workspace_id", ws)
        .maybeSingle();
      prep = data;
    }

    const ownsOffer = async (id: string | null | undefined) =>
      id ? Boolean((await admin.from("offers").select("id").eq("id", id).eq("workspace_id", ws).maybeSingle()).data) : false;
    const ownsCopilot = async (id: string | null | undefined) =>
      id ? Boolean((await admin.from("copilot_profiles").select("id").eq("id", id).eq("workspace_id", ws).maybeSingle()).data) : false;

    let offerId = input.offerId ?? prep?.offer_id ?? null;
    if (!(await ownsOffer(offerId))) offerId = null;
    let copilotId = input.copilotProfileId ?? prep?.copilot_profile_id ?? null;
    if (!(await ownsCopilot(copilotId))) copilotId = null;
    let meetingType = prep?.meeting_type ?? null;
    if (!copilotId) {
      const { data: def } = await admin.from("copilot_profiles").select("id, meeting_type").eq("workspace_id", ws).eq("is_default", true).maybeSingle();
      copilotId = def?.id ?? null;
      meetingType = meetingType ?? def?.meeting_type ?? null;
    } else if (!meetingType) {
      const { data: cp } = await admin.from("copilot_profiles").select("meeting_type").eq("id", copilotId).single();
      meetingType = cp?.meeting_type ?? null;
    }

    const prospectName = input.prospectName ?? prep?.prospect_name ?? null;
    const title =
      input.title?.trim() ||
      prep?.title ||
      (prospectName ? `Rendez-vous avec ${prospectName}` : `Rendez-vous du ${new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", timeZone: "Europe/Paris" }).format(new Date())}`);

    const transcription = input.mode === "demo" || !realTranscriptionConfigured() ? "demo" : "openai";
    const suggestions = transcription === "openai" && serverEnv.suggestionsEngine === "openai" ? "openai" : "demo";

    const { data: call, error } = await admin
      .from("calls")
      .insert({
        workspace_id: ws,
        created_by: auth.userId,
        preparation_id: prep?.id ?? null,
        offer_id: offerId,
        copilot_profile_id: copilotId,
        title: title.slice(0, 200),
        prospect_name: prospectName,
        prospect_company: prep?.prospect_company ?? null,
        meeting_type: meetingType,
        platform: "google_meet",
        status: "live",
        transcription_mode: transcription,
        suggestion_mode: suggestions,
        consent_acknowledged_at: new Date().toISOString(),
        consent_notice_version: input.consentNoticeVersion,
      })
      .select("id")
      .single();
    if (error) throw error;
    if (prep) await admin.from("call_preparations").update({ used_at: new Date().toISOString() }).eq("id", prep.id);

    const response: StartCallResponse = { callId: call.id, transcription, suggestions };
    return apiJson(response, 201);
  } catch (e) {
    logError("ext-start-call", e);
    return SERVER_ERROR();
  }
}
