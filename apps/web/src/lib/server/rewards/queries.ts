import "server-only";
import { isoWeekKey } from "@swaycall/shared/rewards";
import { createAdminClient } from "@/lib/supabase/admin";
import { itemImageUrl, type RewardsItem, type RewardsMission } from "./core";

const live = <T extends { starts_at: string | null; ends_at: string | null }>(row: T, now = Date.now()) =>
  (!row.starts_at || new Date(row.starts_at).getTime() <= now) && (!row.ends_at || new Date(row.ends_at).getTime() > now);

/** Missions publiées et en cours. */
export async function listMissions(): Promise<RewardsMission[]> {
  const { data, error } = await createAdminClient().from("rewards_missions").select("*").eq("status", "active").order("sort").order("created_at");
  if (error) throw error;
  return (data ?? []).filter((m) => live(m));
}

export type ItemState = "available" | "upcoming" | "sold_out" | "ended";
export interface ShopItem extends RewardsItem {
  state: ItemState;
  imageUrl: string | null;
}

/** Récompenses publiées (y compris drops à venir et épuisées, pour garder l'envie de revenir). */
export async function listItems(): Promise<ShopItem[]> {
  const { data, error } = await createAdminClient().from("rewards_items").select("*").eq("status", "active").order("sort").order("created_at");
  if (error) throw error;
  const now = Date.now();
  return (data ?? []).map((item) => {
    const state: ItemState =
      item.ends_at && new Date(item.ends_at).getTime() <= now
        ? "ended"
        : item.starts_at && new Date(item.starts_at).getTime() > now
          ? "upcoming"
          : item.stock !== null && item.stock <= 0
            ? "sold_out"
            : "available";
    return { ...item, state, imageUrl: itemImageUrl(item.image_path) };
  });
}

export interface MissionStatus {
  state: "todo" | "pending" | "done" | "rejected";
  count: number;
  note: string | null;
}

/** État de chaque mission pour un membre (période en cours pour les hebdomadaires). */
export async function missionStatuses(memberId: string, missions: RewardsMission[]): Promise<Record<string, MissionStatus>> {
  const { data } = await createAdminClient()
    .from("rewards_mission_completions")
    .select("mission_id, period_key, status, review_note, created_at")
    .eq("member_id", memberId)
    .order("created_at", { ascending: false });
  const week = isoWeekKey(new Date());
  const out: Record<string, MissionStatus> = {};
  for (const m of missions) {
    const rows = (data ?? []).filter((c) => c.mission_id === m.id);
    const approved = rows.filter((c) => c.status === "approved").length;
    const current = m.cadence === "weekly" ? rows.find((c) => c.period_key === week) : m.cadence === "once" ? rows[0] : rows.find((c) => c.status === "pending");
    let state: MissionStatus["state"] = "todo";
    if (current?.status === "pending") state = "pending";
    else if (current?.status === "approved" && m.cadence !== "repeatable") state = "done";
    else if (current?.status === "rejected") state = "rejected";
    if (m.cadence === "repeatable" && m.max_per_member && approved >= m.max_per_member) state = "done";
    out[m.id] = { state, count: approved, note: current?.status === "rejected" ? current.review_note : null };
  }
  return out;
}
