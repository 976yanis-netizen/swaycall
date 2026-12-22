"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { markProductTourSeen } from "@/lib/actions/product-tour";

// Chargée seulement quand la visite s'ouvre : elle ne pèse pas sur les autres visites de l'espace.
const ProductTour = dynamic(() => import("./product-tour").then((m) => m.ProductTour), { ssr: false });

/** Laisse le tableau de bord se poser avant d'ouvrir la fenêtre par-dessus. */
const AUTO_START_DELAY_MS = 650;

const ProductTourContext = createContext<{ start: () => void } | null>(null);

export function useProductTour() {
  const ctx = useContext(ProductTourContext);
  if (!ctx) throw new Error("useProductTour doit être utilisé dans ProductTourProvider");
  return ctx;
}

/** Enregistrement silencieux : un échec réseau ne doit pas gêner la visite (elle sera seulement reproposée). */
const remember = () => void markProductTourSeen().catch(() => undefined);

export function ProductTourProvider({
  autoStart,
  firstName,
  extension,
  children,
}: {
  /** Vrai tant que la visite n'a jamais été présentée à ce compte. */
  autoStart: boolean;
  firstName: string | null;
  extension: boolean | null;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  // Numéro de lancement : chaque relance repart du premier écran. 0 = jamais ouverte, rien n'est chargé.
  const [run, setRun] = useState(0);
  const autoStarted = useRef(false);

  const start = useCallback(() => {
    autoStarted.current = true;
    setRun((r) => r + 1);
    setOpen(true);
    remember();
  }, []);

  useEffect(() => {
    if (!autoStart || autoStarted.current || pathname !== "/accueil") return;
    const timer = setTimeout(start, AUTO_START_DELAY_MS);
    return () => clearTimeout(timer);
  }, [autoStart, pathname, start]);

  const value = useMemo(() => ({ start }), [start]);

  return (
    <ProductTourContext.Provider value={value}>
      {children}
      {run > 0 && <ProductTour key={run} open={open} onClose={() => setOpen(false)} firstName={firstName} extension={extension} />}
    </ProductTourContext.Provider>
  );
}
