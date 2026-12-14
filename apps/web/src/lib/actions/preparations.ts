"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { callPreparationSchema } from "@swaycall/shared";
import { getActionContext } from "@/lib/server/session";
import { GENERIC_ERROR, UNAUTHENTICATED, fail, invalid, type ActionResult } from "@/lib/server/action-result";
import { logError } from "@/lib/server/log";

const idSchema = z.uuid();

export async function createPreparation(values: z.input<typeof callPreparationSchema>): Promise<ActionResult<{ id: string }>> {
  const ctx = await getActionContext();
  if (!ctx) return UNAUTHENTICATED;
  const parsed = callPreparationSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error);
  const { data, error } = await ctx.supabase
    .from("call_preparations")
    .insert({ ...parsed.data, workspace_id: ctx.workspaceId })
    .select("id")
    .single();
  if (error) {
    logError("preparations.create", error);
    return GENERIC_ERROR;
  }
  revalidatePath("/preparation");
  return { ok: true, data: { id: data.id } };
}

export async function updatePreparation(id: string, values: z.input<typeof callPreparationSchema>): Promise<ActionResult> {
  const ctx = await getActionContext();
  if (!ctx) return UNAUTHENTICATED;
  if (!idSchema.safeParse(id).success) return fail("Préparation introuvable.");
  const parsed = callPreparationSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error);
  const { error } = await ctx.supabase.from("call_preparations").update(parsed.data).eq("id", id);
  if (error) {
    logError("preparations.update", error);
    return GENERIC_ERROR;
  }
  revalidatePath("/preparation");
  return { ok: true };
}

export async function deletePreparation(id: string): Promise<ActionResult> {
  const ctx = await getActionContext();
  if (!ctx) return UNAUTHENTICATED;
  if (!idSchema.safeParse(id).success) return fail("Préparation introuvable.");
  const { error } = await ctx.supabase.from("call_preparations").delete().eq("id", id);
  if (error) {
    logError("preparations.delete", error);
    return GENERIC_ERROR;
  }
  revalidatePath("/preparation");
  return { ok: true, message: "Préparation supprimée." };
}
