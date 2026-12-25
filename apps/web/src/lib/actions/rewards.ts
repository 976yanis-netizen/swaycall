"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import {
  displayNameSchema,
  isoWeekKey,
  missionSubmissionSchema,
  rewardsJoinSchema,
  rewardsLoginSchema,
  shippingSchema,
} from "@swaycall/shared/rewards";
import { createAdminClient } from "@/lib/supabase/admin";
import { clientIp, rateLimit } from "@/lib/server/rate-limit";
import { logError } from "@/lib/server/log";
import { fail, GENERIC_ERROR, type ActionResult } from "@/lib/server/action-result";
import { getCurrentUser } from "@/lib/server/session";
import { consumeLoginToken, credit, enrollMember, getRewardsMember, missionPoints, sendLoginLink, signOutRewards } from "@/lib/server/rewards/core";

const NOT_SIGNED_IN = fail("Ta session Rewards a expiré. Reconnecte-toi pour continuer.");

/** Rejoindre le programme depuis /rewards (ou un lien de parrainage). Même réponse pour une adresse nouvelle ou connue. */
export async function joinRewards(_: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = rewardsJoinSchema.safeParse({
    email: formData.get("email"),
    referral: formData.get("referral"),
    website: formData.get("website") ?? undefined,
  });
  const sent: ActionResult = {
    ok: true,
    message: "C'est parti ! Vérifie ta boîte mail : ton lien pour activer ton espace et récupérer tes premiers points t'attend.",
  };
  if (!parsed.success) {
    if (parsed.error.issues.some((i) => i.path[0] === "website")) return sent;
    return fail(parsed.error.issues[0]?.message ?? "Vérifie ton adresse.");
  }
  const ip = await clientIp();
  if (!(await rateLimit(`rewards-join-ip:${ip}`, 10, 3600)) || !(await rateLimit(`rewards-join:${parsed.data.email}`, 3, 3600))) {
    return fail("Trop de demandes. Réessaie un peu plus tard.");
  }
  const outcome = await enrollMember(parsed.data.email, { referral: parsed.data.referral, source: "rewards" });
  if (outcome === "disposable") return fail("Utilise une adresse e-mail durable : les adresses jetables ne sont pas acceptées.");
  if (outcome === "rate_limited") return fail("Trop d'inscriptions depuis ce réseau aujourd'hui. Réessaie demain.");
  if (outcome === "sent" || outcome === "suspended") return sent;
  return fail("Impossible d'envoyer ton lien pour le moment. Réessaie dans quelques minutes.");
}

/** Recevoir un nouveau lien de connexion. Ne révèle pas si l'adresse est inscrite. */
export async function requestRewardsLink(_: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const parsed = rewardsLoginSchema.safeParse({ email: formData.get("email"), website: formData.get("website") ?? undefined });
  const done: ActionResult = {
    ok: true,
    message: "Si cette adresse participe au programme, un lien de connexion vient de lui être envoyé. Il est valable 15 minutes.",
  };
  if (!parsed.success) {
    if (parsed.error.issues.some((i) => i.path[0] === "website")) return done;
    return fail(parsed.error.issues[0]?.message ?? "Vérifie ton adresse.");
  }
  const ip = await clientIp();
  if (!(await rateLimit(`rewards-login-ip:${ip}`, 20, 3600))) return fail("Trop de demandes. Réessaie un peu plus tard.");
  try {
    const { data: member } = await createAdminClient()
      .from("rewards_members")
      .select("id, email, verified_at, status")
      .eq("email", parsed.data.email)
      .maybeSingle();
    if (member?.status === "active") await sendLoginLink(member, "login");
  } catch (e) {
    logError("rewards-login", e);
  }
  return done;
}

/** Ouverture du lien reçu par e-mail : via un bouton (POST), pour que les antivirus de messagerie ne le consomment pas. */
export async function confirmRewardsLogin(formData: FormData) {
  const token = String(formData.get("t") ?? "");
  const result = await consumeLoginToken(token);
  redirect(result === "ok" ? "/rewards/espace" : "/rewards/connexion?lien=expire");
}

export async function signOutOfRewards() {
  await signOutRewards();
  redirect("/rewards");
}

