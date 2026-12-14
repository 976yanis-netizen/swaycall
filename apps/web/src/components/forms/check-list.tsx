"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

/** Liste de cases à cocher stylée pour associer des éléments (offres, sources…). */
export function CheckList({
  items,
  selected,
  onChange,
  empty,
  label,
}: {
  items: { id: string; label: string; hint?: string | null }[];
  selected: string[];
  onChange: (ids: string[]) => void;
  empty: React.ReactNode;
  label: string;
}) {
  if (items.length === 0) return <p className="text-[13.5px] text-muted-foreground">{empty}</p>;
  return (
    <ul className="grid gap-2 sm:grid-cols-2" aria-label={label}>
      {items.map((item) => {
        const checked = selected.includes(item.id);
        return (
          <li key={item.id}>
            <button
              type="button"
              role="checkbox"
              aria-checked={checked}
              onClick={() => onChange(checked ? selected.filter((s) => s !== item.id) : [...selected, item.id])}
              className={cn(
                "flex w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left transition-colors outline-none hover:border-brand-300 focus-visible:ring-2 focus-visible:ring-ring",
                checked && "border-brand-400 bg-brand-50/60",
              )}
            >
              <span className={cn("grid size-[18px] shrink-0 place-items-center rounded-[5px] border", checked ? "border-brand-600 bg-brand-600 text-white" : "border-input bg-card")}>
                {checked && <Check className="size-3" strokeWidth={3} />}
              </span>
              <span className="min-w-0">
                <span className="block truncate text-[13.5px] font-semibold">{item.label}</span>
                {item.hint && <span className="block truncate text-[12px] text-muted-foreground">{item.hint}</span>}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
