import type { Metadata } from "next";
import Link from "next/link";
import { ITEM_CATEGORIES, type ItemCategory } from "@swaycall/shared/rewards";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireRewardsContext } from "@/lib/server/rewards/member";
import { listItems } from "@/lib/server/rewards/queries";
import { ItemCard } from "@/components/rewards/item-card";
import { RedeemForm } from "@/components/rewards/forms";
import { pts } from "@/components/rewards/labels";

export const metadata: Metadata = { title: "Boutique" };

export default async function ShopPage(props: PageProps<"/rewards/espace/boutique">) {
  const { categorie } = await props.searchParams;
  const { member, totals } = await requireRewardsContext();
  const [items, { data: taken }] = await Promise.all([
    listItems(),
    createAdminClient().from("rewards_redemptions").select("item_id").eq("member_id", member.id).neq("status", "cancelled"),
  ]);
  const counts = new Map<string, number>();
  for (const r of taken ?? []) counts.set(r.item_id, (counts.get(r.item_id) ?? 0) + 1);
  const present = [...new Set(items.map((i) => i.category))] as ItemCategory[];
  const active = typeof categorie === "string" && present.includes(categorie as ItemCategory) ? categorie : null;
  const shown = active ? items.filter((i) => i.category === active) : items;

  return (
    <>
      <div className="rw-page-head">
        <div>
          <h2>Boutique</h2>
          <p>Tu as {pts(totals.balance)} à dépenser. Les avantages liés à l&apos;abonnement sont réservés sur ton compte et utilisables au lancement.</p>
        </div>
      </div>
      {present.length > 1 && (
        <nav className="rw-filters" aria-label="Catégories">
          <Link href="/rewards/espace/boutique" aria-current={!active ? "page" : undefined}>
            Tout
          </Link>
          {present.map((c) => (
            <Link key={c} href={`/rewards/espace/boutique?categorie=${c}`} aria-current={active === c ? "page" : undefined}>
              {ITEM_CATEGORIES[c]}
            </Link>
          ))}
        </nav>
      )}
      {shown.length === 0 ? (
        <p className="rw-empty">La boutique ouvre bientôt. Tes points t&apos;attendent sur ton compte.</p>
      ) : (
        <div className="rw-item-grid">
          {shown.map((item) => {
            const used = counts.get(item.id) ?? 0;
            const limit = used >= item.per_member_limit;
            const short = totals.balance < item.cost;
            const label =
              item.state === "upcoming"
                ? "Bientôt disponible"
                : item.state !== "available"
                  ? "Indisponible"
                  : limit
                    ? "Déjà obtenue"
                    : short
                      ? `Il te manque ${pts(item.cost - totals.balance)}`
                      : "Échanger";
            return (
              <ItemCard key={item.id} item={item}>
                <RedeemForm itemId={item.id} shipping={item.fulfillment === "shipping"} disabled={item.state !== "available" || limit || short} label={label} />
              </ItemCard>
            );
          })}
        </div>
      )}
    </>
  );
}
