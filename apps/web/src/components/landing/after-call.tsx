import Image from "next/image";
import { Check, FileText, MessageSquareText, Target } from "lucide-react";
import { cn } from "@/lib/utils";
import { PORTRAITS } from "./scene-bits";
import type { T } from "./i18n";

/*
 * Accueil, section « Après l'appel » : la fiche d'un rendez-vous terminé, étape par étape.
 * Uniquement ce qui existe dans l'app : transcription, issue du rendez-vous et réponses proposées.
 */

function Row({
  icon: Icon,
  title,
  aside,
  last,
  children,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  aside?: React.ReactNode;
  last?: boolean;
  children: React.ReactNode;
}) {
  return (
    <li className="relative grid grid-cols-[32px_1fr] gap-x-3.5">
      {!last && <span aria-hidden="true" className="absolute top-9 bottom-[-6px] left-[15.5px] w-px bg-[#dfe9e4]" />}
      <span
        aria-hidden="true"
        className={cn(
          "relative grid size-8 place-items-center rounded-full ring-1",
          "bg-brand-50 text-brand-700 ring-brand-100",
        )}
      >
        <Icon className="size-4" />
      </span>
      <div className="min-w-0 pb-5">
        <div className="flex min-h-8 flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <b className="text-[14.5px] font-semibold tracking-[-0.01em] text-foreground">{title}</b>
          {aside}
        </div>
        <div className="mt-1.5">{children}</div>
      </div>
    </li>
  );
}

export function AfterCall({ t }: { t: T }) {
  return (
    <figure
      aria-label={t("Exemple de suivi après un rendez-vous", "Example of a meeting follow-up")}
      className="@container rounded-[var(--mk-radius)] border border-[#1232220a] p-[clamp(12px,4vw,40px)]"
      style={{ background: "linear-gradient(126deg, transparent 30%, #ffffff66 54%, transparent 76%), #e2eee8" }}
    >
      <div className="mx-auto max-w-[520px] rounded-[var(--mk-card)] bg-white p-[clamp(16px,4.5cqi,28px)] shadow-[var(--mk-shadow),0_0_0_1px_#0f332215]">
        <div className="flex items-center gap-3 border-b border-[#edf2ef] pb-4">
          <Image
            src={PORTRAITS.provider + "-avatar.webp"}
            width={40}
            height={40}
            alt=""
            className="size-10 shrink-0 rounded-full bg-secondary object-cover"
          />
          <div className="min-w-0 flex-1">
            <b className="block truncate text-[15px] font-semibold tracking-[-0.015em]">Clara Martin</b>
            <span className="block truncate text-[13px] text-muted-foreground">{t("Atelier Nord · Refonte du site", "Atelier Nord · Website redesign")}</span>
          </div>
          <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-1 text-[12px] font-semibold text-brand-800">
            <Check className="size-3.5" aria-hidden="true" />
            {t("Terminé", "Ended")} · 41 min
          </span>
        </div>

        <ol className="mt-5">
          <Row
            icon={FileText}
            title={t("Transcription", "Transcript")}
            aside={<span className="text-[12px] font-semibold text-brand-700">{t("Prête", "Ready")}</span>}
          >
            <p className="rounded-xl bg-[#f5f8f6] px-3 py-2 text-[13px] leading-snug text-muted-foreground">
              <span className="font-semibold text-foreground">Clara</span> ·{" "}
              {t("« Je veux pouvoir modifier le site moi-même après la livraison. »", "“I want to be able to update the site myself after launch.”")}
            </p>
          </Row>

          <Row icon={Target} title={t("Issue du rendez-vous", "Meeting outcome")}>
            <div className="flex flex-wrap gap-1.5 text-[12.5px] font-semibold" aria-hidden="true">
              <span className="rounded-full px-2.5 py-1 text-muted-foreground ring-1 ring-border">{t("Gagné", "Won")}</span>
              <span className="rounded-full px-2.5 py-1 text-muted-foreground ring-1 ring-border">{t("Perdu", "Lost")}</span>
              <span className="flex items-center gap-1 rounded-full bg-brand-700 px-2.5 py-1 text-white">
                <Check className="size-3.5" />
                {t("Devis envoyé", "Quote sent")}
              </span>
            </div>
          </Row>

          <Row icon={MessageSquareText} title={t("Réponses proposées", "Suggested answers")} aside={<span className="text-[12px] font-semibold text-brand-700">3</span>} last>
            <p className="rounded-xl border border-[#edf2ef] px-3 py-2 text-[13px] leading-snug">
              <span className="font-semibold text-[var(--sg-objection)]">Objection</span>
              <span className="text-muted-foreground"> · 12:40</span>
              <span className="mt-0.5 block">{t("« Qu’est-ce que l’autre devis inclut après la livraison ? »", "“What does the other quote include after launch?”")}</span>
            </p>
          </Row>
        </ol>
      </div>
    </figure>
  );
}
