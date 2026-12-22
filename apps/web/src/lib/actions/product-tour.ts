"use server";

import { getActionContext } from "@/lib/server/session";
import { GENERIC_ERROR, UNAUTHENTICATED, type ActionResult } from "@/lib/server/action-result";
import { logError } from "@/lib/server/log";

/**
 * Retient que la visite guidée a été présentée (dès son ouverture, pas à la fin : une actualisation ne la rouvre pas).
 * Pas de revalidation : la page affichée derrière la fenêtre ne doit pas se recharger pendant la visite.
 */
export async function markProductTourSeen(): Promise<ActionResult> {
  const ctx = await getActionContext();
  if (!ctx) return UNAUTHENTICATED;
  const { error } = await ctx.supabase
    .from("user_preferences")
    .update({ product_tour_seen_at: new Date().toISOString() })
    .eq("user_id", ctx.user.id)
    .is("product_tour_seen_at", null);
  if (error) {
    logError("product-tour.seen", error);
    return GENERIC_ERROR;
  }
  return { ok: true };
}
