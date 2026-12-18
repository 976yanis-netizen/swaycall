"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

// 10 s : assez court pour le bloc « En direct », sans charge notable (page réservée à l'administratrice).
const EVERY_MS = 10_000;

/** Recharge les chiffres toutes les 10 s, seulement quand l'onglet est visible, et dès qu'on y revient. */
export function AutoRefresh({ updatedAt }: { updatedAt: string }) {
  const router = useRouter();
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    const timer = setInterval(refresh, EVERY_MS);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [router]);
  return <span className="text-[12.5px] whitespace-nowrap text-muted-foreground tabular-nums">Mis à jour à {updatedAt}</span>;
}
