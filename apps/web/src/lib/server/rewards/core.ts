import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import {
  canonicalEmail,
  isDisposableEmail,
  REWARDS_DEVICE_COOKIE,
  REWARDS_REFERRAL_COOKIE,
  REWARDS_SESSION_COOKIE,
  referralCodeSchema,
  type RewardsTier,
} from "@swaycall/shared/rewards";
import type { Database } from "@swaycall/shared/database";
import { createAdminClient } from "@/lib/supabase/admin";
import { publicEnv } from "@/lib/env";
import { clientIp, rateLimit } from "@/lib/server/rate-limit";
import { logError } from "@/lib/server/log";
import { hashSignal, randomToken, referralCode, sha256 } from "./crypto";
import { sendLoginEmail, type LoginEmailKind } from "./email";

type Tables = Database["public"]["Tables"];
export type RewardsMember = Tables["rewards_members"]["Row"];
export type RewardsMission = Tables["rewards_missions"]["Row"];
export type RewardsItem = Tables["rewards_items"]["Row"];
export type RewardsSettings = Omit<Tables["rewards_settings"]["Row"], "tiers"> & { tiers: RewardsTier[] };

const LOGIN_TTL_MS = 15 * 60 * 1000;
// Premier lien (adresse pas encore confirmée) : beaucoup ouvrent leur boîte plus tard dans la journée.
const ACTIVATION_TTL_MS = 24 * 3600 * 1000;
const SESSION_TTL_MS = 30 * 24 * 3600 * 1000;
const secure = () => publicEnv.appUrl.startsWith("https://");

export const getRewardsSettings = cache(async (): Promise<RewardsSettings> => {
  const { data, error } = await createAdminClient().from("rewards_settings").select("*").eq("id", true).single();
  if (error) throw error;
  return { ...data, tiers: (data.tiers as unknown as RewardsTier[]) ?? [{ name: "Membre", min: 0 }] };
});

/** Membre Rewards de la session courante (cookie propre, indépendant de la session SwayCall). */
export const getRewardsMember = cache(async (): Promise<RewardsMember | null> => {
  const token = (await cookies()).get(REWARDS_SESSION_COOKIE)?.value;
  if (!token || token.length > 100) return null;
  try {
    const admin = createAdminClient();
    const { data } = await admin
      .from("rewards_sessions")
      .select("member_id, expires_at, revoked_at, rewards_members(*)")
      .eq("token_hash", await sha256(token))
      .maybeSingle();
    const member = data?.rewards_members as RewardsMember | null | undefined;
    if (!data || data.revoked_at || new Date(data.expires_at) <= new Date() || !member || member.status !== "active") return null;
    return member;
  } catch (e) {
    logError("rewards-session", e);
    return null;
  }
});

/** Identifiant d'appareil (cookie aléatoire de premier niveau), créé au besoin. Sert uniquement à l'anti-fraude. */
async function deviceId(): Promise<string> {
  const jar = await cookies();
  const existing = jar.get(REWARDS_DEVICE_COOKIE)?.value;
  if (existing && /^[\w-]{20,60}$/.test(existing)) return existing;
  const id = randomToken().slice(0, 32);
  jar.set(REWARDS_DEVICE_COOKIE, id, { httpOnly: true, secure: secure(), sameSite: "lax", path: "/", maxAge: 365 * 24 * 3600 });
  return id;
}

export type EnrollOutcome = "sent" | "email_failed" | "rate_limited" | "disposable" | "suspended" | "error";

/**
 * Inscription commune à la liste d'attente et à Rewards : une adresse = une entrée de liste d'attente
 * et un membre, jamais deux. Envoie le lien de connexion (qui active l'espace à la première ouverture).
 */
