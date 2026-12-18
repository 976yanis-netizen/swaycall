"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  adjustmentSchema,
  eventAdminSchema,
  itemAdminSchema,
  missionAdminSchema,
  parseQuestions,
  parseTiers,
  settingsAdminSchema,
} from "@swaycall/shared/rewards";
import { zonedLocalToIso } from "@swaycall/shared";
import type { Database, Json } from "@swaycall/shared/database";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentUser } from "@/lib/server/session";
import { isAppAdmin } from "@/lib/server/admin";
import { logError } from "@/lib/server/log";
import { fail, GENERIC_ERROR, invalid, type ActionResult } from "@/lib/server/action-result";
import { credit, settleReferrals } from "@/lib/server/rewards/core";

/*
 * Administration du programme Rewards. Chaque action revérifie que la personne est connectée à
 * SwayCall et inscrite dans app_admins, puis trace ce qu'elle fait dans rewards_admin_log.
 */

const FORBIDDEN = fail("Accès réservé à l'administration.");

async function adminId(): Promise<string | null> {
  const user = await getCurrentUser();
  if (!user || !(await isAppAdmin(user.id))) return null;
  return user.id;
}

async function audit(admin: string, action: string, target: string | null, details?: Record<string, unknown>) {
  await createAdminClient()
    .from("rewards_admin_log")
    .insert({ admin_id: admin, action, target, details: (details ?? null) as Json });
}

const toIso = (local: string | null) => (local ? zonedLocalToIso(local, "Europe/Paris") : null);
const fields = (formData: FormData) => Object.fromEntries([...formData.keys()].map((k) => [k, formData.get(k)]));
const done = (path: string, message = "C'est enregistré.") => {
  revalidatePath("/rewards", "layout");
  revalidatePath(path);
  return { ok: true as const, message };
};

// ----- Missions -----
export async function saveMission(_: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const admin = await adminId();
  if (!admin) return FORBIDDEN;
  const parsed = missionAdminSchema.safeParse(fields(formData));
  if (!parsed.success) return invalid(parsed.error);
  const m = parsed.data;
  const questions = m.validation === "form" ? parseQuestions(m.questions) : [];
  if (m.validation === "form" && questions.length === 0) return fail("Ajoute au moins une question au questionnaire.");
  const row = {
    slug: m.slug,
    title: m.title,
    description: m.description,
    icon: m.icon,
    points: m.points,
    cadence: m.cadence,
    validation: m.validation,
    auto_rule: m.autoRule,
    proof: m.validation === "manual" ? m.proof : "none",
    questions: questions as unknown as NonNullable<Json>,
    action_url: m.actionUrl,
    action_label: m.actionLabel || null,
    max_per_member: m.maxPerMember || null,
    event_id: m.eventId,
    starts_at: toIso(m.startsAt),
    ends_at: toIso(m.endsAt),
    status: m.status,
    sort: m.sort,
    updated_at: new Date().toISOString(),
  };
  if (m.validation === "manual" && m.proof === "none") return fail("Une mission vérifiée par l'équipe demande une preuve (lien ou texte).");
  const id = String(formData.get("id") ?? "");
  const db = createAdminClient();
  const { data, error } = id ? await db.from("rewards_missions").update(row).eq("id", id).select("id").single() : await db.from("rewards_missions").insert(row).select("id").single();
  if (error) {
    if (error.code === "23505") return fail("Cet identifiant, ou cette règle automatique, est déjà utilisé.");
    logError("rewards-admin-mission", error);
    return GENERIC_ERROR;
  }
  await audit(admin, id ? "mission.update" : "mission.create", data.id, { title: m.title, status: m.status, points: m.points });
  if (!id) redirect(`/rewards/admin/missions/${data.id}`);
  return done("/rewards/admin/missions");
}

// ----- Validations -----
export async function reviewCompletion(_: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const admin = await adminId();
  if (!admin) return FORBIDDEN;
  const id = String(formData.get("id") ?? "");
  const decision = formData.get("decision");
  const note = String(formData.get("note") ?? "").trim().slice(0, 400) || null;
  if (!/^[0-9a-f-]{36}$/.test(id) || (decision !== "approve" && decision !== "reject")) return fail("Demande invalide.");
  const db = createAdminClient();
  const { data: row } = await db.from("rewards_mission_completions").select("*, rewards_missions(title, points, event_id)").eq("id", id).maybeSingle();
  if (!row || row.status !== "pending") return fail("Cette participation a déjà été traitée.");
  const mission = row.rewards_missions as { title: string; points: number; event_id: string | null } | null;
  const points = Number(formData.get("points")) || mission?.points || 0;
  // Mise à jour conditionnelle : deux validations simultanées ne créditent pas deux fois.
  const { data: updated } = await db
    .from("rewards_mission_completions")
    .update({
      status: decision === "approve" ? "approved" : "rejected",
      review_note: note,
      reviewed_by: admin,
      reviewed_at: new Date().toISOString(),
      points: decision === "approve" ? points : null,
    })
    .eq("id", id)
    .eq("status", "pending")
    .select("id")
    .maybeSingle();
  if (!updated) return fail("Cette participation a déjà été traitée.");
  try {
    if (decision === "approve") await credit(row.member_id, points, "mission", mission?.title ?? "Mission", id, `mission:${id}`, admin);
  } catch (e) {
    logError("rewards-admin-review", e);
    return GENERIC_ERROR;
  }
  await audit(admin, decision === "approve" ? "completion.approve" : "completion.reject", id, { points, note });
  return done("/rewards/admin/validations", decision === "approve" ? `Validée, +${points} points.` : "Refusée.");
}

