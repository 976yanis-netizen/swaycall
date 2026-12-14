"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { offerSchema, type OfferInput } from "@swaycall/shared";
import { getActionContext } from "@/lib/server/session";
import { GENERIC_ERROR, UNAUTHENTICATED, fail, invalid, type ActionResult } from "@/lib/server/action-result";
import { logError } from "@/lib/server/log";

const idSchema = z.uuid();

export async function createOffer(values: z.input<typeof offerSchema>): Promise<ActionResult<{ id: string }>> {
  const ctx = await getActionContext();
  if (!ctx) return UNAUTHENTICATED;
  const parsed = offerSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error);
  const { data, error } = await ctx.supabase
    .from("offers")
    .insert({ ...parsed.data, workspace_id: ctx.workspaceId })
    .select("id")
    .single();
  if (error) {
    logError("offers.create", error);
    return GENERIC_ERROR;
  }
  revalidatePath("/offres");
  return { ok: true, data: { id: data.id }, message: "Offre créée." };
}

export async function updateOffer(id: string, values: z.input<typeof offerSchema>): Promise<ActionResult> {
  const ctx = await getActionContext();
  if (!ctx) return UNAUTHENTICATED;
  if (!idSchema.safeParse(id).success) return fail("Offre introuvable.");
  const parsed = offerSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error);
  const { error, count } = await ctx.supabase.from("offers").update(parsed.data satisfies OfferInput, { count: "exact" }).eq("id", id);
  if (error) {
    logError("offers.update", error);
    return GENERIC_ERROR;
  }
  if (!count) return fail("Offre introuvable.");
  revalidatePath("/offres");
  return { ok: true };
}

export async function duplicateOffer(id: string): Promise<ActionResult<{ id: string }>> {
  const ctx = await getActionContext();
  if (!ctx) return UNAUTHENTICATED;
  if (!idSchema.safeParse(id).success) return fail("Offre introuvable.");
  const { data: source } = await ctx.supabase.from("offers").select("*").eq("id", id).single();
  if (!source) return fail("Offre introuvable.");
  const { id: _id, created_at: _c, updated_at: _u, ...rest } = source;
  void _id; void _c; void _u;
  const { data, error } = await ctx.supabase
    .from("offers")
    .insert({ ...rest, name: `${source.name} (copie)`.slice(0, 160) })
    .select("id")
    .single();
  if (error) {
    logError("offers.duplicate", error);
    return GENERIC_ERROR;
  }
  revalidatePath("/offres");
  return { ok: true, data: { id: data.id }, message: "Offre dupliquée." };
}

export async function deleteOffer(id: string): Promise<ActionResult> {
  const ctx = await getActionContext();
  if (!ctx) return UNAUTHENTICATED;
  if (!idSchema.safeParse(id).success) return fail("Offre introuvable.");
  const { error } = await ctx.supabase.from("offers").delete().eq("id", id);
  if (error) {
    logError("offers.delete", error);
    return GENERIC_ERROR;
  }
  revalidatePath("/offres");
  return { ok: true, message: "Offre supprimée." };
}
