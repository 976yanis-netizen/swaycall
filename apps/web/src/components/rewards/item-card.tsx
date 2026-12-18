import { FULFILLMENTS, ITEM_CATEGORIES, type Fulfillment, type ItemCategory } from "@swaycall/shared/rewards";
import type { ShopItem } from "@/lib/server/rewards/queries";
import { ItemVisual } from "./item-visual";
import { ITEM_STATE, formatWhen, nf } from "./labels";

/** Carte de récompense. `children` : zone d'échange dans l'espace membre. */
export function ItemCard({ item, children }: { item: ShopItem; children?: React.ReactNode }) {
  const rare = item.stock !== null || item.category === "edition" || item.category === "fondateur";
  return (
    <article className="rw-item" data-state={item.state} data-rare={rare || undefined}>
      <div className="rw-item-media">
        <ItemVisual category={item.category} image={item.imageUrl} title={item.title} />
        <span className="rw-item-state" data-state={item.state}>
          {ITEM_STATE[item.state]}
        </span>
        {item.stock !== null && item.state === "available" && (
          <span className="rw-item-stock">{item.stock <= 20 ? `Plus que ${nf.format(item.stock)}` : `${nf.format(item.stock)} disponibles`}</span>
        )}
      </div>
      <div className="rw-item-body">
        <small>{ITEM_CATEGORIES[item.category as ItemCategory] ?? "Récompense"}</small>
        <h3>{item.title}</h3>
        {item.description && <p>{item.description}</p>}
        <div className="rw-item-foot">
          <span className="rw-price">
            {nf.format(item.cost)}
            <small> pts</small>
          </span>
          <span className="rw-item-meta">{FULFILLMENTS[item.fulfillment as Fulfillment]}</span>
        </div>
        {item.state === "upcoming" && item.starts_at && <p className="rw-drop">Drop le {formatWhen(item.starts_at)}</p>}
        {item.state === "available" && item.ends_at && <p className="rw-drop">Disponible jusqu&apos;au {formatWhen(item.ends_at)}</p>}
        {children}
      </div>
    </article>
  );
}
