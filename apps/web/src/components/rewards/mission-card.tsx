import { Check, Clock3, Repeat, RotateCcw } from "lucide-react";
import type { RewardsMission } from "@/lib/server/rewards/core";
import type { MissionStatus } from "@/lib/server/rewards/queries";
import { MissionGlyph } from "./icons";
import { CADENCE, VALIDATION, formatDay, pts } from "./labels";

const STATE_LABEL: Record<MissionStatus["state"], string> = {
  todo: "À faire",
  pending: "En vérification",
  done: "Validée",
  rejected: "À refaire",
};

/** Carte de mission. Sans `status` : version vitrine ; avec : état du membre et zone d'action (`children`). */
export function MissionCard({
  mission,
  status,
  points,
  children,
}: {
  mission: RewardsMission;
  status?: MissionStatus;
  points?: number;
  children?: React.ReactNode;
}) {
  const shown = points ?? mission.points;
  return (
    <article className="rw-mission" data-state={status?.state}>
      <header>
        <span className="rw-mission-icon">
          <MissionGlyph name={mission.icon} className="size-5" />
        </span>
        <span className="rw-points">+{pts(shown)}</span>
      </header>
      <h3>{mission.title}</h3>
      {mission.description && <p>{mission.description}</p>}
      <div className="rw-tags">
        <span>
          <Repeat className="size-3.5" />
          {CADENCE[mission.cadence]}
        </span>
        <span>{VALIDATION[mission.validation]}</span>
        {mission.ends_at && (
          <span>
            <Clock3 className="size-3.5" />
            Jusqu&apos;au {formatDay(mission.ends_at)}
          </span>
        )}
        {points !== undefined && points > mission.points && <span className="rw-tag-boost">Événement en cours</span>}
      </div>
      {status && (
        <div className="rw-mission-status" data-state={status.state}>
          {status.state === "done" ? <Check className="size-4" /> : status.state === "pending" ? <Clock3 className="size-4" /> : status.state === "rejected" ? <RotateCcw className="size-4" /> : null}
          {STATE_LABEL[status.state]}
          {mission.cadence === "repeatable" && status.count > 0 && <small>· déjà {status.count} fois</small>}
          {mission.cadence === "weekly" && status.state === "done" && <small>· revient lundi</small>}
        </div>
      )}
      {status?.note && <p className="rw-note">Retour de l&apos;équipe : {status.note}</p>}
      {children}
    </article>
  );
}
