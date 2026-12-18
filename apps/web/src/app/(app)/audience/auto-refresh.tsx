"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

// 5 s : un visiteur apparaît dans « En direct » quelques secondes après son arrivée (page réservée à l'administratrice).
const EVERY_MS = 5_000;

/** Recharge les chiffres toutes les 5 s, seulement quand l'onglet est visible, et dès qu'on y revient. */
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
