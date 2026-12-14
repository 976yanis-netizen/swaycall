import { useId } from "react";
import {
  ArrowRight,
  BookOpen,
  Check,
  FileText,
  LifeBuoy,
  Link2,
  MessageSquareWarning,
  NotebookPen,
  Presentation,
  Quote,
  ScrollText,
  X,
} from "lucide-react";
import { LogoMark } from "@/components/brand/logo";
import { CopilotOrb } from "@/components/brand/copilot-orb";
import { cn } from "@/lib/utils";
import { ExampleTag, Mark, Medallion, PrompterBar, SayCard, SoundWave, STORY } from "./scene-bits";

/*
 * Composants visuels de la page d'accueil (serveur, sans JavaScript côté client).
 * Les données affichées sont des exemples, étiquetés comme tels, sur un seul fil :
 * un devis pour la refonte d'un site.
 */

/* --- Avant / avec SwayCall ------------------------------------------------------ */

const BEFORE = ["Tu improvises tes réponses", "Les objections te déstabilisent", "Les signaux d'achat t'échappent", "Tu repars sans savoir pourquoi", "Tu refais les mêmes erreurs", "Le contrat part ailleurs"];
const AFTER = ["Tu sais quoi dire, à chaque étape", "Tu as une réponse à chaque objection", "Tu sens quand il faut conclure", "Tu retrouves tout ce qui s'est dit", "Tu apprends de chaque rendez-vous", "Tu signes plus de contrats"];

/** Bulle de l'objection du prospect, avec l'onde de sa voix. */
function ObjectionBubble({ dark = false }: { dark?: boolean }) {
  return (
    <div
      className={cn(
        "relative w-fit max-w-[300px] rounded-[18px] rounded-bl-[6px] px-4 py-3 text-[14.5px] font-semibold",
        dark ? "bg-white/[0.08] text-white ring-1 ring-white/12 backdrop-blur" : "bg-card text-foreground shadow-[var(--shadow-md)] ring-1 ring-border",
      )}
    >
      <span className={cn("mb-1 flex items-center gap-2 text-[11px] font-bold", dark ? "text-white/55" : "text-muted-foreground")}>
        Prospect
        <SoundWave bars={7} className={cn("h-3", dark ? "text-brand-300" : "text-[var(--sg-objection)]")} />
      </span>
      « {STORY.objection} »
    </div>
  );
}

