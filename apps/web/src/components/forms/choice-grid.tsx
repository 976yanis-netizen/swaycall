"use client";

import { Check, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Choix unique au clavier (flèches). La carte choisie passe en vert sombre, comme les tuiles phares de l'accueil.
 * `clearable` : recliquer sur le choix le retire, pour les questions facultatives.
 */
export function ChoiceGrid({
  name,
  options,
  value,
  onChange,
  variant,
  clearable = false,
}: {
  name: string;
  options: { value: string; label: string; icon: LucideIcon }[];
  value: string | null;
  onChange: (v: string) => void;
  variant: "tile" | "row";
  clearable?: boolean;
}) {
  return (
    // Les colonnes suivent la largeur du bloc : dans l'espace privé, l'assistant ouvert réduit la place.
    <div className="@container">
      <div role="radiogroup" aria-label={name} className={cn("grid gap-2.5", variant === "tile" ? "grid-cols-2 @md:grid-cols-3" : "@md:grid-cols-2")}>
        {options.map((o, i) => {
          const checked = value === o.value;
          const Icon = o.icon;
          return (
            <button
              key={o.value}
              type="button"
              role="radio"
              aria-checked={checked}
              tabIndex={checked || (!value && i === 0) ? 0 : -1}
              onClick={() => onChange(clearable && checked ? "" : o.value)}
              onKeyDown={(e) => {
                if (["ArrowDown", "ArrowRight", "ArrowUp", "ArrowLeft"].includes(e.key)) {
                  e.preventDefault();
                  const delta = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : -1;
                  const nextOpt = options[(i + delta + options.length) % options.length]!;
                  onChange(nextOpt.value);
                  const siblings = e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>("button[role='radio']");
                  siblings?.[(i + delta + options.length) % options.length]?.focus();
                }
              }}
              className={cn(
                "group relative flex rounded-2xl border bg-card text-left outline-none transition-all duration-200 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                variant === "tile" ? "h-[118px] flex-col justify-between p-4" : "min-h-[68px] items-center gap-3.5 px-4 py-3 pr-11",
                checked
                  ? "border-brand-900 bg-brand-900 text-white shadow-[0_14px_30px_-12px_rgb(12_58_43/0.55)]"
                  : "hover:-translate-y-px hover:border-brand-300 hover:shadow-[0_10px_24px_-14px_rgb(12_58_43/0.35)]",
              )}
            >
              <span
                className={cn(
                  "grid size-9 shrink-0 place-items-center rounded-xl transition-colors",
                  checked ? "bg-white/10 text-brand-300" : "bg-brand-50 text-brand-700 group-hover:bg-brand-100",
                )}
              >
                <Icon className="size-[18px]" />
              </span>
              <span className="text-[14.5px] leading-snug font-bold tracking-[-0.01em]">{o.label}</span>
              <span
                className={cn(
                  "absolute grid size-5 place-items-center rounded-full transition-all",
                  variant === "tile" ? "top-3.5 right-3.5" : "top-1/2 right-4 -translate-y-1/2",
                  checked ? "scale-100 bg-brand-400 text-brand-900" : "scale-90 border border-input",
                )}
              >
                {checked && <Check className="size-3" strokeWidth={3} />}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
