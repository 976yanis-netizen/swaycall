import { cn } from "@/lib/utils";

/** Monogramme SwayCall inspiré de la landing (deux traits obliques en "S"). Provisoire : remplace par le SVG officiel. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className={cn("size-7 shrink-0 text-foreground", className)}>
      <path d="M27 6h29L42.5 30H13.5Z" fill="currentColor" />
      <path d="M21.5 34h29L37 58H8Z" fill="var(--brand-500)" />
      <path d="M13.5 30h29l-5.5 4H8Z" fill="currentColor" opacity="0.18" />
    </svg>
  );
}

/** `onDark` : version claire du logo, pour la barre latérale noire. */
export function Logo({ className, collapsed = false, onDark = false }: { className?: string; collapsed?: boolean; onDark?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark className={onDark ? "text-white" : undefined} />
      {!collapsed && (
        <span className={cn("text-[17px] font-extrabold tracking-[-0.03em]", onDark ? "text-white" : "text-foreground")}>SwayCall</span>
      )}
    </span>
  );
}
