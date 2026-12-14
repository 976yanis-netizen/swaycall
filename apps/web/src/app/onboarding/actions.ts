"use server";

import { revalidatePath } from "next/cache";
import {
  ONBOARDING_STEPS,
  onboardingActivitySchema,
  onboardingCompanySchema,
  onboardingGoalSchema,
  onboardingIdentitySchema,
  onboardingOfferSchema,
  type OnboardingStep,
} from "@swaycall/shared";
import { getActionContext } from "@/lib/server/session";
import { GENERIC_ERROR, UNAUTHENTICATED, invalid, type ActionResult } from "@/lib/server/action-result";
import { logError } from "@/lib/server/log";

const nextStep = (step: OnboardingStep): OnboardingStep =>
  ONBOARDING_STEPS[Math.min(ONBOARDING_STEPS.indexOf(step) + 1, ONBOARDING_STEPS.length - 1)]!;

/**
 * Enregistre une étape de l'onboarding et la progression.
 * `skip` = l'utilisateur passe l'étape : on avance sans écraser ce qui existe.
 */
export async function saveOnboardingStep(step: OnboardingStep, values: Record<string, unknown>, skip = false): Promise<ActionResult> {
  const ctx = await getActionContext();
  if (!ctx) return UNAUTHENTICATED;
  const { supabase, user, workspaceId } = ctx;

  try {
    if (!skip) {
      if (step === "identity") {
        const parsed = onboardingIdentitySchema.safeParse(values);
        if (!parsed.success) return invalid(parsed.error);
        const { error } = await supabase.from("profiles").update(parsed.data).eq("id", user.id);
        if (error) throw error;
        // Le nom de l'espace suit le prénom tant qu'aucune entreprise n'est renseignée.
        await supabase.from("workspaces").update({ name: parsed.data.first_name }).eq("id", workspaceId);
      } else {
        const schema = {
          company: onboardingCompanySchema,
          activity: onboardingActivitySchema,
          offer: onboardingOfferSchema,
          goal: onboardingGoalSchema,
        }[step as "company" | "activity" | "offer" | "goal"];
        if (schema) {
          const parsed = schema.safeParse(values);
          if (!parsed.success) return invalid(parsed.error);
          const { error } = await supabase.from("business_profiles").update(parsed.data).eq("workspace_id", workspaceId);
          if (error) throw error;
          if (step === "company" && "company_name" in parsed.data && parsed.data.company_name) {
            await supabase.from("workspaces").update({ name: parsed.data.company_name }).eq("id", workspaceId);
          }
        }
      }
    }

    const upcoming = nextStep(step);
    const done = step === "extension";
    const { error } = await supabase
      .from("profiles")
      .update({
        onboarding_step: done ? "done" : upcoming,
        ...(done ? { onboarding_completed_at: new Date().toISOString() } : {}),
      })
      .eq("id", user.id);
    if (error) throw error;
    if (done) revalidatePath("/", "layout");
    return { ok: true };
  } catch (e) {
    logError("onboarding", e, { step });
    return GENERIC_ERROR;
  }
}

/** Mémorise l'étape affichée (retour en arrière) pour reprendre au bon endroit. */
export async function setOnboardingStep(step: OnboardingStep): Promise<void> {
  const ctx = await getActionContext();
  if (!ctx) return;
  await ctx.supabase.from("profiles").update({ onboarding_step: step }).eq("id", ctx.user.id).is("onboarding_completed_at", null);
}