// ----- Récompenses -----
const IMAGE_TYPES: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };

export async function saveItem(_: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const admin = await adminId();
  if (!admin) return FORBIDDEN;
  const parsed = itemAdminSchema.safeParse(fields(formData));
  if (!parsed.success) return invalid(parsed.error);
  const it = parsed.data;
  const db = createAdminClient();
  const id = String(formData.get("id") ?? "");
  const row: Database["public"]["Tables"]["rewards_items"]["Update"] = {
    slug: it.slug,
    title: it.title,
    description: it.description,
    category: it.category,
    cost: it.cost,
    stock: it.stock,
    per_member_limit: it.perMemberLimit,
    fulfillment: it.fulfillment,
    digital_content: it.digitalContent || null,
    starts_at: toIso(it.startsAt),
    ends_at: toIso(it.endsAt),
    status: it.status,
    sort: it.sort,
    updated_at: new Date().toISOString(),
  };
  if (it.fulfillment === "digital" && !it.digitalContent) return fail("Indique le lien ou le code remis après l'échange.");

  const image = formData.get("image");
  if (image instanceof File && image.size > 0) {
    const ext = IMAGE_TYPES[image.type];
    if (!ext) return fail("Visuel au format PNG, JPEG ou WebP.");
    if (image.size > 2 * 1024 * 1024) return fail("Visuel de 2 Mo maximum.");
    const path = `items/${it.slug}-${Date.now()}.${ext}`;
    const { error } = await db.storage.from("rewards").upload(path, await image.arrayBuffer(), { contentType: image.type, upsert: false });
    if (error) {
      logError("rewards-admin-image", error);
      return fail("Impossible d'importer le visuel.");
    }
    row.image_path = path;
  }
  if (formData.get("removeImage") === "on") row.image_path = null;

  const { data, error } = id
    ? await db.from("rewards_items").update(row).eq("id", id).select("id").single()
    : await db
        .from("rewards_items")
        .insert(row as Database["public"]["Tables"]["rewards_items"]["Insert"])
        .select("id")
        .single();
  if (error) {
    if (error.code === "23505") return fail("Cet identifiant est déjà utilisé.");
    logError("rewards-admin-item", error);
    return GENERIC_ERROR;
  }
  await audit(admin, id ? "item.update" : "item.create", data.id, { title: it.title, status: it.status, cost: it.cost, stock: it.stock });
  if (!id) redirect(`/rewards/admin/recompenses/${data.id}`);
  return done("/rewards/admin/recompenses");
}

export async function updateRedemption(_: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const admin = await adminId();
  if (!admin) return FORBIDDEN;
  const id = String(formData.get("id") ?? "");
  const action = formData.get("action");
  if (!/^[0-9a-f-]{36}$/.test(id)) return fail("Demande invalide.");
  const db = createAdminClient();
  if (action === "fulfil") {
    const { data } = await db
      .from("rewards_redemptions")
      .update({ status: "fulfilled", fulfilled_at: new Date().toISOString(), note: String(formData.get("note") ?? "").slice(0, 400) || null })
      .eq("id", id)
      .eq("status", "reserved")
      .select("id")
      .maybeSingle();
    if (!data) return fail("Échange déjà traité.");
  } else if (action === "cancel") {
    const { data, error } = await db.rpc("rewards_cancel_redemption", { p_redemption: id, p_admin: admin });
    if (error) {
      logError("rewards-admin-cancel", error);
      return GENERIC_ERROR;
    }
    if (!data) return fail("Échange déjà annulé.");
  } else return fail("Demande invalide.");
  await audit(admin, `redemption.${action}`, id);
  return done("/rewards/admin/echanges", action === "cancel" ? "Échange annulé, points remboursés." : "Marqué comme remis.");
}

// ----- Membres -----
export async function adjustPoints(_: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const admin = await adminId();
  if (!admin) return FORBIDDEN;
  const parsed = adjustmentSchema.safeParse(fields(formData));
  if (!parsed.success) return invalid(parsed.error);
  const { memberId, amount, label } = parsed.data;
  try {
    await credit(memberId, amount, "adjustment", label, null, `adjust:${crypto.randomUUID()}`, admin);
  } catch (e) {
    logError("rewards-admin-adjust", e);
    return GENERIC_ERROR;
  }
  await audit(admin, "member.adjust", memberId, { amount, label });
  return done(`/rewards/admin/membres/${memberId}`, "Points ajustés.");
}

