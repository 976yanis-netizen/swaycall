import type { Metadata } from "next";
import { RewardsShell } from "@/components/rewards/shell";
import { requireRewardsContext } from "@/lib/server/rewards/member";
import { nf } from "@/components/rewards/labels";

export const metadata: Metadata = { title: { default: "Mon espace Rewards", template: "%s · Rewards" }, robots: { index: false, follow: false } };

export default async function RewardsSpaceLayout({ children }: LayoutProps<"/rewards/espace">) {
  const { member, totals } = await requireRewardsContext();
  return (
    <RewardsShell
      heroClassName="rx-hero rx-hero-member"
      crumbs={[{ href: "/rewards", label: "Rewards" }, { href: "/rewards/espace", label: "Mon espace" }]}
      hero={
        <div className="rx-balance">
          <p>{member.display_name ? `${member.display_name}, tu as` : "Tu as"}</p>
          <h1><span>{nf.format(totals.balance)}</span> points</h1>
        </div>
      }
    >
      <div className="rx rx-member">{children}</div>
    </RewardsShell>
  );
}
