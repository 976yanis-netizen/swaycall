"use client";

import { useAssistant } from "@/components/assistant/assistant-provider";
import { cn } from "@/lib/utils";

/**
 * Panneau de contenu principal : masqué (mais conservé) quand l'assistant est agrandi.
 * `relative` : les éléments en position absolue (ex. le select natif caché des listes déroulantes) restent
 * dans le panneau ; sinon ils allongeaient la page entière et tout le cadre défilait.
 */
export function MainPanel({ children }: { children: React.ReactNode }) {
  const { open, expanded } = useAssistant();
  return (
    <div
      className={cn(
        "sc-scroll @container relative min-w-0 flex-1 overflow-y-auto rounded-xl bg-background [--background:var(--canvas)] shadow-[0_0_0_1px_rgb(0_0_0/0.08)]",
        open && expanded && "lg:hidden",
      )}
    >
      {children}
    </div>
  );
}
