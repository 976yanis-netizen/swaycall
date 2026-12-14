"use client";

import { CheckCircle2, ChevronDown, Download, Link2, Loader2, Puzzle } from "lucide-react";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useExtensionPresence } from "./use-extension";

/** Statut, installation et association de l'extension. Utilisé dans l'onboarding et la page Extension. */
export function ExtensionSetup({ storeUrl, compact = false }: { storeUrl: string; compact?: boolean }) {
  const { presence, requestConnect } = useExtensionPresence();
  const [showDev, setShowDev] = useState(false);

  const status =
    presence.state === "checking"
      ? { tone: "muted", label: "Recherche de l'extension…" }
      : presence.state === "absent"
        ? { tone: "muted", label: "Extension non détectée dans ce navigateur" }
        : presence.connected
          ? { tone: "success", label: "Extension installée et connectée à ton compte" }
          : { tone: "brand", label: "Extension installée, pas encore connectée" };

  return (
    <div className="grid gap-4">
      <div
        className={cn(
          "flex items-center gap-3 rounded-xl border px-4 py-3 text-[13.5px] font-semibold",
          status.tone === "success" && "border-success/25 bg-success/5 text-success",
          status.tone === "brand" && "border-brand-200 bg-brand-50 text-brand-800",
          status.tone === "muted" && "bg-secondary/60 text-muted-foreground",
        )}
        role="status"
      >
        {presence.state === "checking" ? (
          <Loader2 className="size-4 animate-spin" />
        ) : presence.state === "present" && presence.connected ? (
          <CheckCircle2 className="size-4" />
        ) : (
          <Puzzle className="size-4" />
        )}
        <span className="flex-1">{status.label}</span>
        {presence.state === "present" && <span className="text-xs font-medium opacity-70">v{presence.version}</span>}
      </div>

      <div className="flex flex-wrap gap-2">
        {presence.state === "present" && !presence.connected && (
          <Button onClick={requestConnect}>
            <Link2 /> Connecter l&apos;extension à mon compte
          </Button>
        )}
        {presence.state === "absent" && storeUrl && (
          <Button asChild>
            <a href={storeUrl} target="_blank" rel="noreferrer">
              <Download /> Installer depuis le Chrome Web Store
            </a>
          </Button>
        )}
        {presence.state === "absent" && !storeUrl && (
          <Button variant="outline" onClick={() => setShowDev((v) => !v)} aria-expanded={showDev}>
            <Download /> Installer la version de développement
            <ChevronDown className={cn("transition-transform", showDev && "rotate-180")} />
          </Button>
        )}
      </div>

      {presence.state === "absent" && !storeUrl && (showDev || !compact) && (
        <div className={cn("rounded-xl border bg-card p-4 text-[13.5px] leading-relaxed", !showDev && compact && "hidden")}>
          <p className="font-semibold">L&apos;extension n&apos;est pas encore publiée sur le Chrome Web Store.</p>
          <p className="mt-1 text-muted-foreground">Pendant la bêta, installe la version de développement :</p>
          <ol className="mt-3 list-decimal space-y-1.5 pl-5 text-muted-foreground">
            <li>
              Récupère le dossier de l&apos;extension compilée (<code className="rounded bg-secondary px-1 py-0.5 text-[12px]">apps/extension/.output/chrome-mv3</code>) ou l&apos;archive fournie par l&apos;équipe.
            </li>
            <li>
              Ouvre <code className="rounded bg-secondary px-1 py-0.5 text-[12px]">chrome://extensions</code> et active le <strong>Mode développeur</strong>.
            </li>
            <li>
              Clique sur <strong>Charger l&apos;extension non empaquetée</strong> et sélectionne ce dossier.
            </li>
            <li>Reviens sur cette page : l&apos;extension sera détectée et tu pourras la connecter.</li>
          </ol>
        </div>
      )}
    </div>
  );
}
