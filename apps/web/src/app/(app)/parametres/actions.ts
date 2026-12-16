"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { optionalText, requiredText } from "@swaycall/shared";
import { getActionContext } from "@/lib/server/session";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { GENERIC_ERROR, UNAUTHENTICATED, fail, invalid, type ActionResult } from "@/lib/server/action-result";
import { logError } from "@/lib/server/log";
import { publicEnv } from "@/lib/env";
import { createEmailLinkClient } from "@/lib/supabase/email-link";

const profileSchema = z.object({
  first_name: requiredText(80, "Indique ton prénom."),
  last_name: optionalText(80),
  workspace_name: requiredText(120, "Donne un nom à ton espace."),
});

export async function updateProfile(values: z.input<typeof profileSchema>): Promise<ActionResult> {
  const ctx = await getActionContext();
  if (!ctx) return UNAUTHENTICATED;
  const parsed = profileSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error);
  const { workspace_name, ...profile } = parsed.data;
  const [a, b] = await Promise.all([
    ctx.supabase.from("profiles").update(profile).eq("id", ctx.user.id),
    ctx.supabase.from("workspaces").update({ name: workspace_name }).eq("id", ctx.workspaceId),
  ]);
  if (a.error || b.error) {
    logError("settings.profile", a.error ?? b.error);
    return GENERIC_ERROR;
  }
  revalidatePath("/", "layout");
  return { ok: true, message: "Profil mis à jour." };
}

const preferencesSchema = z
  .object({
    notify_call_completed: z.boolean(),
    notify_transcript_ready: z.boolean(),
    notify_knowledge_processed: z.boolean(),
    notify_product_updates: z.boolean(),
    transcript_retention_days: z.union([z.literal(30), z.literal(90), z.literal(365), z.null()]),
    hide_getting_started: z.boolean(),
  })
  .partial();

export async function updatePreferences(values: z.input<typeof preferencesSchema>): Promise<ActionResult> {
  const ctx = await getActionContext();
  if (!ctx) return UNAUTHENTICATED;
  const parsed = preferencesSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error);
  const { error } = await ctx.supabase.from("user_preferences").update(parsed.data).eq("user_id", ctx.user.id);
  if (error) {
    logError("settings.preferences", error);
    return GENERIC_ERROR;
  }
  revalidatePath("/", "layout");
  return { ok: true, message: "Préférences enregistrées." };
}

export async function setDefaultCopilot(profileId: string | null): Promise<ActionResult> {
  const ctx = await getActionContext();
  if (!ctx) return UNAUTHENTICATED;
  if (profileId === null) {
    const { error } = await ctx.supabase.from("copilot_profiles").update({ is_default: false }).eq("workspace_id", ctx.workspaceId).eq("is_default", true);
    if (error) return GENERIC_ERROR;
  } else {
    if (!z.uuid().safeParse(profileId).success) return fail("Profil invalide.");
    const { error } = await ctx.supabase.rpc("set_default_copilot_profile", { p_profile_id: profileId });
    if (error) {
      logError("settings.default-copilot", error);
      return GENERIC_ERROR;
    }
  }
  revalidatePath("/", "layout");
  return { ok: true, message: "Profil par défaut mis à jour." };
}

export async function changePassword(values: { password: string; confirm: string }): Promise<ActionResult> {
  const ctx = await getActionContext();
  if (!ctx) return UNAUTHENTICATED;
  const parsed = z
    .object({ password: z.string().min(8, "8 caractères minimum.").max(128), confirm: z.string() })
    .refine((v) => v.password === v.confirm, { message: "Les deux mots de passe ne correspondent pas.", path: ["confirm"] })
    .safeParse(values);
  if (!parsed.success) return invalid(parsed.error);
  const { error } = await ctx.supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    if (error.code === "same_password") return fail("Choisis un mot de passe différent de l'actuel.");
    if (error.code === "weak_password") return fail("Ce mot de passe est trop faible.");
    if (error.code === "reauthentication_needed") return fail("Reconnecte-toi avant de changer ton mot de passe.");
    logError("settings.password", error);
    return GENERIC_ERROR;
  }
  return { ok: true, message: "Mot de passe mis à jour." };
}

export async function sendPasswordResetEmail(): Promise<ActionResult> {
  const ctx = await getActionContext();
  if (!ctx || !ctx.user.email) return UNAUTHENTICATED;
  const { error } = await createEmailLinkClient().auth.resetPasswordForEmail(ctx.user.email, {
    redirectTo: `${publicEnv.appUrl}/reinitialiser-mot-de-passe`,
  });
  if (error) return fail(error.status === 429 ? "Un email a déjà été envoyé récemment. Patiente un peu." : "Envoi impossible pour le moment.");
  return { ok: true, message: "Un lien de réinitialisation t'a été envoyé par email." };
}

export async function revokeExtensionSession(sessionId: string): Promise<ActionResult> {
  const ctx = await getActionContext();
  if (!ctx) return UNAUTHENTICATED;
  if (!z.uuid().safeParse(sessionId).success) return fail("Session invalide.");
  const { error } = await ctx.supabase
    .from("extension_sessions")
    .update({ revoked_at: new Date().toISOString() })
    .eq("id", sessionId)
    .eq("user_id", ctx.user.id);
  if (error) {
    logError("settings.revoke-extension", error);
    return GENERIC_ERROR;
  }
  revalidatePath("/", "layout");
  return { ok: true, message: "Accès de l'extension révoqué." };
}

export async function signOutEverywhere(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "global" });
  redirect("/connexion");
}

/** Suppression définitive : fichiers privés, puis compte (cascade sur toutes les données). */
export async function deleteAccount(confirmation: string): Promise<ActionResult> {
  const ctx = await getActionContext();
  if (!ctx) return UNAUTHENTICATED;
  if (confirmation.trim().toUpperCase() !== "SUPPRIMER") return fail("Tape SUPPRIMER pour confirmer.");
  try {
    const admin = createAdminClient();
    const { data: sources } = await admin
      .from("knowledge_sources")
      .select("storage_path")
      .eq("workspace_id", ctx.workspaceId)
      .not("storage_path", "is", null);
    const paths = (sources ?? []).map((s) => s.storage_path!).filter(Boolean);
    for (let i = 0; i < paths.length; i += 100) {
      await admin.storage.from("knowledge").remove(paths.slice(i, i + 100));
    }
    const { error } = await admin.auth.admin.deleteUser(ctx.user.id);
    if (error) throw error;
  } catch (e) {
    logError("settings.delete-account", e);
    return GENERIC_ERROR;
  }
  const supabase = await createClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/connexion");
}

/**
 * Outil de développement : renvoie au début de l'onboarding pour le revoir.
 * Rien n'est effacé (les réponses déjà données sont pré-remplies) ; seul le marqueur
 * « onboarding terminé » est retiré. Refusé hors environnement local.
 */
export async function replayOnboarding(): Promise<ActionResult> {
  if (process.env.NODE_ENV === "production") return fail("Action indisponible.");
  const ctx = await getActionContext();
  if (!ctx) return UNAUTHENTICATED;
  const { error } = await ctx.supabase
    .from("profiles")
    .update({ onboarding_completed_at: null, onboarding_step: "identity" })
    .eq("id", ctx.user.id);
  if (error) {
    logError("settings.replay-onboarding", error);
    return GENERIC_ERROR;
  }
  revalidatePath("/", "layout");
  redirect("/onboarding");
}
