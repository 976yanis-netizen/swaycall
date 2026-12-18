"use client";

import Counter from "@/components/reactbits/Counter";

/** Solde animé (compteur React Bits déjà utilisé sur le site). */
export function Balance({ value }: { value: number }) {
  return (
    <div className="rw-balance" aria-label={`${value} points`}>
      <Counter value={value} fontSize="clamp(48px, 7vw, 76px)" />
      <small>points</small>
    </div>
  );
}
