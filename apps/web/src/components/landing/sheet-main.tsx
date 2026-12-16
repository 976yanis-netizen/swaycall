"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Contenu blanc des pages publiques, posé sur le fond sombre du pied de page.
 * Pendant de `ScrollSheet` en haut : ses coins inférieurs s'arrondissent à mesure que le pied de page
 * apparaît (0 tant qu'il est hors champ, arrondi complet après ~240 px dévoilés).
 * Variable CSS écrite directement pour ne pas re-rendre à chaque scroll.
 */
export function SheetMain({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const revealed = window.innerHeight - el.getBoundingClientRect().bottom;
      const p = Math.min(1, Math.max(0, revealed / 240));
      el.style.setProperty("--sheet-end-p", p.toFixed(3));
    };
    const onFrame = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onFrame, { passive: true });
    window.addEventListener("resize", onFrame);
    return () => {
      window.removeEventListener("scroll", onFrame);
      window.removeEventListener("resize", onFrame);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <main
      ref={ref}
      className="relative z-10 bg-card pb-20 [--sheet-end-p:0] [--sheet-end-r:28px] sm:pb-28 sm:[--sheet-end-r:40px] lg:[--sheet-end-r:48px]"
      style={{
        borderBottomLeftRadius: "calc(var(--sheet-end-p) * var(--sheet-end-r))",
        borderBottomRightRadius: "calc(var(--sheet-end-p) * var(--sheet-end-r))",
      }}
    >
      {children}
    </main>
  );
}
