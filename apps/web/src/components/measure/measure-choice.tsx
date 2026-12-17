"use client";

import { useSyncExternalStore } from "react";
import { Button } from "@/components/ui/button";
import { MEASURE_OPT_OUT_KEY } from "./site-measure";

const CHANGED = "sc-mesure";
const subscribe = (cb: () => void) => {
  window.addEventListener(CHANGED, cb);
  return () => window.removeEventListener(CHANGED, cb);
};
const read = () => {
  try {
    return localStorage.getItem(MEASURE_OPT_OUT_KEY) === "1";
  } catch {
    return false;
  }
};

/** Refuser (ou réactiver) la mesure d'audience dans ce navigateur. */
export function MeasureChoice() {
  const refused = useSyncExternalStore(subscribe, read, () => false);
  const toggle = () => {
    try {
      if (refused) localStorage.removeItem(MEASURE_OPT_OUT_KEY);
      else localStorage.setItem(MEASURE_OPT_OUT_KEY, "1");
    } catch {
      // Stockage bloqué par le navigateur : l'état affiché reste inchangé.
    }
    window.dispatchEvent(new Event(CHANGED));
  };
  return (
    <div className="mt-4 flex flex-wrap items-center gap-3">
      <Button type="button" variant="outline" onClick={toggle}>
        {refused ? "Réactiver la mesure" : "Ne pas mesurer mes visites"}
      </Button>
      <span role="status" className="text-[13.5px]">
        {refused ? "Tes visites ne sont pas comptées dans ce navigateur." : ""}
      </span>
    </div>
  );
}
