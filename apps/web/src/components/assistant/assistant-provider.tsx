"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";

interface AssistantUi {
  open: boolean;
  expanded: boolean;
  mode: "openai" | "demo";
  setOpen: (open: boolean) => void;
  toggle: () => void;
  setExpanded: (expanded: boolean) => void;
}

const Ctx = createContext<AssistantUi | null>(null);
const OPEN_KEY = "sc:assistant-open";

export function AssistantProvider({ mode, children }: { mode: "openai" | "demo"; children: React.ReactNode }) {
  const [open, setOpenState] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    // Préférence d'interface uniquement : on rouvre le panneau s'il l'était.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (window.localStorage.getItem(OPEN_KEY) === "1" && window.matchMedia("(min-width: 1024px)").matches) setOpenState(true);
  }, []);

  const setOpen = useCallback((value: boolean) => {
    setOpenState(value);
    if (!value) setExpanded(false);
    window.localStorage.setItem(OPEN_KEY, value ? "1" : "0");
  }, []);
  const toggle = useCallback(() => setOpen(!open), [open, setOpen]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "j") {
        e.preventDefault();
        toggle();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggle]);

  const value = useMemo<AssistantUi>(
    () => ({
      open,
      expanded,
      mode,
      setOpen,
      toggle,
      setExpanded,
    }),
    [open, expanded, mode, setOpen, toggle],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAssistant() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAssistant doit être utilisé dans AssistantProvider");
  return ctx;
}
