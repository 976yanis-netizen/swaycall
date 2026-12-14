"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { callUpdateSchema } from "@swaycall/shared";
import { getActionContext } from "@/lib/server/session";
import { GENERIC_ERROR, UNAUTHENTICATED, fail, invalid, type ActionResult } from "@/lib/server/action-result";
import { logError } from "@/lib/server/log";

const idSchema = z.uuid();

export async function updateCall(id: string, values: z.input<typeof callUpdateSchema>): Promise<ActionResult> {
  const ctx = await getActionContext();
  if (!ctx) return UNAUTHENTICATED;
  if (!idSchema.safeParse(id).success) return fail("Appel introuvable.");
  const parsed = callUpdateSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error);
  const { error } = await ctx.supabase.from("calls").update(parsed.data).eq("id", id);
  if (error) {
    logError("calls.update", error);
    return GENERIC_ERROR;
  }
  revalidatePath("/appels");
  revalidatePath(`/appels/${id}`);
  return { ok: true, message: "Appel mis à jour." };
}

export async function deleteCall(id: string): Promise<ActionResult> {
  const ctx = await getActionContext();
  if (!ctx) return UNAUTHENTICATED;
  if (!idSchema.safeParse(id).success) return fail("Appel introuvable.");
  const { error } = await ctx.supabase.from("calls").delete().eq("id", id);
  if (error) {
    logError("calls.delete", error);
    return GENERIC_ERROR;
  }
  revalidatePath("/appels");
  return { ok: true, message: "Appel supprimé, avec sa transcription." };
}

export async function setSuggestionFeedback(id: string, feedback: "useful" | "not_useful" | null): Promise<ActionResult> {
  const ctx = await getActionContext();
  if (!ctx) return UNAUTHENTICATED;
  if (!idSchema.safeParse(id).success) return fail("Suggestion introuvable.");
  const { error } = await ctx.supabase.from("suggestions").update({ feedback }).eq("id", id);
  if (error) return GENERIC_ERROR;
  return { ok: true };
}
