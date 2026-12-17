import { useCallback, useEffect, useState } from "react";
import { extensionAlive, safeChrome } from "@/lib/ext-context";

/**
 * Préférences d'affichage de l'extension (simples préférences d'interface, chrome.storage.local),
 * partagées en direct entre le prompteur, le panneau latéral et le popup.
 * Le thème garde sa propre clé (voir use-theme.ts) pour ne pas perdre le choix déjà fait.
 */
export interface Prefs {
  /** Taille de la réplique dans le prompteur. */
  textSize: "small" | "normal" | "large";
  /** Emplacement du prompteur en haut de la réunion. */
  position: "left" | "center" | "right";
  /** Les mots de la réplique apparaissent au rythme de la lecture. */
  readingGuide: boolean;
  /** La suggestion se replie d'elle-même au bout d'une minute (la barre reste). */
  autoCollapse: boolean;
  /** Désactiver le copilote quand tu quittes la réunion. */
  autoEnd: boolean;
}

export const DEFAULT_PREFS: Prefs = { textSize: "normal", position: "center", readingGuide: true, autoCollapse: true, autoEnd: true };
const KEY = "prefs";

function sanitize(v: unknown): Prefs {
  const p = (v && typeof v === "object" ? v : {}) as Partial<Prefs>;
  return {
    textSize: p.textSize === "small" || p.textSize === "large" ? p.textSize : "normal",
    position: p.position === "left" || p.position === "right" ? p.position : "center",
    readingGuide: p.readingGuide !== false,
    autoCollapse: p.autoCollapse !== false,
    autoEnd: p.autoEnd !== false,
  };
}

export function usePrefs() {
  const [prefs, setPrefs] = useState<Prefs>(DEFAULT_PREFS);
  useEffect(() => {
    void safeChrome(() => chrome.storage.local.get(KEY)).then((r) => r && setPrefs(sanitize(r[KEY])));
    if (!extensionAlive()) return;
    const onChange = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
      if (area === "local" && KEY in changes) setPrefs(sanitize(changes[KEY]!.newValue));
    };
    chrome.storage.onChanged.addListener(onChange);
    return () => {
      try {
        chrome.storage.onChanged.removeListener(onChange);
      } catch {
        /* extension rechargée */
      }
    };
  }, []);
  const update = useCallback((patch: Partial<Prefs>) => {
    setPrefs((p) => {
      const next = { ...p, ...patch };
      void safeChrome(() => chrome.storage.local.set({ [KEY]: next }));
      return next;
    });
  }, []);
  return { prefs, update };
}
