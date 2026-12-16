import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Hand,
  LayoutPanelLeft,
  LifeBuoy,
  Mic,
  MonitorUp,
  Pause,
  Phone,
  Pin,
  Video,
  X,
} from "lucide-react";
import { LogoMark } from "@/components/brand/logo";
import { cn } from "@/lib/utils";
import type { T } from "./i18n";
import { useT } from "./locale-context";

/*
 * Pièces d'une visio de démonstration, partagées par « Fonctionnalités » (scène Pendant) et
 * « La plateforme » (aperçu Extension). Le prompteur reprend la vraie barre de l'extension
 * (apps/extension/src/entrypoints/meet.content/prompter.tsx) en mode démo : marque, « Démo »,
 * index de suggestion, « Aide ». Noms et répliques fictifs.
 */

export const demoCall = (t: T) => ({
  prospect: "Clara Martin",
  company: "Atelier Nord",
  offer: t("Refonte du site + suivi 3 mois", "Website redesign + 3-month follow-up"),
  goal: t("Valider le périmètre et la prochaine étape", "Agree on scope and the next step"),
  objection: t("J'ai reçu un devis moins cher.", "I got a cheaper quote."),
});

/** Noms fictifs, identiques dans les deux langues. */
export const DEMO_NAMES = { prospect: "Clara Martin", company: "Atelier Nord" } as const;

/** Portrait du prospect : un asset du projet (personnage 3D détouré) posé dans un vrai décor de bureau. */
const PROSPECT_PORTRAIT = "/landing/personas/prestataire.webp";

function Sep() {
  return <span aria-hidden="true" className="mx-0.5 h-5 w-px shrink-0 bg-black/10" />;
}

/** Barre du prompteur, telle qu'en mode démo dans Google Meet. `compact` retire les commandes secondaires. */
export function PrompterBar({ index = 2, total = 3, compact = false, className }: { index?: number; total?: number; compact?: boolean; className?: string }) {
  const t = useT();
  return (
    <div
      className={cn(
        "flex h-10 items-center gap-0.5 rounded-full border border-brand-400/50 bg-white/[0.97] pr-1.5 pl-2 text-[#1c2420] shadow-[0_10px_28px_-12px_rgb(12_26_21/0.55),0_0_0_4px_rgb(255_255_255/0.35)] backdrop-blur-xl",
        className,
      )}
    >
      <span className="grid size-6 place-items-center">
        <LogoMark className="size-4" />
      </span>
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#fff6e5] px-2 py-0.5 text-[11.5px] font-bold text-[#9a5b00]">
        <span className="size-1.5 rounded-full bg-current" />
        {t("Démo", "Demo")}
      </span>
      <Sep />
      <ChevronLeft className={cn("size-3.5 text-black/50", compact && "hidden sm:block")} />
      <span className="min-w-[28px] text-center text-[11.5px] font-semibold text-black/55 tabular-nums">
        {index}/{total}
      </span>
      <ChevronRight className={cn("size-3.5 text-black/25", compact && "hidden sm:block")} />
      <Sep />
      <span className="inline-flex h-7 items-center gap-1 rounded-full bg-brand-50 px-2.5 text-[12px] font-bold text-brand-700 ring-1 ring-brand-200">
        <LifeBuoy className="size-3.5" />
        {t("Aide", "Help")}
      </span>
      {!compact && (
        <>
          <span className="hidden size-7 place-items-center text-black/60 sm:grid">
            <Pause className="size-3.5" />
          </span>
          <Sep />
          <span className="grid size-7 place-items-center text-black/60">
            <ChevronUp className="size-3.5" />
          </span>
          <span className="hidden size-7 place-items-center text-black/60 sm:grid">
            <LayoutPanelLeft className="size-3.5" />
          </span>
          <span className="grid size-7 place-items-center text-black/60">
            <X className="size-3.5" />
          </span>
        </>
      )}
    </div>
  );
}

