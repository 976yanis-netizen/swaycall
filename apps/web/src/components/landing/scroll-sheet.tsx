"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Feuille blanche qui recouvre le bas du hero : ses coins supérieurs s'arrondissent
 * au fil du défilement (0 en haut de page, arrondi complet après ~280 px).
 * On écrit une variable CSS plutôt qu'un état React pour ne pas re-rendre à chaque scroll.
 */
export function ScrollSheet({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const p = Math.min(1, Math.max(0, window.scrollY / 280));
      el.style.setProperty("--sheet-p", p.toFixed(3));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <div
      ref={ref}
      className="relative z-10 -mt-7 bg-card [--sheet-p:0] [--sheet-r:28px] sm:-mt-9 sm:[--sheet-r:40px] lg:-mt-12 lg:[--sheet-r:48px]"
      style={{ borderTopLeftRadius: "calc(var(--sheet-p) * var(--sheet-r))", borderTopRightRadius: "calc(var(--sheet-p) * var(--sheet-r))" }}
    >
      {children}
    </div>
  );
}
