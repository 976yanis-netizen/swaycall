import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { ITEM_CATEGORIES, type ItemCategory } from "@swaycall/shared/rewards";
import { createAdminClient } from "@/lib/supabase/admin";
import { itemImageUrl } from "@/lib/server/rewards/core";
import { STATUS_LABEL } from "@/components/rewards/admin/fields";
import { ItemVisual } from "@/components/rewards/item-visual";
import { nf } from "@/components/rewards/labels";

export const metadata: Metadata = { title: "Récompenses" };

export default async function AdminItemsPage() {
  const db = createAdminClient();
  const [{ data: items }, { data: taken }] = await Promise.all([
    db.from("rewards_items").select("*").order("status").order("sort"),
    db.from("rewards_redemptions").select("item_id").neq("status", "cancelled"),
  ]);
  const counts = new Map<string, number>();
  for (const t of taken ?? []) counts.set(t.item_id, (counts.get(t.item_id) ?? 0) + 1);
  return (
    <>
      <div className="rw-page-head">
        <div>
          <h2>Récompenses et stocks</h2>
          <p>Les récompenses en brouillon restent invisibles. Un drop se programme avec ses dates de début et de fin.</p>
        </div>
        <Link href="/rewards/admin/recompenses/nouvelle" className="mk-button !mt-0">
          <Plus className="size-4" />
          Nouvelle récompense
        </Link>
      </div>
      <div className="rw-card mt-6 !p-2">
        <table className="rw-table !mt-0">
          <thead>
            <tr>
              <th>Récompense</th>
              <th>Prix</th>
              <th className="rw-hide-sm">Stock</th>
              <th className="rw-hide-sm">Échangées</th>
              <th>Statut</th>
            </tr>
          </thead>
          <tbody>
            {items?.map((i) => (
              <tr key={i.id}>
                <td>
                  <Link href={`/rewards/admin/recompenses/${i.id}`} className="flex items-center gap-3 font-semibold hover:underline">
                    <ItemVisual category={i.category} image={itemImageUrl(i.image_path)} title={i.title} className="!aspect-square w-11 shrink-0 rounded-lg" />
                    <span>
                      {i.title}
                      <small className="block font-normal text-muted-foreground">{ITEM_CATEGORIES[i.category as ItemCategory]}</small>
                    </span>
                  </Link>
                </td>
                <td className="rw-amount">{nf.format(i.cost)}</td>
                <td className="rw-hide-sm">{i.stock === null ? "Illimité" : nf.format(i.stock)}</td>
                <td className="rw-hide-sm">{nf.format(counts.get(i.id) ?? 0)}</td>
                <td>
                  <span className="rw-badge" data-tone={STATUS_LABEL[i.status]?.[1]}>
                    {STATUS_LABEL[i.status]?.[0]}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
