import type { LucideIcon } from "lucide-react";
import { SoonBadge } from "@/components/app/page";

/** Fonctionnalités à venir : une seule mention « Bientôt disponible » pour tout le bloc, sans donnée ni bouton. */
export function FutureFeatures({
  title,
  description,
  items,
}: {
  title: string;
  description: string;
  items: { icon: LucideIcon; title: string; description: string }[];
}) {
  return (
    <section className="rounded-2xl border bg-card p-6 shadow-xs @3xl:p-8">
      <SoonBadge />
      <h2 className="mt-3 text-[21px] font-bold tracking-[-0.025em]">{title}</h2>
      <p className="mt-1 max-w-2xl text-[15px] leading-relaxed text-muted-foreground">{description}</p>
      <ul className="mt-6 grid gap-x-10 gap-y-6 border-t pt-6 @2xl:grid-cols-2">
        {items.map(({ icon: Icon, ...item }) => (
          <li key={item.title} className="flex gap-3.5">
            <Icon className="mt-0.5 size-5 shrink-0 text-brand-700" aria-hidden="true" />
            <div>
              <h3 className="text-[15px] font-bold">{item.title}</h3>
              <p className="mt-0.5 text-[14px] leading-relaxed text-muted-foreground">{item.description}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
