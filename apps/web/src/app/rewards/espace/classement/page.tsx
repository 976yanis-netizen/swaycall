import type { Metadata } from "next";
import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireRewardsContext, memberName } from "@/lib/server/rewards/member";
import { nf, ordinal } from "@/components/rewards/labels";

export const metadata: Metadata = { title: "Classement" };

export default async function LeaderboardPage(props: PageProps<"/rewards/espace/classement">) {
  const { periode } = await props.searchParams;
  const month = periode !== "general";
  const { member } = await requireRewardsContext();
  const admin = createAdminClient();
  const [{ data: rows }, { data: rank }] = await Promise.all([
    admin.rpc("rewards_leaderboard", { p_month: month, p_limit: 50 }),
    admin.rpc("rewards_member_rank", { p_member: member.id, p_month: month }),
  ]);
  return (
    <>
      <div className="rw-page-head">
        <div>
          <h2>Classement</h2>
          <p>
            Points gagnés grâce aux missions et aux parrainages. {rank ? `Tu es ${ordinal(rank)}.` : "Gagne tes premiers points pour y apparaître."}{" "}
            {member.hide_from_leaderboard && "Tu as choisi de ne pas apparaître dans la liste."}
          </p>
        </div>
        <nav className="rw-segment" aria-label="Période">
          <Link href="/rewards/espace/classement" aria-current={month ? "page" : undefined}>
            Ce mois-ci
          </Link>
          <Link href="/rewards/espace/classement?periode=general" aria-current={!month ? "page" : undefined}>
            Général
          </Link>
        </nav>
      </div>
      {rows?.length ? (
        <div className="rw-card mt-6 !p-2">
          <table className="rw-table !mt-0">
            <thead>
              <tr>
                <th className="w-16">Rang</th>
                <th>Membre</th>
                <th className="text-right">Points</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.member_id} data-me={r.member_id === member.id || undefined}>
                  <td>
                    <span className="rw-rank" data-top={r.rank <= 3 ? r.rank : undefined}>
                      {r.rank}
                    </span>
                  </td>
                  <td>
                    {memberName(r)}
                    {r.member_id === member.id && <span className="ml-2 text-[12px] font-semibold text-brand-700">toi</span>}
                  </td>
                  <td className="rw-amount text-right">{nf.format(r.points)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="rw-empty">Le classement démarre avec les premiers points gagnés{month ? " ce mois-ci" : ""}.</p>
      )}
      <p className="mt-6 text-[13px] text-muted-foreground">Ton pseudonyme se règle depuis la vue d&apos;ensemble. Seuls les membres ayant confirmé leur adresse apparaissent.</p>
    </>
  );
}
