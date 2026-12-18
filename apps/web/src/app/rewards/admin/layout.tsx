import type { Metadata } from "next";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireRewardsAdmin } from "@/lib/server/rewards/admin";
import { settleReferrals } from "@/lib/server/rewards/core";
import { RewardsShell } from "@/components/rewards/shell";
import { AdminTabs } from "@/components/rewards/admin/ui";

export const metadata: Metadata = { title: { default: "Administration Rewards", template: "%s · Administration Rewards" }, robots: { index: false, follow: false } };

export default async function RewardsAdminLayout({ children }: LayoutProps<"/rewards/admin">) {
  await requireRewardsAdmin();
  await settleReferrals();
  const db = createAdminClient();
  const [{ count: reviews }, { count: toFulfil }, { count: flagged }] = await Promise.all([
    db.from("rewards_mission_completions").select("id", { count: "exact", head: true }).eq("status", "pending"),
    db.from("rewards_redemptions").select("id", { count: "exact", head: true }).eq("status", "reserved"),
    db.from("rewards_referrals").select("id", { count: "exact", head: true }).eq("status", "pending").filter("flags", "neq", "{}"),
  ]);
  return (
    <RewardsShell
      crumbs={[
        { href: "/rewards", label: "Rewards" },
        { href: "/rewards/admin", label: "Administration" },
      ]}
      hero={
        <>
          <h1>Administration Rewards</h1>
          <p>Membres, missions, récompenses et validations. Tout se règle ici, sans toucher au code.</p>
        </>
      }
    >
      <AdminTabs
        counts={{
          "/rewards/admin/validations": reviews ?? 0,
          "/rewards/admin/echanges": toFulfil ?? 0,
          "/rewards/admin/parrainages": flagged ?? 0,
        }}
      />
      <div className="rw-page">{children}</div>
    </RewardsShell>
  );
}
