"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { getActionContext } from "@/lib/server/session";
import { GENERIC_ERROR, UNAUTHENTICATED, fail, type ActionResult } from "@/lib/server/action-result";

export async function markNotificationRead(id: string): Promise<ActionResult> {
  const ctx = await getActionContext();
  if (!ctx) return UNAUTHENTICATED;
  if (!z.uuid().safeParse(id).success) return fail("Notification introuvable.");
  const { error } = await ctx.supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("id", id).is("read_at", null);
  if (error) return GENERIC_ERROR;
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function markAllNotificationsRead(): Promise<ActionResult> {
  const ctx = await getActionContext();
  if (!ctx) return UNAUTHENTICATED;
  const { error } = await ctx.supabase.from("notifications").update({ read_at: new Date().toISOString() }).eq("user_id", ctx.user.id).is("read_at", null);
  if (error) return GENERIC_ERROR;
  revalidatePath("/", "layout");
  return { ok: true, message: "Toutes les notifications sont marquées comme lues." };
}

export async function deleteNotification(id: string): Promise<ActionResult> {
  const ctx = await getActionContext();
  if (!ctx) return UNAUTHENTICATED;
  if (!z.uuid().safeParse(id).success) return fail("Notification introuvable.");
  const { error } = await ctx.supabase.from("notifications").delete().eq("id", id);
  if (error) return GENERIC_ERROR;
  revalidatePath("/", "layout");
  return { ok: true };
}
