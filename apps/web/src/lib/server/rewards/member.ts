import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { getRewardsMember, getRewardsSettings, memberTotals, settleReferrals } from "./core";
import { listMissions, missionStatuses } from "./queries";

/** Contexte d'une page de l'espace membre : membre, solde, actions et réglages. Redirige sinon. */
export const requireRewardsContext = cache(async () => {
  const member = await getRewardsMember();
  if (!member) redirect("/rewards/connexion");
  await settleReferrals(member.id);
  const [totals, settings, missions] = await Promise.all([memberTotals(member.id), getRewardsSettings(), listMissions()]);
  const statuses = await missionStatuses(member.id, missions);
  void createAdminClient().from("rewards_members").update({ last_seen_at: new Date().toISOString() }).eq("id", member.id);
  return { member, totals, settings, missions, statuses };
});

export const memberName = (m: { display_name: string | null; referral_code: string }) => m.display_name ?? `Membre ${m.referral_code.slice(0, 4)}`;
