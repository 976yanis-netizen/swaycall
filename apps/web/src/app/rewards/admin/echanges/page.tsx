import type { Metadata } from "next";
import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { updateRedemption } from "@/lib/actions/rewards-admin";
import { AdminForm } from "@/components/rewards/admin/ui";
import { TextInput } from "@/components/rewards/admin/fields";
import { formatWhen, nf } from "@/components/rewards/labels";
import { FULFILLMENTS, type Fulfillment } from "@swaycall/shared/rewards";

export const metadata: Metadata = { title: "Échanges" };

const STATUS: Record<string, [string, string]> = { reserved: ["À remettre", "wait"], fulfilled: ["Remis", "ok"], cancelled: ["Annulé", "bad"] };

export default async function RedemptionsPage(props: PageProps<"/rewards/admin/echanges">) {
  const { tous } = await props.searchParams;
  let query = createAdminClient()
    .from("rewards_redemptions")
    .select("id, status, cost, shipping, note, created_at, member_id, rewards_items(title, fulfillment), rewards_members(email)")
    .order("created_at", { ascending: false })
    .limit(200);
  if (!tous) query = query.eq("status", "reserved");
  const { data: rows } = await query;
  return (
    <>
      <div className="rw-page-head">
        <div>
          <h2>Échanges</h2>
          <p>Avantages réservés pour le lancement, coachings et envois à remettre. Annuler rembourse les points et remet la pièce en stock.</p>
        </div>
        <nav className="rw-segment">
          <Link href="/rewards/admin/echanges" aria-current={!tous ? "page" : undefined}>
            À remettre
          </Link>
          <Link href="/rewards/admin/echanges?tous=1" aria-current={tous ? "page" : undefined}>
            Tous
          </Link>
        </nav>
      </div>
      {!rows?.length && <p className="rw-empty">Aucun échange.</p>}
      <div className="mt-6 grid gap-4">
        {rows?.map((r) => {
          const item = r.rewards_items as { title: string; fulfillment: Fulfillment } | null;
          const member = r.rewards_members as { email: string } | null;
          const ship = r.shipping as Record<string, string> | null;
          const [label, tone] = STATUS[r.status]!;
          return (
            <div key={r.id} className="rw-card grid gap-4 md:grid-cols-[1fr_auto]">
              <div>
                <span className="rw-badge" data-tone={tone}>
                  {label}
                </span>
                <h3 className="mt-2">{item?.title}</h3>
                <p>
                  <Link href={`/rewards/admin/membres/${r.member_id}`} className="underline underline-offset-4">
                    {member?.email}
                  </Link>{" "}
                  · {formatWhen(r.created_at)} · {nf.format(r.cost)} pts · {item ? FULFILLMENTS[item.fulfillment] : ""}
                </p>
                {ship && (
                  <p className="mt-2 rounded-lg bg-[#f6f8f7] p-3 text-[13.5px] whitespace-pre-line">
                    {[ship.name, ship.line1, ship.line2, `${ship.postalCode} ${ship.city}`, ship.country].filter(Boolean).join("\n")}
                  </p>
                )}
                {r.note && <p>Note : {r.note}</p>}
              </div>
              {r.status !== "cancelled" && (
                <div className="grid content-start gap-2">
                  {r.status === "reserved" && (
                    <AdminForm action={updateRedemption} submit="Marquer comme remis" size="sm" className="grid gap-2">
                      <input type="hidden" name="id" value={r.id} />
                      <input type="hidden" name="action" value="fulfil" />
                      <TextInput name="note" maxLength={400} placeholder="Note interne (facultatif)" />
                    </AdminForm>
                  )}
                  <AdminForm action={updateRedemption} submit="Annuler et rembourser" variant="outline" size="sm">
                    <input type="hidden" name="id" value={r.id} />
                    <input type="hidden" name="action" value="cancel" />
                  </AdminForm>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}
