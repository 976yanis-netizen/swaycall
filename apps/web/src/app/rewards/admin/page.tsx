import { createAdminClient } from "@/lib/supabase/admin";
import Link from "next/link";
import { nf } from "@/components/rewards/labels";

interface Stats {
  members: number;
  verified: number;
  new_members: number;
  new_verified: number;
  linked: number;
  points_earned: number;
  points_spent: number;
  outstanding: number;
  pending_reviews: number;
  referrals: number;
  referrals_credited: number;
  referrals_flagged: number;
  redemptions: number;
  to_fulfil: number;
  top_missions: { title: string; count: number }[];
  top_items: { title: string; count: number }[];
  daily: { day: string; members: number }[];
}
const PERIODS = [7, 30, 90] as const;

export default async function AdminStatsPage(props: PageProps<"/rewards/admin">) {
  const { jours } = await props.searchParams;
  const days = PERIODS.find((p) => String(p) === jours) ?? 30;
  const { data } = await createAdminClient().rpc("rewards_stats", { p_days: days });
  const s = data as unknown as Stats;
  const tiles: [string, number, string][] = [
    ["Membres", s.members, `${nf.format(s.new_members)} nouveaux sur la période`],
    ["Adresses confirmées", s.verified, `${nf.format(s.new_verified)} sur la période`],
    ["Comptes SwayCall associés", s.linked, "membres reliés à leur compte"],
    ["Points distribués", s.points_earned, "sur la période"],
    ["Points dépensés", s.points_spent, "sur la période"],
    ["Points en circulation", s.outstanding, "soldes cumulés"],
    ["Parrainages", s.referrals, `${nf.format(s.referrals_credited)} crédités, ${nf.format(s.referrals_flagged)} signalés`],
    ["Échanges", s.redemptions, `${nf.format(s.to_fulfil)} à remettre`],
    ["Validations en attente", s.pending_reviews, "missions à relire"],
  ];
  const max = Math.max(1, ...s.daily.map((d) => d.members));
  return (
    <>
      <div className="rw-page-head">
        <div>
          <h2>Statistiques</h2>
          <p>Chiffres réels du programme, calculés à la demande.</p>
        </div>
        <nav className="rw-segment" aria-label="Période">
          {PERIODS.map((p) => (
            <Link key={p} href={`/rewards/admin?jours=${p}`} aria-current={p === days ? "page" : undefined}>
              {p} jours
            </Link>
          ))}
        </nav>
      </div>
      <div className="rw-cards mt-6">
        {tiles.map(([label, value, note]) => (
          <div key={label} className="rw-card rw-stat">
            <small>{label}</small>
            <b>{nf.format(value)}</b>
            <span>{note}</span>
          </div>
        ))}
      </div>
      <h3 className="rw-section-title">Nouveaux membres par jour</h3>
      <div className="rw-card mt-4">
        {s.daily.length ? (
          <div className="flex h-40 items-end gap-1" role="img" aria-label="Nouveaux membres par jour">
            {s.daily.map((d) => (
              <div key={d.day} className="flex-1 rounded-t bg-brand-500" style={{ height: `${(d.members / max) * 100}%` }} title={`${d.day} : ${d.members}`} />
            ))}
          </div>
        ) : (
          <p>Aucune inscription sur la période.</p>
        )}
      </div>
      <div className="rw-cards !grid-cols-1 md:!grid-cols-2">
        {(
          [
            ["Missions les plus validées", s.top_missions],
            ["Récompenses les plus échangées", s.top_items],
          ] as const
        ).map(([title, list]) => (
          <div key={title} className="rw-card">
            <h3>{title}</h3>
            {list.length ? (
              <table className="rw-table">
                <tbody>
                  {list.map((r) => (
                    <tr key={r.title}>
                      <td>{r.title}</td>
                      <td className="rw-amount text-right">{nf.format(r.count)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <p>Rien sur la période.</p>
            )}
          </div>
        ))}
      </div>
    </>
  );
}
