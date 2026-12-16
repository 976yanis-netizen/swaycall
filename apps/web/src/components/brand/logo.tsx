import { LOGO_VIEWBOX, MARK_BOTTOM, MARK_TOP, MARK_VIEWBOX, WORDMARK } from "@swaycall/shared";
import { cn } from "@/lib/utils";

/** Symbole officiel SwayCall : bulle (couleur du texte, `currentColor`) + trait vert de marque. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox={MARK_VIEWBOX} aria-hidden="true" className={cn("size-7 shrink-0 text-foreground", className)}>
      <path fillRule="evenodd" fill="currentColor" transform={MARK_TOP.transform} d={MARK_TOP.d} />
      <path fillRule="evenodd" fill="var(--brand-500)" transform={MARK_BOTTOM.transform} d={MARK_BOTTOM.d} />
    </svg>
  );
}

/**
 * Logo complet officiel (symbole + mot), dessiné en SVG pour rester net à toutes les tailles.
 * `collapsed` : symbole seul. `onDark` : version « fond sombre » (bulle et mot en blanc, trait vert).
 * La hauteur se règle avec `className` (h-*), la largeur suit.
 */
export function Logo({ className, collapsed = false, onDark = false }: { className?: string; collapsed?: boolean; onDark?: boolean }) {
  const tone = onDark ? "text-white" : "text-foreground";
  if (collapsed) return <LogoMark className={cn(tone, className)} />;
  return (
    <svg role="img" aria-label="SwayCall" viewBox={LOGO_VIEWBOX} className={cn("h-[26px] w-auto shrink-0", tone, className)}>
      <path fillRule="evenodd" fill="currentColor" transform={MARK_TOP.transform} d={MARK_TOP.d} />
      <path fillRule="evenodd" fill="var(--brand-500)" transform={MARK_BOTTOM.transform} d={MARK_BOTTOM.d} />
      <path fillRule="evenodd" fill="currentColor" transform={WORDMARK.transform} d={WORDMARK.d} />
    </svg>
  );
}
