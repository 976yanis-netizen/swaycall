import { ArrowRight } from "lucide-react";
import { LogoMark } from "@/components/brand/logo";
import { CopilotOrb } from "@/components/brand/copilot-orb";
import { PrompterBar, SayCard, SoundWave, STORY } from "./scene-bits";

/*
 * Composants visuels de la page d'accueil (serveur, sans JavaScript côté client).
 * Les données affichées sont des exemples, étiquetés comme tels, sur un seul fil :
 * un devis pour la refonte d'un site.
 */

/* --- Avant / avec SwayCall ------------------------------------------------------ */

const BEFORE = ["Tu improvises tes réponses", "Les objections te déstabilisent", "Les signaux d'achat t'échappent", "Tu repars sans savoir pourquoi", "Tu refais les mêmes erreurs", "Le contrat part ailleurs"];
const AFTER = ["Tu sais quoi dire, à chaque étape", "Tu as une réponse à chaque objection", "Tu sens quand il faut conclure", "Tu retrouves tout ce qui s'est dit", "Tu apprends de chaque rendez-vous", "Tu signes plus de contrats"];

/**
 * Avant / avec SwayCall, sur deux colonnes :
 * - à gauche, un grand panneau vert où la fenêtre du rendez-vous déborde (l'objection, puis la réplique) ;
 * - à droite, les 6 paires en lignes numérotées : ce que tu gagnes en clair, ce que tu laisses derrière barré.
 */
