import { useCallback, useEffect, useState } from "react";
import { extensionAlive, safeChrome } from "@/lib/ext-context";

/**
 * Thème de l'extension (clair par défaut, sombre au choix). Simple préférence d'interface,
 * gardée dans chrome.storage.local et partagée entre l'overlay et le panneau latéral.
 */
export type Theme = "light" | "dark";
const KEY = "theme";

export function useTheme() {
  const [theme, setTheme] = useState<Theme>("light");
  useEffect(() => {
    void safeChrome(() => chrome.storage.local.get(KEY)).then((r) => r?.[KEY] === "dark" && setTheme("dark"));
    if (!extensionAlive()) return;
    const onChange = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
      if (area === "local" && KEY in changes) setTheme(changes[KEY]!.newValue === "dark" ? "dark" : "light");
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
  const toggle = useCallback(() => {
    setTheme((t) => {
      const next: Theme = t === "dark" ? "light" : "dark";
      void safeChrome(() => chrome.storage.local.set({ [KEY]: next }));
      return next;
    });
  }, []);
  const set = useCallback((next: Theme) => {
    setTheme(next);
    void safeChrome(() => chrome.storage.local.set({ [KEY]: next }));
  }, []);
  return { theme, toggle, set };
}
