"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

interface Live {
  count: number;
  visitors: { path: string; source: string; device: "mobile" | "ordinateur" | null; seconds: number }[];
}

const EVERY_MS = 5_000;

function since(seconds: number) {
  if (seconds < 60) return "à l'instant";
  const m = Math.floor(seconds / 60);
  return m < 60 ? `depuis ${m} min` : `depuis ${Math.floor(m / 60)} h ${String(m % 60).padStart(2, "0")}`;
}

/** Visiteurs présents en ce moment : interrogé toutes les 5 s tant que l'onglet est visible. */
export function LiveVisitors() {
  const [live, setLive] = useState<Live | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let stopped = false;
    const load = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const res = await fetch("/api/audience/en-direct", { cache: "no-store" });
        if (!res.ok) throw new Error(String(res.status));
        const data = (await res.json()) as Live;
        if (!stopped) {
          setLive(data);
          setFailed(false);
        }
      } catch {
        if (!stopped) setFailed(true);
      }
    };
    void load();
    const timer = setInterval(load, EVERY_MS);
    document.addEventListener("visibilitychange", load);
    return () => {
      stopped = true;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", load);
    };
  }, []);

  const count = live?.count ?? 0;
  return (
    <section aria-labelledby="en-direct" className="mb-6 rounded-2xl border bg-card p-5 shadow-xs">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span aria-hidden="true" className={cn("relative flex size-2.5", count === 0 && "opacity-40")}>
          {count > 0 && <span className="absolute inline-flex size-full animate-ping rounded-full bg-brand-500 opacity-60 motion-reduce:animate-none" />}
          <span className="relative inline-flex size-2.5 rounded-full bg-brand-500" />
        </span>
        <h2 id="en-direct" className="text-[15px] font-bold">
          En ce moment
        </h2>
        <p aria-live="polite" className="text-[15px] font-bold tabular-nums">
          {!live ? (failed ? "" : "…") : count === 0 ? "personne sur le site" : `${count} visiteur${count > 1 ? "s" : ""} sur le site`}
        </p>
        <span className="ml-auto text-[12.5px] text-muted-foreground">
          {failed ? "Connexion perdue, nouvel essai dans 5 s" : "Mis à jour toutes les 5 s"}
        </span>
      </div>
      {live && count > 0 && (
        <ul className="mt-3 divide-y text-[13.5px]">
          {live.visitors.map((v, i) => (
            <li key={i} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 py-2">
              <span className="font-semibold break-all">{v.path === "/" ? "Accueil" : v.path}</span>
              <span className="text-muted-foreground">
                {v.source} · {v.device === "mobile" ? "mobile" : "ordinateur"} · {since(v.seconds)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