export async function enrollMember(email: string, opts: { referral?: string | null; source: "waitlist" | "rewards" }): Promise<EnrollOutcome> {
  const admin = createAdminClient();
  const ip = await clientIp();
  if (isDisposableEmail(email)) return "disposable";
  try {
    let { data: member } = await admin.from("rewards_members").select("*").eq("email", email).maybeSingle();
    if (!member) {
      const canonical = canonicalEmail(email);
      const { data: twin } = await admin.from("rewards_members").select("*").eq("email_canonical", canonical).maybeSingle();
      if (twin) {
        // Variante d'une adresse déjà inscrite (points, suffixe +) : on renvoie le lien vers l'adresse d'origine.
        member = twin;
      } else {
        const settings = await getRewardsSettings();
        const ipHash = await hashSignal("ip", ip);
        if (!(await rateLimit(`rewards-signup-ip:${ipHash ?? ip}`, settings.signups_per_ip_daily, 86400))) return "rate_limited";
        const deviceHash = await hashSignal("device", await deviceId());
        const jar = await cookies();
        const code = referralCodeSchema.safeParse(opts.referral ?? jar.get(REWARDS_REFERRAL_COOKIE)?.value ?? "");
        let referredBy: string | null = null;
        if (code.success) {
          const { data: referrer } = await admin
            .from("rewards_members")
            .select("id, email_canonical, status")
            .eq("referral_code", code.data)
            .maybeSingle();
          if (referrer && referrer.status === "active" && referrer.email_canonical !== canonical) referredBy = referrer.id;
        }
        for (let attempt = 0; attempt < 5 && !member; attempt++) {
          const { data, error } = await admin
            .from("rewards_members")
            .insert({
              email,
              email_canonical: canonical,
              referral_code: referralCode(),
              referred_by: referredBy,
              signup_ip_hash: ipHash,
              signup_device_hash: deviceHash,
            })
            .select("*")
            .single();
          if (data) member = data;
          else if (error && error.code !== "23505") throw error;
          else if (error) {
            // Conflit : soit le code (on réessaie), soit l'adresse inscrite en parallèle (on la relit).
            const { data: again } = await admin.from("rewards_members").select("*").eq("email", email).maybeSingle();
            if (again) member = again;
          }
        }
        if (!member) throw new Error("création du membre impossible");
      }
    }
    // Liste d'attente synchronisée : même adresse, reliée au membre.
    await admin.from("waitlist_entries").upsert({ email: member.email }, { onConflict: "email", ignoreDuplicates: true });
    await admin.from("waitlist_entries").update({ rewards_member_id: member.id }).eq("email", member.email).is("rewards_member_id", null);
    if (member.status !== "active") return "suspended";
    return (await sendLoginLink(member, member.verified_at ? "login" : opts.source)) ? "sent" : "email_failed";
  } catch (e) {
    logError("rewards-enroll", e);
    return "error";
  }
}

/** Crée un lien à usage unique (15 min, 24 h pour confirmer une inscription) et l'envoie. Limité par adresse. */
export async function sendLoginLink(member: Pick<RewardsMember, "id" | "email">, kind: LoginEmailKind): Promise<boolean> {
  if (!(await rateLimit(`rewards-link:${member.id}`, 5, 3600))) return false;
  const token = randomToken();
  const { error } = await createAdminClient()
    .from("rewards_login_tokens")
    .insert({ token_hash: await sha256(token), member_id: member.id, expires_at: new Date(Date.now() + (kind === "login" ? LOGIN_TTL_MS : ACTIVATION_TTL_MS)).toISOString() });
  if (error) {
    logError("rewards-link", error);
    return false;
  }
  const url = new URL("/rewards/connexion/verifier", publicEnv.appUrl);
  url.searchParams.set("t", token);
  return sendLoginEmail(member.email, url.toString(), kind);
}

/**
 * Consomme un lien de connexion et ouvre la session. La première ouverture prouve la possession
 * de l'adresse : elle active le compte, crédite les points d'inscription et enregistre le parrainage.
 */
export async function consumeLoginToken(token: string): Promise<"ok" | "invalid"> {
  if (!/^[\w-]{30,60}$/.test(token)) return "invalid";
  const admin = createAdminClient();
  const now = new Date().toISOString();
  // Mise à jour conditionnelle : deux clics simultanés ne peuvent pas consommer le même lien.
  const { data: used } = await admin
    .from("rewards_login_tokens")
    .update({ used_at: now })
    .eq("token_hash", await sha256(token))
    .is("used_at", null)
    .gt("expires_at", now)
    .select("member_id")
    .maybeSingle();
  if (!used) return "invalid";
  const { data: member } = await admin.from("rewards_members").select("*").eq("id", used.member_id).single();
  if (!member || member.status !== "active") return "invalid";

  const session = randomToken();
  await admin.from("rewards_sessions").insert({
    token_hash: await sha256(session),
    member_id: member.id,
    expires_at: new Date(Date.now() + SESSION_TTL_MS).toISOString(),
  });
  const jar = await cookies();
  jar.set(REWARDS_SESSION_COOKIE, session, { httpOnly: true, secure: secure(), sameSite: "lax", path: "/", maxAge: SESSION_TTL_MS / 1000 });
  jar.delete(REWARDS_REFERRAL_COOKIE);
  await admin.from("rewards_members").update({ last_seen_at: now }).eq("id", member.id);

  if (!member.verified_at) await activateMember(member);
  return "ok";
}

