import type { Metadata } from "next";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireRewardsContext } from "@/lib/server/rewards/member";
import { formatDay, nf } from "@/components/rewards/labels";

export const metadata: Metadata = { title: "Historique" };

const REDEMPTION: Record<string, [string, string]> = {
  reserved: ["Réservée", "wait"],
  fulfilled: ["Remise", "ok"],
  cancelled: ["Annulée et remboursée", "bad"],
};
const FULFIL_NOTE: Record<string, string> = {
  launch: "Utilisable au lancement officiel, une fois ton compte SwayCall associé.",
  access: "Ton adresse a été ajoutée aux invitations de la bêta.",
  manual: "L'équipe te contacte par e-mail pour la remise.",
  shipping: "Envoi en préparation à l'adresse indiquée.",
  digital: "",
};

export default async function HistoryPage() {
  const { member } = await requireRewardsContext();
  const admin = createAdminClient();
  const [{ data: ledger }, { data: redemptions }, { data: pending }] = await Promise.all([
    admin.from("rewards_ledger").select("id, amount, kind, label, created_at").eq("member_id", member.id).order("created_at", { ascending: false }).limit(200),
    admin
      .from("rewards_redemptions")
      .select("id, status, cost, created_at, rewards_items(title, fulfillment, digital_content)")
      .eq("member_id", member.id)
      .order("created_at", { ascending: false }),
    admin
      .from("rewards_mission_completions")
      .select("id, created_at, rewards_missions(title, points)")
      .eq("member_id", member.id)
      .eq("status", "pending")
      .order("created_at", { ascending: false }),
  ]);
  return (
    <>
      <div className="rw-page-head">
        <div>
          <h2>Historique</h2>
          <p>Tous tes points gagnés et dépensés, et les récompenses obtenues.</p>
        </div>
      </div>

      {redemptions?.length ? (
        <>
          <h3 className="rw-section-title">Mes récompenses</h3>
          <div className="rw-cards">
            {redemptions.map((r) => {
              const item = r.rewards_items as { title: string; fulfillment: string; digital_content: string | null } | null;
              const [label, tone] = REDEMPTION[r.status]!;
              const content = r.status !== "cancelled" && item?.fulfillment === "digital" ? item.digital_content : null;
              return (
                <div key={r.id} className="rw-card">
                  <span className="rw-badge" data-tone={tone}>
                    {label}
                  </span>
                  <h3 className="mt-3">{item?.title ?? "Récompense"}</h3>
                  <p>
                    {formatDay(r.created_at)} · {nf.format(r.cost)} pts
                  </p>
                  {r.status !== "cancelled" && item && FULFIL_NOTE[item.fulfillment] && <p>{FULFIL_NOTE[item.fulfillment]}</p>}
                  {content &&
                    (/^https:\/\//.test(content) ? (
                      <a href={content} target="_blank" rel="noopener noreferrer" className="mk-text !mt-3">
                        Ouvrir ma récompense
                      </a>
                    ) : (
                      <p className="mt-3 rounded-lg bg-[#f1f5f3] px-3 py-2 font-mono text-[13px] text-foreground">{content}</p>
                    ))}
                </div>
              );
            })}
          </div>
        </>
      ) : null}

      {pending?.length ? (
        <>
          <h3 className="rw-section-title">En attente de vérification</h3>
          <div className="rw-card mt-4 !p-2">
            <table className="rw-table !mt-0">
              <tbody>
                {pending.map((p) => {
                  const m = p.rewards_missions as { title: string; points: number } | null;
                  return (
                    <tr key={p.id}>
                      <td>{m?.title}</td>
                      <td className="rw-hide-sm">{formatDay(p.created_at)}</td>
                      <td className="text-right">
                        <span className="rw-badge" data-tone="wait">
                          +{nf.format(m?.points ?? 0)} en attente
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      ) : null}

      <h3 className="rw-section-title">Mouvements de points</h3>
      {ledger?.length ? (
        <div className="rw-card mt-4 !p-2">
          <table className="rw-table !mt-0">
            <thead>
              <tr>
                <th>Date</th>
                <th>Détail</th>
                <th className="text-right">Points</th>
              </tr>
            </thead>
            <tbody>
              {ledger.map((l) => (
                <tr key={l.id}>
                  <td className="whitespace-nowrap text-muted-foreground">{formatDay(l.created_at)}</td>
                  <td>{l.label}</td>
                  <td className="rw-amount text-right" data-sign={l.amount > 0 ? "+" : "-"}>
                    {l.amount > 0 ? "+" : "−"}
                    {nf.format(Math.abs(l.amount))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="rw-empty">Aucun mouvement pour l&apos;instant.</p>
      )}
    </>
  );
}
