import { useCallback, useEffect, useState } from "react";

/**
 * Thème de l'extension (clair par défaut, sombre au choix). Simple préférence d'interface,
 * gardée dans chrome.storage.local et partagée entre l'overlay et le panneau latéral.
 */
export type Theme = "light" | "dark";
const KEY = "theme";

export function useTheme() {
  const [theme, setTheme] = useState<Theme>("light");
  useEffect(() => {
    void chrome.storage.local.get(KEY).then((r) => r[KEY] === "dark" && setTheme("dark"));
    const onChange = (changes: Record<string, chrome.storage.StorageChange>, area: string) => {
      if (area === "local" && KEY in changes) setTheme(changes[KEY]!.newValue === "dark" ? "dark" : "light");
    };
    chrome.storage.onChanged.addListener(onChange);
    return () => chrome.storage.onChanged.removeListener(onChange);
  }, []);
  const toggle = useCallback(() => {
    setTheme((t) => {
      const next: Theme = t === "dark" ? "light" : "dark";
      void chrome.storage.local.set({ [KEY]: next });
      return next;
    });
  }, []);
  return { theme, toggle };
}
