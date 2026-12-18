import type { Metadata } from "next";
import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { reviewReferral } from "@/lib/actions/rewards-admin";
import { AdminForm } from "@/components/rewards/admin/ui";
import { flagsText, formatWhen } from "@/components/rewards/labels";

export const metadata: Metadata = { title: "Parrainages" };

const STATUS: Record<string, [string, string]> = { pending: ["En attente", "wait"], credited: ["Crédité", "ok"], rejected: ["Refusé", "bad"] };

export default async function ReferralsAdminPage() {
  const { data: rows } = await createAdminClient()
    .from("rewards_referrals")
    .select(
      "id, status, flags, created_at, available_at, referrer_id, referee_id, referrer:rewards_members!rewards_referrals_referrer_id_fkey(email), referee:rewards_members!rewards_referrals_referee_id_fkey(email)",
    )
    .order("created_at", { ascending: false })
    .limit(200);
  return (
    <>
      <div className="rw-page-head">
        <div>
          <h2>Parrainages</h2>
          <p>Un parrainage sans signal est crédité automatiquement après la période d&apos;attente. Les parrainages signalés attendent ta décision.</p>
        </div>
      </div>
      <div className="rw-card mt-6 !p-2">
        <table className="rw-table !mt-0">
          <thead>
            <tr>
              <th>Parrain</th>
              <th>Filleul</th>
              <th className="rw-hide-sm">Date</th>
              <th>Statut</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows?.map((r) => {
              const [label, tone] = STATUS[r.status]!;
              const flagged = r.status === "pending" && r.flags.length > 0;
              return (
                <tr key={r.id}>
                  <td>
                    <Link href={`/rewards/admin/membres/${r.referrer_id}`} className="hover:underline">
                      {(r.referrer as { email: string } | null)?.email}
                    </Link>
                  </td>
                  <td>
                    <Link href={`/rewards/admin/membres/${r.referee_id}`} className="hover:underline">
                      {(r.referee as { email: string } | null)?.email}
                    </Link>
                  </td>
                  <td className="rw-hide-sm">{formatWhen(r.created_at)}</td>
                  <td>
                    <span className="rw-badge" data-tone={flagged ? "bad" : tone}>
                      {flagged ? "Signalé" : label}
                    </span>
                    {r.flags.length > 0 && <small className="mt-1 block text-muted-foreground">{flagsText(r.flags)}</small>}
                  </td>
                  <td>
                    {r.status === "pending" && (
                      <div className="flex flex-wrap gap-2">
                        {flagged && (
                          <AdminForm action={reviewReferral} submit="Accepter" size="sm" className="contents">
                            <input type="hidden" name="id" value={r.id} />
                            <input type="hidden" name="decision" value="accept" />
                          </AdminForm>
                        )}
                        <AdminForm action={reviewReferral} submit="Refuser" size="sm" variant="outline" className="contents">
                          <input type="hidden" name="id" value={r.id} />
                          <input type="hidden" name="decision" value="reject" />
                        </AdminForm>
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!rows?.length && <p className="p-4 text-muted-foreground">Aucun parrainage pour l&apos;instant.</p>}
      </div>
    </>
  );
}
