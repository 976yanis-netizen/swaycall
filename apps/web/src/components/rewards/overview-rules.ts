import type { ShopItem, MissionStatus } from "@/lib/server/rewards/queries";
import type { RewardsMission } from "@/lib/server/rewards/core";

// Les actions et avantages historiques ne disparaissent pas : ils restent accessibles à un second niveau.
const SECONDARY_MISSION_ICONS = new Set(["at-sign", "share-2", "pen-line"]);
const CORE_CATEGORIES = new Set(["abonnement", "minutes", "reduction", "acces"]);

type OverviewMission = Pick<RewardsMission, "id" | "validation" | "event_id" | "icon">;
type OverviewItem = Pick<ShopItem, "id" | "category" | "cost" | "state" | "per_member_limit">;

export function splitActions<T extends OverviewMission>(missions: T[], statuses: Record<string, MissionStatus> = {}) {
  const actions = missions.filter((mission) => mission.validation !== "auto");
  const useful = actions.filter((mission) => !mission.event_id && !SECONDARY_MISSION_ICONS.has(mission.icon));
  // Les actions encore utiles au membre passent devant les actions terminées, à ordre égal dans l'administration.
  const ordered = [...useful].sort((a, b) => Number(statuses[a.id]?.state === "done") - Number(statuses[b.id]?.state === "done"));
  const primary = ordered.slice(0, 3);
  return { primary, secondary: actions.filter((mission) => !primary.includes(mission)) };
}

export function splitBenefits<T extends OverviewItem>(items: T[], counts: ReadonlyMap<string, number> = new Map()) {
  const primary = items.filter((item) => CORE_CATEGORIES.has(item.category) && (item.state === "available" || item.state === "upcoming"))
    .sort((a, b) => Number(reachedLimit(a, counts)) - Number(reachedLimit(b, counts)) || Number(a.state === "upcoming") - Number(b.state === "upcoming"))
    .slice(0, 4);
  return { primary, secondary: items.filter((item) => !primary.includes(item)) };
}

export function reachedLimit(item: OverviewItem, counts: ReadonlyMap<string, number>) {
  return (counts.get(item.id) ?? 0) >= item.per_member_limit;
}

export function benefitAccess(item: OverviewItem, balance: number, counts: ReadonlyMap<string, number>) {
  if (reachedLimit(item, counts)) return "limit";
  if (item.state !== "available") return item.state;
  return balance >= item.cost ? "redeem" : "short";
}

/** Un objectif doit toujours être réellement échangeable, pas épuisé ni déjà obtenu à sa limite. */
export function nextBenefit<T extends OverviewItem>(items: T[], balance: number, counts: ReadonlyMap<string, number>): T | undefined {
  const eligible = items.filter((item) => item.state === "available" && !reachedLimit(item, counts));
  const prioritized = eligible.filter((item) => CORE_CATEGORIES.has(item.category));
  const sorted = [...(prioritized.length ? prioritized : eligible)].sort((a, b) => a.cost - b.cost);
  return sorted.find((item) => item.cost <= balance) ?? sorted[0];
}