async function activateMember(member: RewardsMember) {
  const admin = createAdminClient();
  const { data: activated } = await admin
    .from("rewards_members")
    .update({ verified_at: new Date().toISOString() })
    .eq("id", member.id)
    .is("verified_at", null)
    .select("id")
    .maybeSingle();
  if (!activated) return;

  const { data: signup } = await admin.from("rewards_missions").select("*").eq("auto_rule", "signup").eq("status", "active").maybeSingle();
  if (signup) await completeAutoMission(member.id, signup, "once", "Inscription confirmée");

  if (member.referred_by) await registerReferral(member);
}

/** Enregistre une participation automatique et crédite ses points, une seule fois. */
async function completeAutoMission(memberId: string, mission: RewardsMission, periodKey: string, label: string) {
  const admin = createAdminClient();
  const points = await missionPoints(mission);
  const { data: completion } = await admin
    .from("rewards_mission_completions")
    .upsert(
      { member_id: memberId, mission_id: mission.id, period_key: periodKey, status: "approved", points, reviewed_at: new Date().toISOString() },
      { onConflict: "member_id,mission_id,period_key", ignoreDuplicates: true },
    )
    .select("id")
    .maybeSingle();
  if (!completion) return false;
  await credit(memberId, points, mission.auto_rule === "signup" ? "signup" : mission.auto_rule === "referral" ? "referral" : "mission", label, completion.id, `mission:${completion.id}`);
  return true;
}

/** Points d'une mission, avec le multiplicateur de son événement s'il est en cours. */
export async function missionPoints(mission: Pick<RewardsMission, "points" | "event_id">): Promise<number> {
  if (!mission.event_id) return mission.points;
  const { data: event } = await createAdminClient()
    .from("rewards_events")
    .select("multiplier, starts_at, ends_at, status")
    .eq("id", mission.event_id)
    .maybeSingle();
  const now = Date.now();
  if (!event || event.status !== "active" || new Date(event.starts_at).getTime() > now || new Date(event.ends_at).getTime() <= now) return mission.points;
  return Math.round(mission.points * Number(event.multiplier));
}

/** Ajoute une ligne au grand livre. La clé unique empêche toute double attribution. */
export async function credit(
  memberId: string,
  amount: number,
  kind: Tables["rewards_ledger"]["Insert"]["kind"],
  label: string,
  refId: string | null,
  key: string,
  adminId: string | null = null,
) {
  if (amount === 0) return;
  const { error } = await createAdminClient()
    .from("rewards_ledger")
    .upsert(
      { member_id: memberId, amount, kind, label: label.slice(0, 160), ref_id: refId, idem_key: key, created_by: adminId },
      { onConflict: "idem_key", ignoreDuplicates: true },
    );
  if (error) throw error;
}

/** Parrainage confirmé par le filleul : signaux de fraude, bonus de bienvenue, crédit du parrain différé. */
async function registerReferral(referee: RewardsMember) {
  const admin = createAdminClient();
  const settings = await getRewardsSettings();
  const { data: referrer } = await admin.from("rewards_members").select("*").eq("id", referee.referred_by!).maybeSingle();
  if (!referrer) return;
  const flags: string[] = [];
  if (referrer.signup_ip_hash && referrer.signup_ip_hash === referee.signup_ip_hash) flags.push("meme_reseau");
  if (referrer.signup_device_hash && referrer.signup_device_hash === referee.signup_device_hash) flags.push("meme_appareil");
  if (referrer.status !== "active" || !referrer.verified_at) flags.push("parrain_inactif");
  const { data: referral } = await admin
    .from("rewards_referrals")
    .upsert(
      {
        referrer_id: referrer.id,
        referee_id: referee.id,
        flags,
        available_at: new Date(Date.now() + settings.referral_hold_hours * 3600 * 1000).toISOString(),
      },
      { onConflict: "referee_id", ignoreDuplicates: true },
    )
    .select("id")
    .maybeSingle();
  if (referral && flags.length === 0 && settings.referee_bonus > 0) {
    await credit(referee.id, settings.referee_bonus, "referee_bonus", "Bonus de bienvenue (invitation)", referral.id, `referee:${referee.id}`);
  }
  if (referral && settings.referral_hold_hours === 0) await settleReferrals(referrer.id);
}

