"use client";

import { AlertCircle, Check, Loader2 } from "lucide-react";
import type { AutosaveStatus } from "./use-autosave";

export function AutosaveIndicator({ status }: { status: AutosaveStatus }) {
  return (
    <span aria-live="polite" className="inline-flex h-8 items-center gap-1.5 text-[12.5px] font-semibold text-muted-foreground">
      {status === "saving" || status === "dirty" ? (
        <>
          <Loader2 className="size-3.5 animate-spin" /> Enregistrement…
        </>
      ) : status === "saved" ? (
        <>
          <Check className="size-3.5 text-success" /> Enregistré
        </>
      ) : status === "error" ? (
        <span className="inline-flex items-center gap-1.5 text-destructive">
          <AlertCircle className="size-3.5" /> Non enregistré, vérifie les champs
        </span>
      ) : (
        <>
          <Check className="size-3.5" /> Sauvegarde automatique
        </>
      )}
    </span>
  );
}
