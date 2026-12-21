import { CheckCircle2, ChevronDown, Clock3, ExternalLink, Gift, RotateCcw } from "lucide-react";
import type { ItemCategory } from "@swaycall/shared/rewards";
import type { RewardsMission } from "@/lib/server/rewards/core";
import type { MissionStatus, ShopItem } from "@/lib/server/rewards/queries";
import { CATEGORY_ICON, MissionGlyph } from "./icons";
import { MissionForm } from "./forms";
import { formatWhen, pts } from "./labels";

export function More({ title, children, id, open = false }: { title: string; children: React.ReactNode; id?: string; open?: boolean }) {
  return (
    <details className="rw-more" id={id} open={open || undefined}>
      <summary>{title}<ChevronDown size={17} aria-hidden="true" /></summary>
      <div className="rw-more-content">{children}</div>
    </details>
  );
}

export function ActionRow({ mission, points, status }: { mission: RewardsMission; points: number; status: MissionStatus }) {
  const canAct = status.state === "todo" || status.state === "rejected";
  const heading = (
    <>
      <span className="rw-simple-icon"><MissionGlyph name={mission.icon} className="size-5" /></span>
      <span className="rw-action-copy">
        <strong>{mission.title}</strong>
        <span>{mission.description}</span>
        {status.note && <span className="rw-action-note">Retour de l&apos;équipe : {status.note}</span>}
      </span>
      <span className="rw-action-meta">
        <span className="rw-simple-points">+{pts(points)}</span>
        {status.state === "done" ? <span className="rw-action-status" data-tone="ok"><CheckCircle2 size={15} />{mission.cadence === "weekly" ? "Fait cette semaine" : "Validée"}</span>
          : status.state === "pending" ? <span className="rw-action-status" data-tone="wait"><Clock3 size={15} />En vérification</span>
            : <span className="rw-action-status">{status.state === "rejected" ? <><RotateCcw size={14} />Réessayer</> : mission.validation === "form" ? "Répondre" : "Participer"}<ChevronDown size={15} aria-hidden="true" /></span>}
      </span>
    </>
  );
  if (!canAct) return <div id={mission.slug} className="rw-action-row">{heading}</div>;
  return (
    <details id={mission.slug} className="rw-action-details" open={status.state === "rejected" || undefined}>
      <summary className="rw-action-row">{heading}</summary>
      <div className="rw-action-form">
        {(mission.cadence === "weekly" || mission.cadence === "repeatable" || mission.ends_at || mission.validation === "manual") && (
          <p className="rw-subtle">
            {mission.cadence === "weekly" && "Une fois par semaine. "}
            {mission.cadence === "repeatable" && "Action répétable. "}
            {mission.ends_at && `Disponible jusqu’au ${formatWhen(mission.ends_at)}. `}
            {mission.validation === "manual" && "Les points sont crédités après vérification par l’équipe."}
          </p>
        )}
        {mission.action_url && <a className="rw-inline-link" href={mission.action_url} target="_blank" rel="noopener noreferrer">{mission.action_label || "Ouvrir"}<ExternalLink size={14} /></a>}
        <MissionForm missionId={mission.id} validation={mission.validation} proof={mission.proof} questions={(mission.questions as {label: string; options: string[]}[]) ?? []} />
      </div>
    </details>
  );
}

const FULFILL_NOTE: Record<string, string> = {
  launch: "Utilisable au lancement",
  access: "Invitation à la bêta",
  digital: "Livraison numérique",
  manual: "Remis par l’équipe",
  shipping: "Envoi postal",
};

export function BenefitCard({ item, children }: { item: ShopItem; children?: React.ReactNode }) {
  const Icon = CATEGORY_ICON[item.category as ItemCategory] ?? Gift;
  return (
    <article className="rw-benefit" data-state={item.state}>
      <div className="rw-benefit-top">
        <div className="rw-simple-icon rw-benefit-icon">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {item.imageUrl ? <img src={item.imageUrl} alt="" loading="lazy" /> : <Icon size={23} strokeWidth={1.7} aria-hidden="true" />}
        </div>
        <strong className="rw-simple-points">{pts(item.cost)}</strong>
      </div>
      <h3>{item.title}</h3>
      {item.description && <p>{item.description}</p>}
      <div className="rw-benefit-footer">
        <span>{item.state === "upcoming" && item.starts_at ? `Disponible le ${formatWhen(item.starts_at)}` : item.state === "ended" ? "Terminé" : item.state === "sold_out" ? "Épuisé" : FULFILL_NOTE[item.fulfillment]}</span>
        {item.state === "available" && item.stock !== null && <span>{item.stock} disponible{item.stock > 1 ? "s" : ""}</span>}
        {item.state === "available" && item.ends_at && <span>Jusqu’au {formatWhen(item.ends_at)}</span>}
      </div>
      {children}
    </article>
  );
}

export function NoBenefits() {
  return <div className="rw-empty-simple"><Gift size={21} aria-hidden="true" /><div><strong>De nouveaux avantages arrivent.</strong><p>Tu peux déjà gagner des points : ils restent sur ton compte.</p></div></div>;
}