export function BeforeAfter() {
  return (
    <div className="grid gap-3 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
      <CallPanel />
      <div className="overflow-hidden rounded-[28px] bg-card ring-1 ring-border">
        <div className="flex items-center gap-3 border-b border-border px-6 py-4 text-[12.5px] font-bold sm:px-8">
          <span className="text-muted-foreground">Avant SwayCall</span>
          <ArrowRight className="size-3.5 text-muted-foreground" />
          <span className="inline-flex items-center gap-1.5 text-brand-700">
            <LogoMark className="size-3.5" />
            Avec SwayCall
          </span>
        </div>
        <ol className="divide-y divide-border">
          {AFTER.map((after, i) => (
            <li key={after} className="flex items-start gap-4 px-6 py-4 sm:px-8">
              <span className="grid size-9 shrink-0 place-items-center rounded-full bg-brand-900 text-[12.5px] font-bold text-white tabular-nums">
                {String(i + 1).padStart(2, "0")}
              </span>
              <div className="min-w-0 pt-0.5">
                <p className="text-[16px] leading-snug font-bold tracking-[-0.01em] text-foreground">{after}</p>
                <p className="mt-0.5 text-[13.5px] text-muted-foreground line-through decoration-muted-foreground/40">{BEFORE[i]}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/** Le moment clé, en grand : l'objection tombe, SwayCall propose quoi dire. */
function CallPanel() {
  return (
    <div
      aria-label="Exemple : une objection et la réplique proposée"
      role="img"
      className="relative min-h-[420px] overflow-hidden rounded-[28px] bg-[linear-gradient(160deg,#0e3a2b,#145c43_55%,#3fae86)] sm:min-h-[480px]"
    >
      <span aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(70%_60%_at_0%_0%,rgb(255_255_255/0.14),transparent_60%)]" />
      {/* Fenêtre de visio recadrée qui déborde en bas à droite, comme une capture produit */}
      <div aria-hidden="true" className="absolute top-16 left-6 -right-10 -bottom-10 rounded-tl-[22px] bg-white/95 p-1.5 shadow-[0_40px_80px_-30px_rgb(0_0_0/0.6)] sm:left-12">
        <div className="flex items-center gap-1.5 px-2.5 py-2">
          <span className="size-2.5 rounded-full bg-[#ff5f57]" />
          <span className="size-2.5 rounded-full bg-[#febc2e]" />
          <span className="size-2.5 rounded-full bg-[#28c840]" />
          <span className="ml-3 h-5 flex-1 rounded-full bg-[#f1f4f2]" />
        </div>
        <div className="relative h-full overflow-hidden rounded-tl-[16px] bg-[radial-gradient(70%_70%_at_30%_70%,#1d5a43,#0c1f18_80%)] p-5 pr-14 sm:p-7 sm:pr-16">
          <span className="absolute top-[58%] left-[20%] hidden size-16 sm:grid -translate-x-1/2 place-items-center rounded-full bg-brand-600 text-[24px] font-semibold text-white ring-4 ring-white/10">
            C
          </span>
          {/* L'objection du prospect, avec l'onde de sa voix */}
          <div className="relative w-fit max-w-[300px] rounded-[18px] rounded-bl-[6px] bg-white/[0.1] px-4 py-3 text-[14.5px] font-semibold text-white ring-1 ring-white/15 backdrop-blur">
            <span className="mb-1 flex items-center gap-2 text-[11px] font-bold text-white/60">
              Prospect
              <SoundWave bars={7} className="h-3 text-[var(--sg-objection)]" />
            </span>
            « {STORY.objection} »
          </div>
          {/* SwayCall répond : prompteur + carte « À dire » */}
          <div className="relative mt-6 ml-auto w-full max-w-[400px] sm:mt-8">
            <PrompterBar glowHelp className="mb-2.5 ml-auto flex w-fit" />
            <SayCard hint="Creuse avant de répondre" text={STORY.reply} />
          </div>
        </div>
      </div>
    </div>
  );
}

const SWAPS = [
  { not: "Une extension Chrome", yes: "Une meilleure capacité à convaincre" },
  { not: "Une intelligence artificielle", yes: "Un avantage commercial" },
  { not: "Des suggestions en temps réel", yes: "Les bons mots au bon moment" },
  { not: "Des analyses de conversations", yes: "Une meilleure performance commerciale" },
  { not: "Un outil de transcription", yes: "Davantage de contrats signés" },
];

/**
 * Transformation : chaque ligne « ce qu'on ne vend pas » rejoint l'orbe du copilote au centre,
 * qui ressort « ce qu'on te donne ».
 */
export function PromiseTable() {
  return (
    <div className="relative overflow-hidden rounded-[28px] bg-card ring-1 ring-border">
      <div className="grid grid-cols-2 border-b border-border bg-background text-[12px] font-bold tracking-[0.02em] text-muted-foreground md:grid-cols-[1fr_140px_1fr]">
        <span className="px-5 py-3.5 sm:px-8">Ce qu&apos;on ne vend pas</span>
        <span className="hidden md:block" />
        <span className="px-5 py-3.5 text-brand-700 sm:px-8">Ce qu&apos;on te donne</span>
      </div>

      <div className="relative">
        {/* Colonne centrale : un filet vertical et l'orbe (grand écran) */}
        <div aria-hidden="true" className="absolute inset-y-0 left-1/2 hidden w-[140px] -translate-x-1/2 md:block">
          <span className="absolute inset-y-4 left-1/2 w-px -translate-x-1/2 bg-[linear-gradient(to_bottom,transparent,var(--brand-300),transparent)]" />
          <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-card p-2 ring-1 ring-border">
            <CopilotOrb size={64} state="ready" />
          </span>
        </div>

        <ul>
          {SWAPS.map((s) => (
            <li key={s.not} className="group grid grid-cols-2 items-center border-b border-border last:border-b-0 md:grid-cols-[1fr_140px_1fr]">
              <span className="px-5 py-4 text-[14px] text-muted-foreground line-through decoration-foreground/20 sm:px-8 sm:text-[15px]">{s.not}</span>
              {/* Filets qui entrent dans l'orbe puis en ressortent */}
              <span aria-hidden="true" className="relative hidden h-px md:block">
                <span className="absolute top-0 left-0 h-px w-[38%] bg-[linear-gradient(to_right,var(--border),var(--brand-300))]" />
                <span className="absolute top-0 right-0 h-px w-[38%] bg-[linear-gradient(to_right,var(--brand-300),var(--brand-500))]" />
              </span>
              <span className="flex items-center gap-2.5 px-5 py-4 text-[14.5px] font-bold tracking-[-0.01em] transition-colors group-hover:text-brand-700 sm:px-8 sm:text-[17px]">
                <ArrowRight className="hidden size-4 shrink-0 text-brand-500 transition-transform group-hover:translate-x-0.5 sm:block md:hidden" />
                {s.yes}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