/** Mot-clé surligné en menthe, comme `.sc-key` dans le prompteur réel. */
export function Key({ children }: { children: React.ReactNode }) {
  return <strong className="rounded-[2px] bg-[linear-gradient(transparent_62%,color-mix(in_oklab,var(--color-brand-300)_55%,transparent)_62%)] font-extrabold">{children}</strong>;
}

/** Carte « À dire » sous la barre (objection tarifaire, réplique d'exemple). */
export function SuggestionCard({ className, details = true }: { className?: string; details?: boolean }) {
  const t = useT();
  return (
    <article className={cn("w-full rounded-[20px] border border-brand-400/50 bg-white/[0.97] px-4 pt-3 pb-3 text-left text-[#1c2420] shadow-[0_18px_40px_-18px_rgb(12_26_21/0.55)] backdrop-blur-xl sm:px-[18px]", className)}>
      <header className="flex items-center gap-2 text-[12px]">
        <span className="size-2 shrink-0 rounded-full bg-[var(--sg-objection)]" />
        <span className="font-bold text-[var(--sg-objection)]">{t("À dire", "Say")}</span>
        <span className="truncate text-black/50">· {t("Objection tarifaire", "Price objection")}</span>
        <Pin className="ml-auto size-3.5 shrink-0 text-black/35" />
      </header>
      <p className="mt-1.5 text-[15px] leading-[1.4] font-semibold tracking-[-0.005em] text-pretty sm:text-[17px]">
        <span className="mr-[0.18em] font-extrabold text-brand-500">«</span>
        {t(
          <>
            Qu&apos;est-ce que cet autre devis inclut pour <Key>le suivi après la mise en ligne</Key> ?
          </>,
          <>
            What does that other quote include for <Key>support after launch</Key>?
          </>,
        )}
        <span className="ml-[0.18em] font-extrabold text-brand-500">»</span>
      </p>
      {details && (
        <p className="mt-1.5 hidden items-center gap-1 text-[12px] font-semibold text-black/45 sm:inline-flex">
          {t("Détails", "Details")} <ChevronDown className="size-3.5" />
        </p>
      )}
    </article>
  );
}

/**
 * Plan webcam à hauteur des yeux : décor de bureau flouté (bibliothèque, fenêtre, plante), lumière douce
 * venue de la gauche, prospect cadré poitrine. Le haut du cadre reste libre pour le prompteur.
 */
