"use client";

import Link from "next/link";
import { useEffect, useRef, useState, useTransition } from "react";
import { BookOpen, CheckCircle2, ClipboardList, Loader2, Lock, Package, Sparkles, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { LogoMark } from "@/components/brand/logo";
import { CopilotOrb } from "@/components/brand/copilot-orb";
import { authorizeExtension } from "@/lib/actions/extension";

type Phase = "consent" | "sending" | "done" | "error";

export function ConnectExtension({
  challenge,
  state,
  extensionId,
  account,
}: {
  challenge: string;
  state: string;
  extensionId: string;
  account: { email: string; firstName: string | null };
}) {
  const [phase, setPhase] = useState<Phase>(challenge && state && extensionId ? "consent" : "error");
  const [error, setError] = useState<string | null>(challenge && state && extensionId ? null : "Ce lien d'association est incomplet. Relance la connexion depuis l'extension SwayCall.");
  const [pending, start] = useTransition();
  const timeout = useRef<number | null>(null);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.source !== window || event.origin !== window.location.origin) return;
      const data = event.data as { source?: string; type?: string; ok?: boolean; message?: string };
      if (data?.source !== "swaycall-extension" || data.type !== "AUTH_RESULT") return;
      if (timeout.current) window.clearTimeout(timeout.current);
      if (data.ok) setPhase("done");
      else {
        setPhase("error");
        setError(data.message ?? "L'association a échoué. Réessaie depuis l'extension.");
      }
    };
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  const approve = () =>
    start(async () => {
      const r = await authorizeExtension({ challenge, extensionId });
      if (!r.ok) {
        setPhase("error");
        setError(r.error);
        return;
      }
      setPhase("sending");
      // Transmis au script de contenu de l'extension (même origine uniquement).
      window.postMessage({ source: "swaycall-app", type: "AUTH_CODE", code: r.data!.code, state }, window.location.origin);
      timeout.current = window.setTimeout(() => {
        setPhase("error");
        setError("L'extension n'a pas répondu. Vérifie qu'elle est bien installée et active, puis relance la connexion depuis l'extension.");
      }, 8000);
    });

  return (
    <div className="mx-auto max-w-md rounded-3xl border bg-card p-8 text-center shadow-md">
      <div className="flex items-center justify-center gap-3">
        <LogoMark className="size-11" />
        <span className="h-px w-8 bg-border" />
        <CopilotOrb size={44} state={phase === "done" ? "live" : "ready"} />
      </div>

      {phase === "consent" && (
        <>
          <h1 className="mt-6 text-[22px] font-extrabold tracking-tight">Connecter l&apos;extension Chrome</h1>
          <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground">
            L&apos;extension SwayCall pourra accéder à ton espace <strong className="text-foreground">{account.email}</strong> pour t&apos;assister pendant tes appels.
          </p>
          <ul className="mt-6 grid gap-2.5 text-left text-[13.5px]">
            {[
              { icon: Sparkles, text: "Lire tes profils de copilote" },
              { icon: Package, text: "Lire tes offres" },
              { icon: ClipboardList, text: "Lire tes préparations d'appel" },
              { icon: BookOpen, text: "Enregistrer tes appels, transcriptions et suggestions" },
            ].map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 rounded-xl bg-secondary/60 px-3.5 py-2.5 font-medium">
                <Icon className="size-4 text-brand-600" /> {text}
              </li>
            ))}
          </ul>
          <p className="mt-4 flex items-center justify-center gap-1.5 text-[12.5px] text-muted-foreground">
            <Lock className="size-3.5" /> Révocable à tout moment depuis tes paramètres.
          </p>
          <div className="mt-6 grid gap-2">
            <Button size="lg" className="h-11 font-semibold" onClick={approve} disabled={pending}>
              {pending && <Loader2 className="animate-spin" />}
              Autoriser l&apos;extension
            </Button>
            <Button asChild variant="ghost">
              <Link href="/accueil">Annuler</Link>
            </Button>
          </div>
        </>
      )}

      {phase === "sending" && (
        <div className="mt-8 flex flex-col items-center gap-3 text-[14px] text-muted-foreground">
          <Loader2 className="size-6 animate-spin text-brand-600" />
          Connexion de l&apos;extension…
        </div>
      )}

      {phase === "done" && (
        <div className="mt-6">
          <CheckCircle2 className="mx-auto size-8 text-success" />
          <h1 className="mt-3 text-[22px] font-extrabold tracking-tight">C&apos;est connecté{account.firstName ? `, ${account.firstName}` : ""} !</h1>
          <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground">
            Ouvre un appel Google Meet et clique sur l&apos;icône SwayCall pour lancer ton copilote. Tu peux fermer cet onglet.
          </p>
          <Button asChild variant="outline" className="mt-6">
            <Link href="/accueil">Retour à mon espace</Link>
          </Button>
        </div>
      )}

      {phase === "error" && (
        <div className="mt-6">
          <XCircle className="mx-auto size-8 text-destructive" />
          <h1 className="mt-3 text-[20px] font-extrabold tracking-tight">Association impossible</h1>
          <p className="mt-2 text-[14px] leading-relaxed text-muted-foreground">{error}</p>
          <Button asChild variant="outline" className="mt-6">
            <Link href="/extension">Voir l&apos;aide à l&apos;installation</Link>
          </Button>
        </div>
      )}
    </div>
  );
}