export async function setMemberStatus(_: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const admin = await adminId();
  if (!admin) return FORBIDDEN;
  const id = String(formData.get("memberId") ?? "");
  const status = formData.get("status");
  if (!/^[0-9a-f-]{36}$/.test(id) || (status !== "active" && status !== "suspended")) return fail("Demande invalide.");
  const db = createAdminClient();
  await db.from("rewards_members").update({ status }).eq("id", id);
  // Suspendre ferme aussi toutes les sessions ouvertes.
  if (status === "suspended") await db.from("rewards_sessions").update({ revoked_at: new Date().toISOString() }).eq("member_id", id).is("revoked_at", null);
  await audit(admin, `member.${status}`, id);
  return done(`/rewards/admin/membres/${id}`, status === "suspended" ? "Membre suspendu, sessions fermées." : "Membre réactivé.");
}

export async function resetMemberName(_: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const admin = await adminId();
  if (!admin) return FORBIDDEN;
  const id = String(formData.get("memberId") ?? "");
  if (!/^[0-9a-f-]{36}$/.test(id)) return fail("Demande invalide.");
  await createAdminClient().from("rewards_members").update({ display_name: null }).eq("id", id);
  await audit(admin, "member.reset_name", id);
  return done(`/rewards/admin/membres/${id}`, "Pseudonyme effacé.");
}

// ----- Parrainages -----
export async function reviewReferral(_: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const admin = await adminId();
  if (!admin) return FORBIDDEN;
  const id = String(formData.get("id") ?? "");
  const decision = formData.get("decision");
  if (!/^[0-9a-f-]{36}$/.test(id) || (decision !== "accept" && decision !== "reject")) return fail("Demande invalide.");
  const db = createAdminClient();
  const { data: referral } = await db.from("rewards_referrals").select("*").eq("id", id).eq("status", "pending").maybeSingle();
  if (!referral) return fail("Parrainage déjà traité.");
  if (decision === "reject") {
    await db.from("rewards_referrals").update({ status: "rejected" }).eq("id", id).eq("status", "pending");
  } else {
    // Accepté malgré les signaux : on lève les signaux, crédit au parrain à la fin de la période d'attente.
    await db.from("rewards_referrals").update({ flags: [] }).eq("id", id);
    const { data: settings } = await db.from("rewards_settings").select("referee_bonus").eq("id", true).single();
    if (settings && settings.referee_bonus > 0) {
      await credit(referral.referee_id, settings.referee_bonus, "referee_bonus", "Bonus de bienvenue (invitation)", id, `referee:${referral.referee_id}`, admin);
    }
    await settleReferrals(referral.referrer_id);
  }
  await audit(admin, `referral.${decision}`, id, { flags: referral.flags });
  return done("/rewards/admin/parrainages", decision === "reject" ? "Parrainage refusé." : "Parrainage accepté.");
}

// ----- Événements -----
export async function saveEvent(_: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const admin = await adminId();
  if (!admin) return FORBIDDEN;
  const parsed = eventAdminSchema.safeParse(fields(formData));
  if (!parsed.success) return invalid(parsed.error);
  const e = parsed.data;
  const starts = toIso(e.startsAt);
  const ends = toIso(e.endsAt);
  if (!starts || !ends || new Date(ends) <= new Date(starts)) return fail("La fin doit être après le début.");
  const row = { title: e.title, description: e.description, starts_at: starts, ends_at: ends, multiplier: e.multiplier, status: e.status };
  const id = String(formData.get("id") ?? "");
  const db = createAdminClient();
  const { data, error } = id ? await db.from("rewards_events").update(row).eq("id", id).select("id").single() : await db.from("rewards_events").insert(row).select("id").single();
  if (error) {
    logError("rewards-admin-event", error);
    return GENERIC_ERROR;
  }
  await audit(admin, id ? "event.update" : "event.create", data.id, { title: e.title, multiplier: e.multiplier });
  return done("/rewards/admin/evenements");
}

// ----- Réglages -----
export async function saveSettings(_: ActionResult | null, formData: FormData): Promise<ActionResult> {
  const admin = await adminId();
  if (!admin) return FORBIDDEN;
  const parsed = settingsAdminSchema.safeParse(fields(formData));
  if (!parsed.success) return invalid(parsed.error);
  const tiers = parseTiers(parsed.data.tiers);
  if (!tiers.success) return fail(tiers.error.issues[0]?.message ?? "Paliers invalides.", { tiers: "Format : Nom:seuil, Nom:seuil (le premier à 0)." });
  const s = parsed.data;
  const { error } = await createAdminClient()
    .from("rewards_settings")
    .update({
      referee_bonus: s.refereeBonus,
      referral_hold_hours: s.referralHoldHours,
      referral_weekly_cap: s.referralWeeklyCap,
      signups_per_ip_daily: s.signupsPerIpDaily,
      tiers: tiers.data as unknown as NonNullable<Json>,
      updated_at: new Date().toISOString(),
    })
    .eq("id", true);
  if (error) {
    logError("rewards-admin-settings", error);
    return GENERIC_ERROR;
  }
  await audit(admin, "settings.update", null, s);
  return done("/rewards/admin/reglages");
}