export function BeforeAfter() {
  return (
    <div className="relative grid gap-3 lg:grid-cols-2">
      {/* Avant : l'objection tombe, tu hésites */}
      <div className="overflow-hidden rounded-[28px] bg-background ring-1 ring-border">
        <div className="relative h-[230px] overflow-hidden border-b border-border bg-[radial-gradient(80%_80%_at_20%_10%,#fff,transparent_70%)] px-6 pt-7 sm:h-[250px] sm:px-9">
          <ExampleTag />
          <ObjectionBubble />
          <div className="absolute right-6 bottom-6 flex items-end gap-3 sm:right-9">
            <div className="mb-3 rounded-[16px] rounded-br-[6px] bg-card px-4 py-2.5 text-[20px] leading-none font-extrabold tracking-[0.2em] text-muted-foreground/70 shadow-[var(--shadow-md)] ring-1 ring-border">
              …
            </div>
            <div className="text-center">
              <Medallion who="freelance" className="size-16 grayscale-[35%]" />
              <p className="mt-1 text-[11px] font-bold text-muted-foreground">Toi</p>
            </div>
          </div>
        </div>
        <div className="p-6 sm:p-8">
          <p className="text-[13px] font-bold text-muted-foreground">Avant SwayCall</p>
          <ul className="mt-4 grid gap-x-6 gap-y-2.5 sm:grid-cols-2">
            {BEFORE.map((b) => (
              <li key={b} className="flex items-start gap-2.5 text-[14.5px] leading-snug font-semibold text-muted-foreground">
                <span className="mt-px grid size-5 shrink-0 place-items-center rounded-full bg-card ring-1 ring-border">
                  <X className="size-3" />
                </span>
                <span className="line-through decoration-foreground/20">{b}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Flèche de transition, au centre sur grand écran */}
      <span className="absolute top-[125px] left-1/2 z-10 hidden size-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-card shadow-[var(--shadow-lg)] ring-1 ring-border lg:grid">
        <ArrowRight className="size-5 text-brand-600" />
      </span>

      {/* Avec : même objection, le prompteur rétroéclairé propose la réplique */}
      <div className="relative overflow-hidden rounded-[28px] bg-[#0d1512] ring-1 ring-white/10">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_50%_at_70%_55%,rgb(31_174_122/0.42),transparent_70%)]" />
        <div className="relative h-[230px] overflow-hidden border-b border-white/[0.08] px-6 pt-7 sm:h-[250px] sm:px-9">
          <ExampleTag dark />
          <ObjectionBubble dark />
          <div className="absolute right-4 bottom-5 left-10 sm:right-8 sm:left-auto sm:w-[78%]">
            <div className="absolute -inset-6 rounded-[40px] bg-brand-400/25 blur-2xl" aria-hidden="true" />
            <div className="relative flex flex-col items-end gap-2">
              <PrompterBar className="scale-90 origin-right" glowHelp />
              <SayCard size="sm" hint="Creuse avant de répondre" text={STORY.reply} className="w-full" />
            </div>
          </div>
        </div>
        <div className="relative p-6 sm:p-8">
          <p className="inline-flex items-center gap-2 text-[13px] font-bold text-brand-300">
            <LogoMark className="size-4 text-white" />
            Avec SwayCall
          </p>
          <ul className="mt-4 grid gap-x-6 gap-y-2.5 sm:grid-cols-2">
            {AFTER.map((a) => (
              <li key={a} className="flex items-start gap-2.5 text-[14.5px] leading-snug font-bold text-white">
                <span className="mt-px grid size-5 shrink-0 place-items-center rounded-full bg-brand-400 text-brand-900">
                  <Check className="size-3" />
                </span>
                {a}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

/* --- Ce qu'on ne vend pas / ce qu'on vend --------------------------------------- */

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

/* --- Grille de scènes (« bento ») ------------------------------------------------- */

function BentoCard({
  title,
  text,
  children,
  className,
  sceneClass,
  label,
}: {
  title?: string;
  text?: string;
  children: React.ReactNode;
  className?: string;
  sceneClass?: string;
  label?: string;
}) {
  return (
    <article
      aria-label={label}
      className={cn(
        "relative flex flex-col overflow-hidden rounded-[24px] bg-[linear-gradient(180deg,#132019,#0b1310)] text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.07),0_30px_60px_-30px_rgb(0_0_0/0.6)] ring-1 ring-white/[0.07]",
        className,
      )}
    >
      {/* Trame fine, comme une grille de fond qui s'estompe */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.07)_1px,transparent_1px)] bg-size-[16px_16px] [mask-image:radial-gradient(ellipse_80%_70%_at_50%_35%,black,transparent_75%)]" />
      <div className={cn("relative h-[250px] overflow-hidden sm:h-[270px]", sceneClass)}>{children}</div>
      {title && (
        <div className="relative px-6 pb-7 sm:px-7">
          <h3 className="text-[19px] font-extrabold tracking-[-0.03em]">{title}</h3>
          {text && <p className="mt-1.5 max-w-[460px] text-[14px] leading-relaxed text-white/60">{text}</p>}
        </div>
      )}
    </article>
  );
}

export function BentoGrid() {
  return (
    <div className="grid gap-3 md:grid-cols-6">
      <BentoCard
        className="md:col-span-3 lg:col-span-2"
        title="Des offres prêtes à défendre"
        text="Ajoute tes arguments et tes réponses aux objections une fois. Ton copilote les ressort au bon moment."
      >
        <ExampleTag dark />
        <OfferFan />
      </BentoCard>
      <BentoCard
        className="md:col-span-3 lg:col-span-2"
        title="Une base de connaissances qui travaille pour toi"
        text="Scripts, études de cas, témoignages, présentations : importe-les, ton copilote s'en nourrit."
      >
        <KnowledgeOrbit />
      </BentoCard>
      <BentoCard
        className="md:col-span-6 lg:col-span-2"
        title="Bloqué ? Un clic."
        text="Un blanc, une question piège : appuie sur « Aide » et une réplique s'affiche. Rien à taper."
      >
        <ExampleTag dark />
        <HelpGlow />
      </BentoCard>
      <BentoCard className="md:col-span-3" sceneClass="h-[300px] sm:h-full sm:min-h-[340px]" label="Exemple : une objection et sa réplique">
        <ExampleTag dark />
        <ObjectionToReply />
      </BentoCard>
      <BentoCard
        className="md:col-span-3"
        title="Ton activité, en un coup d'œil"
        text="Appels, temps en rendez-vous, suggestions reçues : suis ton rythme semaine après semaine."
      >
        <ExampleTag dark />
        <WeekBars />
      </BentoCard>
    </div>
  );
}

/** Fiches d'offres en éventail, la première au premier plan avec un coin qui dépasse. */
function OfferFan() {
  return (
    <div className="absolute inset-0">
      {/* Fiches de l'arrière-plan */}
      <div className="absolute top-12 left-1/2 h-[200px] w-[62%] -translate-x-[78%] -rotate-[8deg] rounded-[16px] bg-white/[0.06] ring-1 ring-white/10" />
      <div className="absolute top-10 left-1/2 h-[200px] w-[62%] -translate-x-[22%] rotate-[7deg] rounded-[16px] bg-white/[0.08] ring-1 ring-white/10" />
      {/* Fiche principale */}
      <div className="absolute top-8 left-1/2 w-[72%] max-w-[300px] -translate-x-1/2 rounded-[16px] bg-white p-4 text-foreground shadow-[0_30px_50px_-20px_rgb(0_0_0/0.7)]">
        <div className="flex items-center gap-2.5">
          <span className="grid size-8 place-items-center rounded-lg bg-brand-900 text-white">
            <ScrollText className="size-4" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-[13px] font-bold">{STORY.offer}</p>
            <p className="text-[11px] text-muted-foreground">Offre principale</p>
          </div>
        </div>
        <p className="mt-3 text-[10.5px] font-bold tracking-[0.04em] text-muted-foreground uppercase">Objections et réponses</p>
        <div className="mt-1.5 rounded-xl bg-background px-3 py-2 ring-1 ring-border">
          <p className="flex items-center gap-1.5 text-[12px] font-bold">
            <MessageSquareWarning className="size-3.5 shrink-0" style={{ color: "var(--sg-objection)" }} />« {STORY.objection} »
          </p>
          <p className="mt-0.5 text-[11.5px] text-muted-foreground">Fais comparer le suivi, pas seulement le prix.</p>
        </div>
        <div className="mt-1.5 h-7 rounded-xl bg-background ring-1 ring-border" />
      </div>
    </div>
  );
}

/** Orbite : le copilote au centre, les types de connaissances autour (pas de logos de marques). */
function KnowledgeOrbit() {
  const items = [
    { icon: ScrollText, label: "Scripts", x: "2%", y: "56%" },
    { icon: MessageSquareWarning, label: "Objections", x: "8%", y: "22%" },
    { icon: Presentation, label: "Présentations", x: "30%", y: "2%" },
    { icon: Quote, label: "Témoignages", x: "62%", y: "12%" },
    { icon: BookOpen, label: "Études de cas", x: "66%", y: "44%" },
    { icon: NotebookPen, label: "Notes", x: "74%", y: "74%" },
    { icon: FileText, label: "Fichiers", x: "8%", y: "84%" },
    { icon: Link2, label: "Liens", x: "38%", y: "90%" },
  ];
  return (
    <div className="absolute inset-0">
      {[88, 64, 40].map((w, i) => (
        <span
          key={w}
          aria-hidden="true"
          className="absolute top-[52%] left-1/2 aspect-square -translate-x-1/2 -translate-y-1/2 rounded-full"
          style={{ width: `${w}%`, boxShadow: `inset 0 0 0 1px rgb(255 255 255 / ${0.06 + i * 0.03})` }}
        />
      ))}
      <div className="absolute inset-x-[5%] top-[6%] bottom-[10%]">
        {items.map((it, i) => (
          <span
            key={it.label}
            className="sc-float absolute inline-flex items-center gap-1.5 rounded-full bg-white/[0.07] px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap text-white/85 ring-1 ring-white/12 backdrop-blur"
            style={{ left: it.x, top: it.y, animationDelay: `${i * -0.7}s` }}
          >
            <it.icon className="size-3.5 text-brand-300" />
            {it.label}
          </span>
        ))}
      </div>
      <span className="absolute top-[52%] left-1/2 grid -translate-x-1/2 -translate-y-1/2 place-items-center">
        <span aria-hidden="true" className="absolute size-28 rounded-full bg-brand-500/30 blur-2xl" />
        <span className="relative grid size-16 place-items-center rounded-full bg-[radial-gradient(circle_at_35%_30%,var(--brand-200),var(--brand-500)_55%,var(--brand-700))] shadow-[0_20px_50px_-10px_rgb(31_174_122/0.7)] ring-4 ring-white/10">
          <LogoMark className="size-7 text-brand-900" />
        </span>
      </span>
    </div>
  );
}

/** Le bouton Aide est la source de lumière : il éclaire la suggestion qui apparaît au-dessus. */
function HelpGlow() {
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-end gap-5 px-6 pb-8">
      <span aria-hidden="true" className="absolute bottom-0 left-1/2 h-[75%] w-[70%] -translate-x-1/2 bg-[radial-gradient(50%_60%_at_50%_85%,rgb(63_197_148/0.55),transparent_70%)] blur-md" />
      <span aria-hidden="true" className="absolute bottom-10 left-1/2 h-[55%] w-px -translate-x-1/2 bg-[linear-gradient(to_top,var(--brand-300),transparent)]" />
      <div className="relative w-full max-w-[290px] rounded-[16px] bg-white p-3.5 text-left text-foreground shadow-[0_20px_50px_-15px_rgb(63_197_148/0.55)]">
        <p className="flex items-center gap-1.5 text-[11px]">
          <span className="size-1.5 rounded-full" style={{ background: "var(--sg-reply)" }} />
          <span className="font-bold" style={{ color: "var(--sg-reply)" }}>
            À dire
          </span>
          <span className="text-muted-foreground">· Relance la discussion</span>
        </p>
        <p className="mt-1 text-[13.5px] leading-snug font-bold tracking-[-0.01em]">« Qu&apos;est-ce qui compte le plus pour toi dans cette refonte ? »</p>
      </div>
      <span className="relative inline-flex items-center gap-2 rounded-full bg-brand-50 px-5 py-2.5 text-[15px] font-bold text-brand-800 shadow-[0_0_0_6px_rgb(63_197_148/0.18),0_0_40px_6px_rgb(63_197_148/0.6)] ring-1 ring-brand-200">
        <LifeBuoy className="size-4" />
        Aide
      </span>
    </div>
  );
}

/** Détail agrandi du fil : l'objection reliée à la réplique proposée. */
function ObjectionToReply() {
  const id = useId().replace(/:/g, "");
  return (
    <div className="relative flex h-full flex-col justify-center gap-6 px-6 py-10 sm:px-10">
      <div className="relative z-10 flex items-center gap-3">
        <Medallion who="provider" className="size-11 ring-white/15" />
        <div className="rounded-[16px] rounded-tl-[6px] bg-white/[0.08] px-4 py-2.5 ring-1 ring-white/12">
          <p className="flex items-center gap-2 text-[11px] font-bold" style={{ color: "var(--sg-objection)" }}>
            Objection détectée
            <SoundWave bars={6} className="h-3 text-white/50" />
          </p>
          <p className="mt-0.5 text-[16px] font-semibold sm:text-[18px]">« {STORY.objection} »</p>
        </div>
      </div>
      {/* Filet courbe qui relie l'objection à la réplique */}
      <svg aria-hidden="true" className="absolute top-[38%] left-[52px] h-[90px] w-[120px] sm:left-[64px]" viewBox="0 0 120 90" fill="none">
        <defs>
          <linearGradient id={`otr-${id}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" style={{ stopColor: "var(--sg-objection)" }} />
            <stop offset="1" style={{ stopColor: "var(--brand-400)" }} />
          </linearGradient>
        </defs>
        <path d="M4 2 C 4 60, 40 78, 116 84" stroke={`url(#otr-${id})`} strokeWidth="1.5" strokeDasharray="4 4" />
      </svg>
      <div className="relative z-10 ml-auto w-full max-w-[460px]">
        <span aria-hidden="true" className="absolute -inset-5 rounded-[36px] bg-brand-500/20 blur-2xl" />
        <SayCard hint="Creuse avant de répondre" text={<>Qu&apos;est-ce que cet autre devis inclut pour <Mark>le suivi après la mise en ligne</Mark> ?</>} className="relative" />
      </div>
    </div>
  );
}

/** Histogramme des 7 derniers jours, dans l'esprit du petit graphique de l'accueil. */
function WeekBars() {
  const bars = [2, 3, 1, 4, 2, 5, 3];
  const days = ["L", "M", "M", "J", "V", "S", "D"];
  const max = Math.max(...bars);
  return (
    <div className="absolute inset-x-6 top-8 bottom-4 flex flex-col sm:inset-x-8">
      <div className="flex gap-2">
        {[
          { n: "18", l: "Appels" },
          { n: "9 h", l: "En rendez-vous" },
          { n: "64", l: "Suggestions" },
        ].map((k, i) => (
          <div key={k.l} className={cn("flex-1 rounded-xl px-3 py-2.5 ring-1", i === 0 ? "bg-brand-500/15 ring-brand-400/30" : "bg-white/[0.04] ring-white/10")}>
            <p className="text-[18px] leading-none font-extrabold tracking-[-0.03em]">{k.n}</p>
            <p className="mt-1 text-[10.5px] font-medium text-white/50">{k.l}</p>
          </div>
        ))}
      </div>
      <div className="mt-4 flex flex-1 items-end gap-2.5" aria-hidden="true">
        {bars.map((v, i) => {
          const today = i === bars.length - 1;
          return (
            <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
              <div
                className={cn("w-full rounded-[6px]", today ? "bg-brand-300 shadow-[0_0_24px_rgb(114_217_180/0.6)]" : "bg-brand-500/45")}
                style={{ height: `${Math.max(18, (v / max) * 100)}%` }}
              />
              <span className={cn("text-[10px] font-semibold", today ? "text-brand-200" : "text-white/40")}>{days[i]}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