/**
 * Crédite les parrainages arrivés au bout de leur période d'attente, sans signal de fraude,
 * dans la limite hebdomadaire. Appelé à l'ouverture de l'espace du parrain et de l'administration.
 */
export async function settleReferrals(referrerId?: string) {
  const admin = createAdminClient();
  try {
    const { data: mission } = await admin.from("rewards_missions").select("*").eq("auto_rule", "referral").eq("status", "active").maybeSingle();
    if (!mission) return;
    let query = admin
      .from("rewards_referrals")
      .select("id, referrer_id, referee_id, rewards_members!rewards_referrals_referee_id_fkey(status, verified_at)")
      .eq("status", "pending")
      .filter("flags", "eq", "{}")
      .lte("available_at", new Date().toISOString())
      .order("created_at")
      .limit(200);
    if (referrerId) query = query.eq("referrer_id", referrerId);
    const { data: due } = await query;
    if (!due?.length) return;
    const settings = await getRewardsSettings();
    const weekAgo = new Date(Date.now() - 7 * 24 * 3600 * 1000).toISOString();
    for (const r of due) {
      const referee = r.rewards_members as { status: string; verified_at: string | null } | null;
      if (!referee || referee.status !== "active" || !referee.verified_at) continue;
      const [{ count: recent }, { count: total }, { data: referrer }] = await Promise.all([
        admin.from("rewards_referrals").select("id", { count: "exact", head: true }).eq("referrer_id", r.referrer_id).eq("status", "credited").gte("credited_at", weekAgo),
        admin.from("rewards_mission_completions").select("id", { count: "exact", head: true }).eq("member_id", r.referrer_id).eq("mission_id", mission.id).eq("status", "approved"),
        admin.from("rewards_members").select("status").eq("id", r.referrer_id).single(),
      ]);
      if (referrer?.status !== "active") continue;
      if ((recent ?? 0) >= settings.referral_weekly_cap) continue;
      if (mission.max_per_member && (total ?? 0) >= mission.max_per_member) continue;
      const { data: claimed } = await admin
        .from("rewards_referrals")
        .update({ status: "credited", credited_at: new Date().toISOString() })
        .eq("id", r.id)
        .eq("status", "pending")
        .select("id")
        .maybeSingle();
      if (claimed) await completeAutoMission(r.referrer_id, mission, `ref:${r.id}`, "Parrainage confirmé");
    }
  } catch (e) {
    logError("rewards-referrals", e);
  }
}

export async function memberTotals(memberId: string) {
  const { data, error } = await createAdminClient().rpc("rewards_member_totals", { p_member: memberId });
  if (error) throw error;
  const row = data?.[0];
  return { balance: row?.balance ?? 0, earned: row?.earned ?? 0, earnedMonth: row?.earned_month ?? 0 };
}

export async function signOutRewards() {
  const jar = await cookies();
  const token = jar.get(REWARDS_SESSION_COOKIE)?.value;
  if (token) {
    await createAdminClient()
      .from("rewards_sessions")
      .update({ revoked_at: new Date().toISOString() })
      .eq("token_hash", await sha256(token));
  }
  jar.delete(REWARDS_SESSION_COOKIE);
}

/** Adresse publique du lien de parrainage. */
export const referralUrl = (code: string) => new URL(`/rewards/r/${code}`, publicEnv.appUrl).toString();

/** Visuels publics de la boutique (espace de stockage « rewards »). */
export const itemImageUrl = (path: string | null) =>
  path ? `${publicEnv.supabaseUrl}/storage/v1/object/public/rewards/${path.split("/").map(encodeURIComponent).join("/")}` : null;