export async function updateRewardsProfile(_: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const member = await getRewardsMember();
  if (!member) return NOT_SIGNED_IN;
  const rawName = String(formData.get("displayName") ?? "").trim();
  const name = rawName ? displayNameSchema.safeParse(rawName) : null;
  if (name && !name.success) return fail(name.error.issues[0]?.message ?? "Pseudonyme invalide.", { displayName: name.error.issues[0]?.message ?? "" });
  const { error } = await createAdminClient()
    .from("rewards_members")
    .update({ display_name: name?.data ?? null, hide_from_leaderboard: formData.get("hide") === "on" })
    .eq("id", member.id);
  if (error) {
    logError("rewards-profile", error);
    return GENERIC_ERROR;
  }
  revalidatePath("/rewards/espace", "layout");
  return { ok: true, message: "C'est enregistré." };
}

/** Envoi d'une mission : questionnaire validé tout de suite, preuve relue par l'équipe sinon. */
export async function submitMission(_: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const member = await getRewardsMember();
  if (!member) return NOT_SIGNED_IN;
  if (!member.verified_at) return fail("Confirme d'abord ton adresse avec le lien reçu par e-mail.");
  const parsed = missionSubmissionSchema.safeParse({
    missionId: formData.get("missionId"),
    proof: formData.get("proof") ?? undefined,
    answers: formData.getAll("answer").map(String),
  });
  if (!parsed.success) return fail("Vérifie ce que tu as saisi.");
  if (!(await rateLimit(`rewards-mission:${member.id}`, 30, 3600))) return fail("Trop d'envois. Réessaie un peu plus tard.");

  const admin = createAdminClient();
  try {
    const { data: mission } = await admin.from("rewards_missions").select("*").eq("id", parsed.data.missionId).maybeSingle();
    const now = Date.now();
    if (
      !mission ||
      mission.status !== "active" ||
      mission.validation === "auto" ||
      (mission.starts_at && new Date(mission.starts_at).getTime() > now) ||
      (mission.ends_at && new Date(mission.ends_at).getTime() <= now)
    ) {
      return fail("Cette mission n'est pas disponible.");
    }

    // Réponse ou preuve.
    let answers: { question: string; answer: string }[] | null = null;
    let proof: string | null = null;
    if (mission.validation === "form") {
      const questions = (mission.questions as { label: string; options: string[] }[]) ?? [];
      const given = parsed.data.answers ?? [];
      if (given.length !== questions.length) return fail("Réponds à toutes les questions.");
      for (const [i, q] of questions.entries()) {
        const a = given[i]!.trim();
        if (!a || (q.options.length > 0 && !q.options.includes(a)) || (q.options.length === 0 && a.length < 3)) {
          return fail("Réponds à toutes les questions.");
        }
      }
      answers = questions.map((q, i) => ({ question: q.label, answer: given[i]!.trim() }));
    } else if (mission.proof === "url") {
      proof = (parsed.data.proof ?? "").trim();
      if (!/^https:\/\/[^\s]+\.[^\s]+$/.test(proof)) return fail("Colle un lien qui commence par https://");
    } else if (mission.proof === "text") {
      proof = (parsed.data.proof ?? "").trim();
      if (proof.length < 20) return fail("Écris au moins une ou deux phrases (20 caractères minimum).");
    }

    // Période : une fois, une fois par semaine, ou à la suite pour les missions répétables.
    const { data: previous } = await admin
      .from("rewards_mission_completions")
      .select("id, period_key, status")
      .eq("member_id", member.id)
      .eq("mission_id", mission.id);
    const live = (previous ?? []).filter((c) => c.status !== "rejected");
    if (mission.max_per_member && live.length >= mission.max_per_member) return fail("Tu as déjà atteint la limite de cette mission.");
    let periodKey = "once";
    if (mission.cadence === "weekly") periodKey = isoWeekKey(new Date());
    if (mission.cadence === "repeatable") {
      if (live.some((c) => c.status === "pending")) return fail("Ton envoi précédent est encore en vérification.");
      periodKey = `n:${(previous ?? []).length + 1}`;
    }
    const existing = previous?.find((c) => c.period_key === periodKey);
    if (existing && existing.status !== "rejected") {
      return fail(mission.cadence === "weekly" ? "Mission déjà faite cette semaine. Reviens lundi !" : "Mission déjà faite.");
    }

    const approved = mission.validation === "form";
    const points = await missionPoints(mission);
    const row = {
      member_id: member.id,
      mission_id: mission.id,
      period_key: periodKey,
      status: approved ? ("approved" as const) : ("pending" as const),
      proof,
      answers,
      points: approved ? points : null,
      reviewed_at: approved ? new Date().toISOString() : null,
      review_note: null,
    };
    const { data: completion, error } = existing
      ? await admin.from("rewards_mission_completions").update(row).eq("id", existing.id).eq("status", "rejected").select("id").maybeSingle()
      : await admin.from("rewards_mission_completions").insert(row).select("id").maybeSingle();
    if (error?.code === "23505") return fail("Mission déjà envoyée.");
    if (error) throw error;
    if (!completion) return fail("Mission déjà envoyée.");
    if (approved) await credit(member.id, points, "mission", mission.title, completion.id, `mission:${completion.id}`);
    // Pas de revalidatePath ici : le formulaire affiche d'abord son message, puis rafraîchit la page.
    return {
      ok: true,
      message: approved ? `Bravo, +${points} points !` : "Merci ! L'équipe vérifie ton envoi, tes points arrivent dès validation.",
    };
  } catch (e) {
    logError("rewards-mission", e);
    return GENERIC_ERROR;
  }
}

