"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { COPILOT_TEMPLATES, businessProfileSchema, copilotProfileSchema } from "@swaycall/shared";
import { getActionContext } from "@/lib/server/session";
import { GENERIC_ERROR, UNAUTHENTICATED, fail, invalid, type ActionResult } from "@/lib/server/action-result";
import { logError } from "@/lib/server/log";

const idSchema = z.uuid();
type Ctx = NonNullable<Awaited<ReturnType<typeof getActionContext>>>;

/** Remplace les associations (offres / connaissances) d'un profil. */
async function syncLinks(ctx: Ctx, profileId: string, offerIds: string[], knowledgeIds: string[]) {
  const { supabase, workspaceId } = ctx;
  const del1 = await supabase.from("copilot_profile_offers").delete().eq("copilot_profile_id", profileId);
  if (del1.error) throw del1.error;
  if (offerIds.length) {
    const { error } = await supabase
      .from("copilot_profile_offers")
      .insert(offerIds.map((offer_id) => ({ copilot_profile_id: profileId, offer_id, workspace_id: workspaceId })));
    if (error) throw error;
  }
  const del2 = await supabase.from("copilot_profile_knowledge").delete().eq("copilot_profile_id", profileId);
  if (del2.error) throw del2.error;
  if (knowledgeIds.length) {
    const { error } = await supabase
      .from("copilot_profile_knowledge")
      .insert(knowledgeIds.map((knowledge_source_id) => ({ copilot_profile_id: profileId, knowledge_source_id, workspace_id: workspaceId })));
    if (error) throw error;
  }
}

export async function createCopilotFromTemplate(templateKey: string): Promise<ActionResult<{ id: string }>> {
  const ctx = await getActionContext();
  if (!ctx) return UNAUTHENTICATED;
  const tpl = COPILOT_TEMPLATES.find((t) => t.key === templateKey);
  if (!tpl) return fail("Modèle inconnu.");
  const { count } = await ctx.supabase.from("copilot_profiles").select("id", { count: "exact", head: true });
  const { data, error } = await ctx.supabase
    .from("copilot_profiles")
    .insert({
      workspace_id: ctx.workspaceId,
      name: tpl.name,
      description: tpl.description,
      meeting_type: tpl.meeting_type,
      main_goal: tpl.main_goal || null,
      tone: tpl.tone,
      behavior: tpl.behavior,
      instructions: [...tpl.instructions],
      // Le premier profil créé devient le profil par défaut.
      is_default: (count ?? 0) === 0,
    })
    .select("id")
    .single();
  if (error) {
    logError("copilots.create", error);
    return GENERIC_ERROR;
  }
  revalidatePath("/copilote");
  return { ok: true, data: { id: data.id } };
}

export async function updateCopilot(id: string, values: z.input<typeof copilotProfileSchema>): Promise<ActionResult> {
  const ctx = await getActionContext();
  if (!ctx) return UNAUTHENTICATED;
  if (!idSchema.safeParse(id).success) return fail("Profil introuvable.");
  const parsed = copilotProfileSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error);
  const { offer_ids, knowledge_ids, ...fields } = parsed.data;
  try {
    const { error, count } = await ctx.supabase.from("copilot_profiles").update(fields, { count: "exact" }).eq("id", id);
    if (error) throw error;
    if (!count) return fail("Profil introuvable.");
    await syncLinks(ctx, id, offer_ids, knowledge_ids);
  } catch (e) {
    logError("copilots.update", e);
    return GENERIC_ERROR;
  }
  revalidatePath("/copilote");
  return { ok: true };
}

export async function duplicateCopilot(id: string): Promise<ActionResult<{ id: string }>> {
  const ctx = await getActionContext();
  if (!ctx) return UNAUTHENTICATED;
  if (!idSchema.safeParse(id).success) return fail("Profil introuvable.");
  const { data: src } = await ctx.supabase
    .from("copilot_profiles")
    .select("*, copilot_profile_offers(offer_id), copilot_profile_knowledge(knowledge_source_id)")
    .eq("id", id)
    .single();
  if (!src) return fail("Profil introuvable.");
  try {
    const { data, error } = await ctx.supabase
      .from("copilot_profiles")
      .insert({
        workspace_id: src.workspace_id,
        name: `${src.name} (copie)`.slice(0, 120),
        description: src.description,
        meeting_type: src.meeting_type,
        main_goal: src.main_goal,
        tone: src.tone,
        behavior: src.behavior,
        instructions: src.instructions,
        methodology: src.methodology,
        is_default: false,
      })
      .select("id")
      .single();
    if (error) throw error;
    await syncLinks(
      ctx,
      data.id,
      src.copilot_profile_offers.map((o) => o.offer_id),
      src.copilot_profile_knowledge.map((k) => k.knowledge_source_id),
    );
    revalidatePath("/copilote");
    return { ok: true, data: { id: data.id }, message: "Profil dupliqué." };
  } catch (e) {
    logError("copilots.duplicate", e);
    return GENERIC_ERROR;
  }
}

export async function deleteCopilot(id: string): Promise<ActionResult> {
  const ctx = await getActionContext();
  if (!ctx) return UNAUTHENTICATED;
  if (!idSchema.safeParse(id).success) return fail("Profil introuvable.");
  const { error } = await ctx.supabase.from("copilot_profiles").delete().eq("id", id);
  if (error) {
    logError("copilots.delete", error);
    return GENERIC_ERROR;
  }
  revalidatePath("/copilote");
  return { ok: true, message: "Profil supprimé." };
}

export async function makeDefaultCopilot(id: string): Promise<ActionResult> {
  const ctx = await getActionContext();
  if (!ctx) return UNAUTHENTICATED;
  if (!idSchema.safeParse(id).success) return fail("Profil introuvable.");
  const { error } = await ctx.supabase.rpc("set_default_copilot_profile", { p_profile_id: id });
  if (error) {
    logError("copilots.default", error);
    return GENERIC_ERROR;
  }
  revalidatePath("/copilote");
  return { ok: true, message: "Profil par défaut mis à jour." };
}

export async function updateBusinessProfile(values: z.input<typeof businessProfileSchema>): Promise<ActionResult> {
  const ctx = await getActionContext();
  if (!ctx) return UNAUTHENTICATED;
  const parsed = businessProfileSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error);
  const { error } = await ctx.supabase.from("business_profiles").update(parsed.data).eq("workspace_id", ctx.workspaceId);
  if (error) {
    logError("business.update", error);
    return GENERIC_ERROR;
  }
  revalidatePath("/accueil");
  return { ok: true };
}
