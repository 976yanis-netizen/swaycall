import type { Metadata } from "next";
import { RewardsShell } from "@/components/rewards/shell";
import { requireRewardsContext } from "@/lib/server/rewards/member";

export const metadata: Metadata = { title: { default: "Mon espace Rewards", template: "%s · Rewards" }, robots: { index: false, follow: false } };

export default async function RewardsSpaceLayout({ children }: LayoutProps<"/rewards/espace">) {
  await requireRewardsContext();
  return (
    <RewardsShell
      heroClassName="rw-simple-member-hero"
      crumbs={[{ href: "/rewards", label: "Rewards" }, { href: "/rewards/espace", label: "Mon espace" }]}
      hero={<><h1>Mon espace Rewards</h1><p>Invite ton réseau et débloque des avantages SwayCall.</p></>}
    >
      <div className="rw-simple rw-dashboard">{children}</div>
    </RewardsShell>
  );
}
