"use client";

import { useEffect, useRef, useState } from "react";
import type { ActionResult } from "@/lib/server/action-result";

export type AutosaveStatus = "idle" | "dirty" | "saving" | "saved" | "error";

/**
 * Sauvegarde automatique (anti-rebond) d'un formulaire.
 * Ne sauvegarde que si les valeurs ont changé depuis la dernière sauvegarde réussie.
 */
export function useAutosave<T>(values: T, save: (values: T) => Promise<ActionResult>, { delay = 900, enabled = true } = {}) {
  const [status, setStatus] = useState<AutosaveStatus>("idle");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const lastSaved = useRef(JSON.stringify(values));
  const saveRef = useRef(save);
  const inflight = useRef<Promise<unknown> | null>(null);

  useEffect(() => {
    saveRef.current = save;
  }, [save]);

  const serialized = JSON.stringify(values);

  useEffect(() => {
    if (!enabled || serialized === lastSaved.current) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStatus("dirty");
    const t = window.setTimeout(async () => {
      setStatus("saving");
      const snapshot = serialized;
      const p = saveRef.current(JSON.parse(snapshot) as T);
      inflight.current = p;
      const result = await p;
      if (inflight.current !== p) return;
      if (result.ok) {
        lastSaved.current = snapshot;
        setFieldErrors({});
        setStatus("saved");
      } else {
        setFieldErrors(result.fieldErrors ?? {});
        setStatus("error");
      }
    }, delay);
    return () => window.clearTimeout(t);
  }, [serialized, delay, enabled]);

  // Prévient la perte de données si l'utilisateur quitte pendant une sauvegarde.
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (status === "dirty" || status === "saving") e.preventDefault();
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [status]);

  return { status, fieldErrors };
}