export function WebcamScene({
  className,
  children,
  selfView = true,
  portraitClassName = "top-[22%]",
}: {
  className?: string;
  children?: React.ReactNode;
  selfView?: boolean;
  /** Position verticale du portrait, selon la place prise par le prompteur. */
  portraitClassName?: string;
}) {
  const t = useT();
  return (
    <div className={cn("relative isolate overflow-hidden bg-[#cfc6b8]", className)}>
      {/* Décor, légèrement flou (profondeur de champ d'une webcam) */}
      <div aria-hidden="true" className="absolute inset-[-12px] blur-[3px]">
        {/* Mur chaud et lumière de fenêtre */}
        <div className="absolute inset-0 bg-[linear-gradient(100deg,#efe9df_0%,#ddd4c6_38%,#c9bfb0_70%,#b9ae9e_100%)]" />
        <div className="absolute top-[6%] left-[3%] h-[62%] w-[17%] rounded-[4px] bg-[linear-gradient(180deg,#fbfaf6,#e9eef0)] shadow-[0_0_60px_30px_rgb(255_252_244/0.7)]">
          <span className="absolute inset-y-0 left-1/2 w-[3px] -translate-x-1/2 bg-[#d9d2c6]" />
          <span className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 bg-[#d9d2c6]" />
        </div>
        {/* Bibliothèque en arrière-plan, à droite */}
        <div className="absolute top-[8%] right-[4%] h-[70%] w-[34%] rounded-[3px] bg-[#8c7a64] p-[1.5%]">
          {[0, 1, 2].map((row) => (
            <div key={row} className="flex h-1/3 items-end gap-[3%] border-b-[5px] border-[#6f5f4c] px-[4%] pb-[2px]">
              {[62, 80, 54, 74, 88, 48, 70].map((h, i) => (
                <span
                  key={i}
                  className="w-[9%] rounded-t-[2px]"
                  style={{
                    height: `${h - row * 6}%`,
                    background: ["#3f5f52", "#c7b79a", "#8f4f3a", "#e3dccd", "#2f4a5a", "#b98f5a", "#5c6b4f"][(i + row * 2) % 7],
                  }}
                />
              ))}
            </div>
          ))}
        </div>
        {/* Plante, à gauche du prospect */}
        <div className="absolute bottom-[20%] left-[22%] h-[30%] w-[12%]">
          <span className="absolute bottom-0 left-1/2 h-[30%] w-[60%] -translate-x-1/2 rounded-b-[8px] bg-[#e8e2d6]" />
          <span className="absolute bottom-[24%] left-[10%] h-[70%] w-[42%] rotate-[-18deg] rounded-[50%] bg-[#5d7d55]" />
          <span className="absolute bottom-[26%] right-[8%] h-[64%] w-[40%] rotate-[16deg] rounded-[50%] bg-[#6f9165]" />
          <span className="absolute bottom-[30%] left-[30%] h-[80%] w-[38%] rounded-[50%] bg-[#4f6f48]" />
        </div>
        {/* Bureau, au premier plan */}
        <div className="absolute inset-x-0 bottom-0 h-[14%] bg-[linear-gradient(180deg,#a68a6c,#8d735a)]" />
      </div>

      {/* Prospect : regard à hauteur de caméra, visage dans la zone centrale */}
      {/* eslint-disable-next-line @next/next/no-img-element -- image statique du projet, cadrée en CSS */}
      <img
        src={PROSPECT_PORTRAIT}
        alt=""
        width={480}
        height={780}
        loading="lazy"
        decoding="async"
        className={cn("absolute left-1/2 h-[150%]", portraitClassName, " w-auto max-w-none -translate-x-1/2 drop-shadow-[0_20px_30px_rgb(60_40_20/0.25)]")}
      />

      {/* Lumière douce et léger vignetage */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(90%_80%_at_20%_20%,rgb(255_247_232/0.28),transparent_60%),radial-gradient(120%_90%_at_50%_50%,transparent_55%,rgb(40_30_20/0.28))]" />

      <span className="absolute bottom-3 left-3.5 rounded-md bg-black/35 px-2 py-0.5 text-[12px] font-semibold text-white backdrop-blur-sm">{DEMO_NAMES.prospect}</span>

      {selfView && (
        <div aria-hidden="true" className="absolute right-3 bottom-12 hidden aspect-video w-[20%] min-w-[96px] overflow-hidden rounded-lg bg-[#2b322e] ring-1 ring-white/15 sm:block">
          <span className="absolute inset-0 m-auto grid size-8 place-items-center rounded-full bg-[#46534c] text-[13px] font-semibold text-white/90">{t("T", "Y")}</span>
          <span className="absolute bottom-1 left-1.5 text-[10px] font-medium text-white/85">{t("Toi", "You")}</span>
        </div>
      )}

      {/* Commandes de visio : en bas, au second plan */}
      <div aria-hidden="true" className="absolute inset-x-0 bottom-2.5 flex justify-center">
        <div className="flex items-center gap-1.5 rounded-full bg-black/30 p-1 backdrop-blur-md">
          {[Mic, Video, MonitorUp, Hand].map((Icon, i) => (
            <span key={i} className={cn("size-7 place-items-center rounded-full bg-white/15 text-white/85", i > 1 ? "hidden sm:grid" : "grid")}>
              <Icon className="size-3.5" />
            </span>
          ))}
          <span className="grid h-7 w-10 place-items-center rounded-full bg-[#e5484d]/90 text-white">
            <Phone className="size-3.5 rotate-[135deg]" />
          </span>
        </div>
      </div>

      {children}
    </div>
  );
}
