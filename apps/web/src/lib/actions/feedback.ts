"use server";

import { z } from "zod";
import { getActionContext } from "@/lib/server/session";
import { rateLimit } from "@/lib/server/rate-limit";
import { GENERIC_ERROR, UNAUTHENTICATED, fail, invalid, type ActionResult } from "@/lib/server/action-result";
import { logError } from "@/lib/server/log";

const schema = z.object({
  kind: z.enum(["idea", "bug", "question", "other"]),
  message: z.string().trim().min(3, "Ton message est un peu court.").max(5000),
  page: z.string().max(200).optional(),
});

export async function sendFeedback(values: z.input<typeof schema>): Promise<ActionResult> {
  const ctx = await getActionContext();
  if (!ctx) return UNAUTHENTICATED;
  const parsed = schema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error);
  if (!(await rateLimit(`feedback:${ctx.user.id}`, 10, 3600))) return fail("Tu as envoyé beaucoup de messages. Réessaie un peu plus tard.");
  const { error } = await ctx.supabase.from("feedback").insert({ ...parsed.data, user_id: ctx.user.id });
  if (error) {
    logError("feedback", error);
    return GENERIC_ERROR;
  }
  return { ok: true, message: "Merci ! Ton message a bien été transmis à l'équipe SwayCall." };
}
