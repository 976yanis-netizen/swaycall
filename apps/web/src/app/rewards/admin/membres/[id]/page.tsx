import { notFound } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { memberTotals } from "@/lib/server/rewards/core";
import { adjustPoints, resetMemberName, setMemberStatus } from "@/lib/actions/rewards-admin";
import { AdminForm } from "@/components/rewards/admin/ui";
import { F, TextInput } from "@/components/rewards/admin/fields";
import { flagsText, formatDay, formatWhen, nf } from "@/components/rewards/labels";

export default async function MemberPage(props: PageProps<"/rewards/admin/membres/[id]">) {
  const { id } = await props.params;
  if (!/^[0-9a-f-]{36}$/.test(id)) notFound();
  const db = createAdminClient();
  const { data: m } = await db.from("rewards_members").select("*").eq("id", id).maybeSingle();
  if (!m) notFound();
  const [totals, { data: ledger }, { data: referrals }, { data: referrer }] = await Promise.all([
    memberTotals(id),
    db.from("rewards_ledger").select("id, amount, kind, label, created_at").eq("member_id", id).order("created_at", { ascending: false }).limit(100),
    db.from("rewards_referrals").select("id, status, flags, created_at, rewards_members!rewards_referrals_referee_id_fkey(email)").eq("referrer_id", id).order("created_at", { ascending: false }),
    m.referred_by ? db.from("rewards_members").select("email").eq("id", m.referred_by).maybeSingle() : Promise.resolve({ data: null }),
  ]);
  return (
    <>
      <div className="rw-page-head">
        <div>
          <h2>{m.email}</h2>
          <p>
            {m.display_name ? `« ${m.display_name} » · ` : ""}Code {m.referral_code} · inscrit le {formatDay(m.created_at)}
            {m.verified_at ? `, confirmé le ${formatDay(m.verified_at)}` : ", adresse non confirmée"}
            {referrer ? ` · invité par ${referrer.email}` : ""}
            {m.user_id ? " · compte SwayCall associé" : ""}
          </p>
        </div>
        <span className="rw-badge" data-tone={m.status === "active" ? "ok" : "bad"}>
          {m.status === "active" ? "Actif" : "Suspendu"}
        </span>
      </div>
      <div className="rw-cards mt-6">
        <div className="rw-card rw-stat">
          <small>Solde</small>
          <b>{nf.format(totals.balance)}</b>
        </div>
        <div className="rw-card rw-stat">
          <small>Points gagnés</small>
          <b>{nf.format(totals.earned)}</b>
        </div>
        <div className="rw-card rw-stat">
          <small>Filleuls</small>
          <b>{nf.format(referrals?.length ?? 0)}</b>
        </div>
      </div>
      <div className="rw-cards !grid-cols-1 md:!grid-cols-2">
        <div className="rw-card">
          <h3 className="mb-4">Ajuster les points</h3>
          <AdminForm action={adjustPoints} submit="Appliquer">
            <input type="hidden" name="memberId" value={m.id} />
            <F label="Montant" hint="Négatif pour retirer des points.">
              <TextInput name="amount" type="number" required min={-100000} max={100000} />
            </F>
            <F label="Motif (visible par le membre)">
              <TextInput name="label" required maxLength={160} placeholder="Ex. Bonus événement de lancement" />
            </F>
          </AdminForm>
        </div>
        <div className="rw-card grid content-start gap-4">
          <h3>Compte</h3>
          <AdminForm action={setMemberStatus} submit={m.status === "active" ? "Suspendre le membre" : "Réactiver le membre"} variant={m.status === "active" ? "destructive" : "default"}>
            <input type="hidden" name="memberId" value={m.id} />
            <input type="hidden" name="status" value={m.status === "active" ? "suspended" : "active"} />
            <p className="text-[13px] text-muted-foreground">
              {m.status === "active" ? "Un membre suspendu ne peut plus se connecter ni gagner de points. Ses sessions sont fermées." : "Le membre pourra de nouveau se connecter."}
            </p>
          </AdminForm>
          {m.display_name && (
            <AdminForm action={resetMemberName} submit="Effacer le pseudonyme" variant="outline" size="sm">
              <input type="hidden" name="memberId" value={m.id} />
            </AdminForm>
          )}
        </div>
      </div>
      {referrals?.length ? (
        <>
          <h3 className="rw-section-title">Filleuls</h3>
          <div className="rw-card mt-4 !p-2">
            <table className="rw-table !mt-0">
              <tbody>
                {referrals.map((r) => (
                  <tr key={r.id}>
                    <td>{(r.rewards_members as { email: string } | null)?.email}</td>
                    <td>{formatDay(r.created_at)}</td>
                    <td>{r.status}</td>
                    <td>{flagsText(r.flags)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : null}
      <h3 className="rw-section-title">Historique des points</h3>
      <div className="rw-card mt-4 !p-2">
        <table className="rw-table !mt-0">
          <tbody>
            {ledger?.map((l) => (
              <tr key={l.id}>
                <td className="whitespace-nowrap text-muted-foreground">{formatWhen(l.created_at)}</td>
                <td>{l.label}</td>
                <td className="rw-amount text-right" data-sign={l.amount > 0 ? "+" : "-"}>
                  {l.amount > 0 ? "+" : "−"}
                  {nf.format(Math.abs(l.amount))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!ledger?.length && <p className="p-4 text-muted-foreground">Aucun mouvement.</p>}
      </div>
    </>
  );
}
