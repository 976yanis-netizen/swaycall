import type { AppState } from "@/lib/state";
import { cn } from "./components";

/**
 * État du copilote, en un mot. C'est la seule indication d'état de chaque surface :
 * elle dit toujours si SwayCall écoute réellement, si l'écoute est suspendue ou si rien n'est capté.
 * Le détail est dans l'infobulle, jamais dans un long message à l'écran.
 */
export type StatusTone = "idle" | "busy" | "live" | "demo" | "paused" | "warn" | "error";
export interface CopilotStatus {
  tone: StatusTone;
  label: string;
  tip: string;
  /** Action utile proposée à côté de l'état (problème de capture). */
  action?: "micPermission";
}

export function copilotStatus(state: AppState): CopilotStatus | null {
  const call = state.call;
  if (!call) return null;
  if (call.phase === "starting") return { tone: "busy", label: "Démarrage…", tip: "Connexion à l'audio et à la transcription." };
  if (call.phase === "ending") return { tone: "busy", label: "Clôture…", tip: "Enregistrement de la transcription dans ton espace." };
  if (call.phase === "ended") return { tone: "idle", label: "Désactivé", tip: "Le copilote n'écoute plus. La session est enregistrée dans ton espace." };
  if (call.phase === "error") return { tone: "error", label: "Erreur", tip: call.error ?? "Le copilote n'a pas pu démarrer." };

  if (call.paused) return { tone: "paused", label: "En pause", tip: "Rien n'est transcrit ni analysé pendant la pause. Ton rendez-vous continue normalement." };
  if (call.transcription === "demo")
    return { tone: "demo", label: "Démo", tip: "Mode démonstration : aucune conversation réelle n'est captée. Les échanges et les suggestions sont simulés." };

  const { capture, transcriptionStatus: ts } = call;
  const tabDown = capture.tab === "denied" || capture.tab === "error" || ts.prospect === "error" || ts.prospect === "stopped";
  if (call.error || tabDown)
    return { tone: "error", label: "Écoute interrompue", tip: call.error ?? "L'audio de ton interlocuteur n'est plus capté. Les suggestions sont en attente." };
  if (ts.prospect === "reconnecting") return { tone: "warn", label: "Reconnexion…", tip: "La transcription se reconnecte automatiquement." };
  if (capture.tab === "starting" || ts.prospect === "connecting") return { tone: "busy", label: "Connexion…", tip: "Connexion à l'audio de la réunion." };
  const micDown = capture.mic === "denied" || capture.mic === "error" || ts.user === "error";
  if (micDown)
    return {
      tone: "warn",
      label: "Micro non capté",
      tip: "Seule la voix de ton interlocuteur est transcrite. Autorise le micro pour transcrire aussi la tienne.",
      action: state.micPermission === "denied" || capture.mic === "denied" ? "micPermission" : undefined,
    };
  return { tone: "live", label: "En écoute", tip: "SwayCall écoute ton micro et l'audio de la réunion. Aucun audio n'est enregistré, seule la transcription." };
}

/** Point d'état + libellé court, avec infobulle. Sobre : pas de pastille colorée pleine. */
export function StatusIndicator({ status, className, tipAlign }: { status: CopilotStatus; className?: string; tipAlign?: "start" | "center" | "end" }) {
  return (
    <span className={cn("sc-status", className)} data-tone={status.tone} data-tip={status.tip} data-tip-align={tipAlign} tabIndex={0} role="status" aria-label={`${status.label}. ${status.tip}`}>
      <span className="sc-status-dot" aria-hidden="true" />
      <span className="truncate">{status.label}</span>
    </span>
  );
}
