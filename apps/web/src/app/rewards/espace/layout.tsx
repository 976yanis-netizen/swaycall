import type { Metadata } from "next";
import { Award } from "lucide-react";
import { requireRewardsContext, memberName } from "@/lib/server/rewards/member";
import { RewardsShell } from "@/components/rewards/shell";
import { RewardsTabs } from "@/components/rewards/tabs";
import { Balance } from "@/components/rewards/balance";
import { pts } from "@/components/rewards/labels";

export const metadata: Metadata = { title: { default: "Mon espace Rewards", template: "%s · Rewards" }, robots: { index: false, follow: false } };

export default async function RewardsSpaceLayout({ children }: LayoutProps<"/rewards/espace">) {
  const { member, totals, tier, todo } = await requireRewardsContext();
  return (
    <RewardsShell
      heroClassName="rw-member-hero"
      crumbs={[
        { href: "/rewards", label: "Rewards" },
        { href: "/rewards/espace", label: "Mon espace" },
      ]}
      hero={
        <div className="rw-member-top">
          <span>Bonjour {memberName(member)}</span>
          <Balance value={totals.balance} />
          <span className="rw-tier-badge mt-2">
            <Award className="size-4" />
            {tier.current.name}
          </span>
          <div className="rw-progress">
            <div className="rw-progress-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(tier.progress * 100)}>
              <span style={{ width: `${Math.max(3, tier.progress * 100)}%` }} />
            </div>
            <p>
              {tier.next
                ? `Encore ${pts(tier.next.min - totals.earned)} à gagner pour devenir ${tier.next.name}`
                : `Tu as atteint le palier le plus haut. ${pts(totals.earned)} gagnés au total.`}
            </p>
          </div>
        </div>
      }
    >
      <RewardsTabs todo={todo} />
      <div className="rw-page">{children}</div>
    </RewardsShell>
  );
}
