import Image from "next/image";
import { Check, ChevronDown, Clock3, ExternalLink, RotateCcw } from "lucide-react";
import type { RewardsMission } from "@/lib/server/rewards/core";
import type { MissionStatus, ShopItem } from "@/lib/server/rewards/queries";
import { PORTRAITS, type PortraitKey } from "../landing/scene-bits";
import { MissionForm } from "./forms";
import { formatWhen, nf, pts } from "./labels";

/** Détail replié, à plat (séparateurs pointillés comme la page Tarifs). */
export function More({ title, children, id, open = false }: { title: string; children: React.ReactNode; id?: string; open?: boolean }) {
  return (
    <details className="rx-more" id={id} open={open || undefined}>
      <summary>{title}<ChevronDown size={17} aria-hidden="true" /></summary>
      <div className="rx-more-content">{children}</div>
    </details>
  );
}

/**
 * Trois panneaux colorés avec les personnages SwayCall, même langage que « Un seul espace » sur Tarifs :
 * un mot, un personnage et une seule information réelle.
 */
export function StepPanels({ steps }: { steps: { title: string; portrait: PortraitKey; tone: "mint" | "deep" | "sand"; label: string; value: string }[] }) {
  return (
    <ol className="rx-panels" aria-label="Comment ça marche">
      {steps.map((step, index) => (
        <li key={step.title} data-tone={step.tone}>
          <span className="rx-panel-step">{index + 1}</span>
          <h2>{step.title}</h2>
          <Image src={`${PORTRAITS[step.portrait]}.webp`} alt="" width={480} height={780} sizes="300px" priority={index === 0} />
          <div className="rx-panel-chip"><small>{step.label}</small><b>{step.value}</b></div>
        </li>
      ))}
    </ol>
  );
}

export function ActionRow({ mission, points, status }: { mission: RewardsMission; points: number; status: MissionStatus }) {
  const canAct = status.state === "todo" || status.state === "rejected";
  const heading = (
    <>
      <span className="rx-row-copy">
        <strong>{mission.title}</strong>
        <span>{mission.description}</span>
        {status.note && <span className="rx-row-note">Retour de l&apos;équipe : {status.note}</span>}
      </span>
      <span className="rx-row-points">+{pts(points)}</span>
      {status.state === "done" ? <span className="rx-status" data-tone="ok"><Check size={15} />{mission.cadence === "weekly" ? "Fait cette semaine" : "Validée"}</span>
        : status.state === "pending" ? <span className="rx-status" data-tone="wait"><Clock3 size={15} />En vérification</span>
          : <span className="rx-pill">{status.state === "rejected" ? <><RotateCcw size={14} />Réessayer</> : mission.validation === "form" ? "Répondre" : "Participer"}</span>}
    </>
  );
  if (!canAct) return <div id={mission.slug} className="rx-row">{heading}</div>;
  return (
    <details id={mission.slug} className="rx-row-details" open={status.state === "rejected" || undefined}>
      <summary className="rx-row">{heading}</summary>
      <div className="rx-row-form">
        {(mission.cadence === "weekly" || mission.cadence === "repeatable" || mission.ends_at || mission.validation === "manual") && (
          <p className="rx-subtle">
            {mission.cadence === "weekly" && "Une fois par semaine. "}
            {mission.cadence === "repeatable" && "Action répétable. "}
            {mission.ends_at && `Disponible jusqu’au ${formatWhen(mission.ends_at)}. `}
            {mission.validation === "manual" && "Les points sont crédités après vérification par l’équipe."}
          </p>
        )}
        {mission.action_url && <a className="rx-link" href={mission.action_url} target="_blank" rel="noopener noreferrer">{mission.action_label || "Ouvrir"}<ExternalLink size={14} /></a>}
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

/** Carte à plat comme les formules de Tarifs : le prix en points est l'information principale. */
export function BenefitCard({ item, children, featured = false }: { item: ShopItem; children?: React.ReactNode; featured?: boolean }) {
  const note = item.state === "upcoming" && item.starts_at ? `Disponible le ${formatWhen(item.starts_at)}` : item.state === "ended" ? "Terminé" : item.state === "sold_out" ? "Épuisé" : FULFILL_NOTE[item.fulfillment];
  return (
    <article className="rx-benefit" data-state={item.state} data-featured={featured || undefined}>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {item.imageUrl && <img className="rx-benefit-img" src={item.imageUrl} alt="" loading="lazy" />}
      <h3>{item.title}</h3>
      <div className="rx-price"><strong>{nf.format(item.cost)}</strong><span>points</span><span className="sr-only">({pts(item.cost)})</span></div>
      {item.description && <p>{item.description}</p>}
      {children && <div className="rx-benefit-action">{children}</div>}
      <p className="rx-benefit-foot">
        <span>{note}</span>
        {item.state === "available" && item.stock !== null && <span>{item.stock} disponible{item.stock > 1 ? "s" : ""}</span>}
        {item.state === "available" && item.ends_at && <span>Jusqu’au {formatWhen(item.ends_at)}</span>}
      </p>
    </article>
  );
}

export function NoBenefits() {
  return <div className="rx-empty"><strong>De nouveaux avantages arrivent.</strong><p>Tu peux déjà gagner des points : ils restent sur ton compte.</p></div>;
}
