"use client";

import { useEffect, useState } from "react";
import { formatCountdown } from "./home-rules";

/** Temps restant avant un rendez-vous, rafraîchi chaque minute tant que la page reste ouverte. */
export function Countdown({ start, end, initial }: { start: string; end: string; initial: string }) {
  const [label, setLabel] = useState(initial);
  useEffect(() => {
    const tick = () => setLabel(formatCountdown(start, end, new Date()));
    tick();
    const id = window.setInterval(tick, 30_000);
    return () => window.clearInterval(id);
  }, [start, end]);
  return <span suppressHydrationWarning>{label}</span>;
}
