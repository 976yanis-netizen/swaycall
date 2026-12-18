import { ITEM_CATEGORIES, type ItemCategory } from "@swaycall/shared/rewards";
import { CATEGORY_ICON } from "./icons";

// Teintes par catégorie, toutes tirées de la palette verte de la marque (pas de couleurs « gaming »).
const TONES: Record<ItemCategory, string> = {
  abonnement: "rw-tone-a",
  minutes: "rw-tone-b",
  reduction: "rw-tone-c",
  acces: "rw-tone-d",
  fondateur: "rw-tone-e",
  ressource: "rw-tone-b",
  coaching: "rw-tone-c",
  physique: "rw-tone-a",
  edition: "rw-tone-e",
};

/** Visuel d'une récompense : l'image importée, sinon une composition à partir de la catégorie. */
export function ItemVisual({ category, image, title, className = "" }: { category: string; image: string | null; title: string; className?: string }) {
  const cat = (category in ITEM_CATEGORIES ? category : "edition") as ItemCategory;
  if (image) {
    return (
      <div className={"rw-visual " + className}>
        {/* Image servie par l'espace de stockage public : pas d'optimisation Next nécessaire. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={image} alt={title} loading="lazy" />
      </div>
    );
  }
  const Icon = CATEGORY_ICON[cat];
  return (
    <div className={"rw-visual rw-visual-art " + TONES[cat] + " " + className} aria-hidden="true">
      <span className="rw-visual-ring" />
      <span className="rw-visual-ring rw-visual-ring-2" />
      <span className="rw-visual-icon">
        <Icon strokeWidth={1.6} />
      </span>
    </div>
  );
}
