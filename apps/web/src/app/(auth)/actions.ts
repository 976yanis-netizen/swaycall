"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { waitlistSchema } from "@swaycall/shared";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createEmailLinkClient } from "@/lib/supabase/email-link";
import { safeNext } from "@/lib/supabase/proxy";
import { enrollMember } from "@/lib/server/rewards/core";
import { publicEnv } from "@/lib/env";
import { clientIp, rateLimit } from "@/lib/server/rate-limit";
import { logError } from "@/lib/server/log";
import { fail, type ActionResult } from "@/lib/server/action-result";

const emailSchema = z.email("Cette adresse email ne semble pas valide.").trim().toLowerCase().max(254);
const passwordSchema = z
  .string()
  .min(8, "Ton mot de passe doit contenir au moins 8 caractères.")
  .max(128, "128 caractères maximum.");

export async function signInWithPassword(_: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = z
    .object({ email: emailSchema, password: z.string().min(1, "Indique ton mot de passe.").max(128) })
    .safeParse({ email: formData.get("email"), password: formData.get("password") });
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Vérifie tes identifiants.");

  const ip = await clientIp();
  if (!(await rateLimit(`login:${ip}`, 20, 600))) {
    return fail("Trop de tentatives. Patiente quelques minutes avant de réessayer.");
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword(parsed.data);
  if (error) {
    if (error.code === "email_not_confirmed") {
      return fail("Ton adresse n'est pas encore confirmée. Utilise le lien reçu par email.");
    }
    return fail("Email ou mot de passe incorrect.");
  }
  redirect(safeNext(formData.get("next")?.toString()) ?? "/accueil");
}

/**
 * Demande d'accès à la bêta : si l'adresse figure dans la liste d'invitations,
 * on envoie un lien d'activation (qui prouve la possession de l'adresse).
 * La réponse est identique dans tous les cas pour ne pas révéler qui est invité.
 */
export async function requestInvitation(_: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = emailSchema.safeParse(formData.get("email"));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Adresse invalide.");
  const email = parsed.data;

  const ip = await clientIp();
  if (!(await rateLimit(`invite-ip:${ip}`, 8, 3600)) || !(await rateLimit(`invite-email:${email}`, 3, 3600))) {
    return fail("Trop de demandes. Réessaie un peu plus tard.");
  }

  const generic: ActionResult = {
    ok: true,
    message:
      "Si ton adresse fait partie de la bêta privée, tu vas recevoir un email avec ton lien d'activation. Pense à vérifier tes spams.",
  };

  try {
    const admin = createAdminClient();
    const { data: invitation } = await admin
      .from("beta_invitations")
      .select("id")
      .eq("email", email)
      .is("revoked_at", null)
      .maybeSingle();
    if (!invitation) return generic;

    const { error } = await admin.auth.admin.inviteUserByEmail(email, {
      redirectTo: `${publicEnv.appUrl}/bienvenue/mot-de-passe`,
    });
    if (error) {
      // Compte déjà existant : on envoie plutôt un lien de réinitialisation.
      if (error.code === "email_exists" || /already been registered/i.test(error.message)) {
        await createEmailLinkClient().auth.resetPasswordForEmail(email, {
          redirectTo: `${publicEnv.appUrl}/reinitialiser-mot-de-passe`,
        });
      } else {
        logError("invite", error);
      }
    }
  } catch (e) {
    logError("invite", e);
  }
  return generic;
}

/**
 * Inscription à la liste d'attente. Même réponse qu'une adresse soit nouvelle ou déjà inscrite,
 * pour ne pas révéler qui est sur la liste.
 */
export async function joinWaitlist(_: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = waitlistSchema.safeParse({
    email: formData.get("email"),
    firstName: formData.get("firstName") ?? undefined,
    activity: formData.get("activity") ?? undefined,
    website: formData.get("website") ?? undefined,
  });
  const done: ActionResult = {
    ok: true,
    message: "C'est noté ! Tu fais partie de la liste d'attente. On t'écrit dès qu'une place se libère pour toi.",
  };
  if (!parsed.success) {
    // Champ piège rempli : un robot. On fait comme si tout s'était bien passé.
    if (parsed.error.issues.some((i) => i.path[0] === "website")) return done;
    return fail(parsed.error.issues[0]?.message ?? "Vérifie les informations saisies.");
  }
  const { email } = parsed.data;

  const ip = await clientIp();
  if (!(await rateLimit(`waitlist-ip:${ip}`, 10, 3600)) || !(await rateLimit(`waitlist-email:${email}`, 3, 3600))) {
    return fail("Trop de demandes. Réessaie un peu plus tard.");
  }

  // Inscription commune avec Rewards : même adresse, un seul membre, lien d'activation envoyé.
  const outcome = await enrollMember(email, { source: "waitlist" });
  if (outcome === "disposable") return fail("Utilise une adresse e-mail durable : les adresses jetables ne sont pas acceptées.");
  if (outcome === "rate_limited") return fail("Trop d'inscriptions depuis ce réseau aujourd'hui. Réessaie demain.");
  if (outcome === "error") return fail("Impossible d'enregistrer ton inscription pour le moment. Réessaie dans un instant.");
  if (outcome === "sent") {
    return {
      ok: true,
      message:
        "C'est noté, tu fais partie de la liste d'attente ! Vérifie ta boîte mail : ton lien pour activer ton espace Rewards et récupérer tes premiers points t'attend.",
    };
  }
  return done;
}

export async function requestPasswordReset(_: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = emailSchema.safeParse(formData.get("email"));
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Adresse invalide.");
  const ip = await clientIp();
  if (!(await rateLimit(`reset:${ip}`, 6, 3600))) return fail("Trop de demandes. Réessaie un peu plus tard.");

  const { error } = await createEmailLinkClient().auth.resetPasswordForEmail(parsed.data, {
    redirectTo: `${publicEnv.appUrl}/reinitialiser-mot-de-passe`,
  });
  if (error && error.status !== 429) logError("reset", error);
  return {
    ok: true,
    message: "Si un compte existe avec cette adresse, tu vas recevoir un lien pour choisir un nouveau mot de passe.",
  };
}

/** Définit le mot de passe (après invitation ou réinitialisation). Nécessite une session. */
export async function setPassword(_: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = z
    .object({ password: passwordSchema, confirm: z.string() })
    .refine((v) => v.password === v.confirm, { message: "Les deux mots de passe ne correspondent pas.", path: ["confirm"] })
    .safeParse({ password: formData.get("password"), confirm: formData.get("confirm") });
  if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Mot de passe invalide.");

  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) return fail("Ton lien a expiré. Demande-en un nouveau.");

  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    if (error.code === "same_password") return fail("Choisis un mot de passe différent de l'ancien.");
    if (error.code === "weak_password") return fail("Ce mot de passe est trop faible. Essaie-en un plus long.");
    logError("set-password", error);
    return fail("Impossible d'enregistrer ton mot de passe. Réessaie.");
  }
  redirect(safeNext(formData.get("next")?.toString()) ?? "/accueil");
}