const REDEEM_ERRORS: Record<string, string> = {
  member: "Confirme d'abord ton adresse avec le lien reçu par e-mail.",
  unavailable: "Cette récompense n'est plus disponible.",
  not_started: "Cet avantage n'est pas encore disponible.",
  ended: "Cet avantage n'est plus disponible.",
  sold_out: "Plus aucune pièce disponible.",
  limit: "Tu as déjà échangé cette récompense le nombre de fois autorisé.",
  balance: "Il te manque des points pour cette récompense.",
  shipping: "Indique ton adresse de livraison.",
};

/** Échange en boutique : tout est vérifié et débité dans une seule transaction SQL. */
export async function redeemItem(_: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const member = await getRewardsMember();
  if (!member) return NOT_SIGNED_IN;
  const itemId = String(formData.get("itemId") ?? "");
  if (!/^[0-9a-f-]{36}$/.test(itemId)) return fail("Récompense introuvable.");
  if (!(await rateLimit(`rewards-redeem:${member.id}`, 20, 3600))) return fail("Trop de demandes. Réessaie un peu plus tard.");

  let shipping = null;
  if (formData.get("shipping") === "1") {
    const parsed = shippingSchema.safeParse({
      name: formData.get("name"),
      line1: formData.get("line1"),
      line2: formData.get("line2") ?? "",
      postalCode: formData.get("postalCode"),
      city: formData.get("city"),
      country: formData.get("country") || "France",
    });
    if (!parsed.success) return fail(parsed.error.issues[0]?.message ?? "Vérifie ton adresse.");
    shipping = parsed.data;
  }
  try {
    const { data, error } = await createAdminClient().rpc("rewards_redeem", { p_member: member.id, p_item: itemId, p_shipping: shipping ?? undefined });
    if (error) throw error;
    const result = data as { error?: string; redemption?: string };
    if (result.error) return fail(REDEEM_ERRORS[result.error] ?? "Échange impossible.");
    return { ok: true, message: "C'est à toi ! Retrouve ton avantage dans ton historique." };
  } catch (e) {
    logError("rewards-redeem", e);
    return GENERIC_ERROR;
  }
}

/**
 * Association au compte SwayCall : seulement si la personne est connectée aux deux avec la même adresse,
 * vérifiée des deux côtés. Rien n'est perdu : le lien s'ajoute au membre Rewards.
 */
export async function linkSwayCallAccount(): Promise<ActionResult> {
  const member = await getRewardsMember();
  if (!member) return NOT_SIGNED_IN;
  const user = await getCurrentUser();
  if (!user?.email || !user.email_confirmed_at) return fail("Connecte-toi d'abord à ton compte SwayCall.");
  if (user.email.toLowerCase() !== member.email.toLowerCase() || !member.verified_at) {
    return fail("Ton compte SwayCall utilise une autre adresse. Écris-nous pour associer les deux.");
  }
  const { error } = await createAdminClient()
    .from("rewards_members")
    .update({ user_id: user.id, linked_at: new Date().toISOString() })
    .eq("id", member.id)
    .is("user_id", null);
  if (error) {
    logError("rewards-link-account", error);
    return GENERIC_ERROR;
  }
  revalidatePath("/rewards/espace", "layout");
  return { ok: true, message: "Ton compte SwayCall est associé. Tes avantages te suivront au lancement." };
}
