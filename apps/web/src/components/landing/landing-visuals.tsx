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
import { cn } from "@/lib/utils";

/*
 * Composants visuels de la page d'accueil (serveur, sans JavaScript côté client).
 * Les données affichées sont des exemples, étiquetés comme tels.
 */

/* --- Avant / avec SwayCall ------------------------------------------------------ */

const BEFORE = ["Tu improvises tes réponses", "Les objections te déstabilisent", "Les signaux d'achat t'échappent", "Tu repars sans savoir pourquoi", "Tu refais les mêmes erreurs", "Le contrat part ailleurs"];
const AFTER = ["Tu sais quoi dire, à chaque étape", "Tu as une réponse à chaque objection", "Tu sens quand il faut conclure", "Tu retrouves tout ce qui s'est dit", "Tu apprends de chaque rendez-vous", "Tu signes plus de contrats"];

export function BeforeAfter() {
  return (
    <div className="relative grid gap-3 lg:grid-cols-2">
      <div className="rounded-[28px] bg-background p-7 ring-1 ring-border sm:p-9">
        <p className="text-[13px] font-bold text-muted-foreground">Avant SwayCall</p>
        <ul className="mt-6 flex flex-col gap-3">
          {BEFORE.map((b) => (
            <li key={b} className="flex items-center gap-3 text-[16px] font-semibold text-muted-foreground">
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-card ring-1 ring-border">
                <X className="size-3.5" />
              </span>
              <span className="line-through decoration-foreground/20">{b}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Flèche de transition, au centre sur grand écran */}
      <span className="absolute top-1/2 left-1/2 z-10 hidden size-12 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-card shadow-[var(--shadow-lg)] ring-1 ring-border lg:grid">
        <ArrowRight className="size-5 text-brand-600" />
      </span>

      <div className="relative overflow-hidden rounded-[28px] bg-[#0d1512] p-7 ring-1 ring-white/10 sm:p-9">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_70%_at_100%_0%,rgb(31_174_122/0.35),transparent_65%)]" />
        <div className="relative">
          <p className="inline-flex items-center gap-2 text-[13px] font-bold text-brand-300">
            <LogoMark className="size-4 text-white" />
            Avec SwayCall
          </p>
          <ul className="mt-6 flex flex-col gap-3">
            {AFTER.map((a) => (
              <li key={a} className="flex items-center gap-3 text-[16px] font-bold text-white">
                <span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand-400 text-brand-900">
                  <Check className="size-3.5" />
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

export function PromiseTable() {
  return (
    <div className="overflow-hidden rounded-[28px] bg-card ring-1 ring-border">
      <div className="grid grid-cols-2 border-b border-border bg-background text-[12px] font-bold tracking-[0.02em] text-muted-foreground">
        <span className="px-5 py-3.5 sm:px-8">Ce qu&apos;on ne vend pas</span>
        <span className="px-5 py-3.5 text-brand-700 sm:px-8">Ce qu&apos;on te donne</span>
      </div>
      <ul>
        {SWAPS.map((s) => (
          <li key={s.not} className="group grid grid-cols-2 items-center border-b border-border last:border-b-0">
            <span className="px-5 py-5 text-[14px] text-muted-foreground line-through decoration-foreground/20 sm:px-8 sm:text-[15px]">{s.not}</span>
            <span className="flex items-center gap-2.5 px-5 py-5 text-[14.5px] font-bold tracking-[-0.01em] transition-colors group-hover:text-brand-700 sm:px-8 sm:text-[17px]">
              <ArrowRight className="hidden size-4 shrink-0 text-brand-500 transition-transform group-hover:translate-x-0.5 sm:block" />
              {s.yes}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* --- Grille de cartes produit (« bento ») ----------------------------------------- */

function BentoCard({ title, text, children, className }: { title: string; text: string; children: React.ReactNode; className?: string }) {
  return (
    <article className={cn("flex flex-col overflow-hidden rounded-[28px] bg-background ring-1 ring-border", className)}>
      <div className="relative h-[300px] overflow-hidden sm:h-[340px]">
        {children}
        {/* Fondu vers le texte, comme une fenêtre qui se prolonge */}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-background to-transparent" />
      </div>
      <div className="px-7 pb-8 sm:px-9">
        <h3 className="text-[21px] font-extrabold tracking-[-0.03em]">{title}</h3>
        <p className="mt-2 max-w-[460px] text-[14.5px] leading-relaxed text-muted-foreground">{text}</p>
      </div>
    </article>
  );
}

function ExampleTag() {
  return (
    <span className="absolute top-4 right-4 z-10 rounded-full bg-card px-2 py-0.5 text-[10px] font-bold tracking-[0.05em] text-muted-foreground uppercase ring-1 ring-border">
      Exemple
    </span>
  );
}

export function BentoGrid() {
  return (
    <div className="grid gap-3 lg:grid-cols-[1.15fr_1fr]">
      <BentoCard title="Des offres prêtes à défendre" text="Ajoute tes arguments et tes réponses aux objections une fois. Ton copilote les ressort au bon moment.">
        <ExampleTag />
        <OfferWindow />
      </BentoCard>
      <BentoCard title="Une base de connaissances qui travaille pour toi" text="Scripts, études de cas, témoignages, présentations : importe-les, ton copilote s'en nourrit.">
        <KnowledgeOrbit />
      </BentoCard>
      <BentoCard title="Bloqué ? Un clic." text="Un blanc, une question piège : appuie sur « Aide » et une réplique s'affiche. Rien à taper.">
        <ExampleTag />
        <HelpVisual />
      </BentoCard>
      <BentoCard title="Ton activité, en un coup d'œil" text="Appels, temps en rendez-vous, suggestions reçues : suis ton rythme semaine après semaine.">
        <ExampleTag />
        <ActivityWindow />
      </BentoCard>
    </div>
  );
}

function WindowChrome({ children, label }: { children: React.ReactNode; label: string }) {
  return (
    <div className="absolute inset-x-6 top-8 rounded-[20px] bg-card p-1.5 shadow-[var(--shadow-lg)] ring-1 ring-border sm:inset-x-10 sm:top-10">
      <div className="flex items-center gap-1.5 px-3 py-2">
        <span className="size-2 rounded-full bg-border" />
        <span className="size-2 rounded-full bg-border" />
        <span className="size-2 rounded-full bg-border" />
        <span className="mx-auto rounded-full bg-background px-3 py-0.5 text-[10.5px] font-medium text-muted-foreground">{label}</span>
      </div>
      <div className="rounded-[14px] bg-background p-4">{children}</div>
    </div>
  );
}

function OfferWindow() {
  return (
    <WindowChrome label="Mes offres">
      <div className="flex items-center gap-3">
        <span className="grid size-9 place-items-center rounded-xl bg-brand-900 text-white">
          <ScrollText className="size-4" />
        </span>
        <div>
          <p className="text-[13.5px] font-bold">Création de site + branding</p>
          <p className="text-[11.5px] text-muted-foreground">Offre principale</p>
        </div>
      </div>
      <p className="mt-4 text-[11.5px] font-bold text-muted-foreground">Objections et réponses</p>
      <ul className="mt-2 flex flex-col gap-2">
        {[
          { o: "« Je peux le faire moi-même. »", r: "Compare le temps passé à ce qu'il rapporte." },
          { o: "« Un freelance moins cher m'a fait un devis. »", r: "Parle résultats, pas livrables." },
          { o: "« Ce n'est pas le bon moment. »", r: "Demande ce qui changerait le timing." },
        ].map((x) => (
          <li key={x.o} className="flex items-start gap-2.5 rounded-xl bg-card px-3 py-2.5 ring-1 ring-border">
            <MessageSquareWarning className="mt-0.5 size-3.5 shrink-0" style={{ color: "var(--sg-objection)" }} />
            <div>
              <p className="text-[12.5px] font-bold">{x.o}</p>
              <p className="text-[11.5px] text-muted-foreground">{x.r}</p>
            </div>
          </li>
        ))}
      </ul>
    </WindowChrome>
  );
}

/** Orbite : le copilote au centre, les types de connaissances autour (pas de logos de marques). */
function KnowledgeOrbit() {
  const items = [
    { icon: ScrollText, label: "Scripts", x: "0%", y: "58%" },
    { icon: MessageSquareWarning, label: "Objections", x: "6%", y: "24%" },
    { icon: Presentation, label: "Présentations", x: "24%", y: "0%" },
    { icon: Quote, label: "Témoignages", x: "56%", y: "2%" },
    { icon: BookOpen, label: "Études de cas", x: "72%", y: "26%" },
    { icon: NotebookPen, label: "Notes", x: "84%", y: "58%" },
    { icon: FileText, label: "Fichiers", x: "70%", y: "88%" },
    { icon: Link2, label: "Liens", x: "10%", y: "90%" },
  ];
  return (
    <div className="absolute inset-0">
      {/* Arcs concentriques */}
      {[92, 68, 44].map((w, i) => (
        <span
          key={w}
          className="absolute bottom-[-30%] left-1/2 aspect-square -translate-x-1/2 rounded-full"
          style={{
            width: `${w}%`,
            background: `radial-gradient(circle, transparent 60%, rgb(31 174 122 / ${0.05 + i * 0.03}) 100%)`,
            boxShadow: "inset 0 0 0 1px var(--border)",
          }}
        />
      ))}
      <div className="absolute inset-x-[4%] top-[8%] bottom-[18%] sm:inset-x-[8%]">
        {items.map((it, i) => (
          <span
            key={it.label}
            className="sc-float absolute inline-flex items-center gap-1.5 rounded-full bg-card px-2 py-1 text-[10.5px] font-semibold sm:px-3 sm:py-1.5 sm:text-[12px] whitespace-nowrap shadow-[var(--shadow-md)] ring-1 ring-border"
            style={{ left: it.x, top: it.y, animationDelay: `${i * -0.7}s` }}
          >
            <it.icon className="size-3.5 text-brand-600" />
            {it.label}
          </span>
        ))}
      </div>
      {/* Centre : le copilote */}
      <span className="absolute bottom-[14%] left-1/2 grid size-20 -translate-x-1/2 place-items-center rounded-full bg-[radial-gradient(circle_at_35%_30%,var(--brand-200),var(--brand-500)_55%,var(--brand-700))] shadow-[0_20px_50px_-10px_rgb(31_174_122/0.7)] ring-4 ring-card">
        <LogoMark className="size-9 text-brand-900" />
      </span>
    </div>
  );
}

function HelpVisual() {
  return (
    <div className="absolute inset-0 grid place-items-center bg-[radial-gradient(60%_60%_at_50%_45%,var(--brand-50),transparent_70%)]">
      <div className="flex w-[78%] max-w-[380px] flex-col items-center gap-4">
        <span className="relative inline-flex items-center gap-2 rounded-full bg-card px-5 py-2.5 text-[15px] font-bold text-brand-800 shadow-[var(--shadow-md)] ring-1 ring-brand-200">
          <span className="absolute inset-0 animate-ping rounded-full ring-2 ring-brand-300 [animation-duration:2.4s]" />
          <LifeBuoy className="size-4" />
          Aide
        </span>
        <div className="w-full rounded-2xl bg-card p-4 shadow-[var(--shadow-lg)] ring-1 ring-border">
          <p className="flex items-center gap-1.5 text-[11.5px]">
            <span className="size-1.5 rounded-full" style={{ background: "var(--sg-reply)" }} />
            <span className="font-bold" style={{ color: "var(--sg-reply)" }}>
              À dire
            </span>
            <span className="text-muted-foreground">· Relance la discussion</span>
          </p>
          <p className="mt-1.5 text-[15px] leading-snug font-bold tracking-[-0.01em]">
            « Si on résume, qu&apos;est-ce qui compte le plus pour toi dans ce projet ? »
          </p>
        </div>
      </div>
    </div>
  );
}

function ActivityWindow() {
  const bars = [30, 55, 40, 70, 48, 85, 62];
  return (
    <WindowChrome label="Accueil">
      <div className="grid grid-cols-3 gap-2">
        {[
          { n: "12", l: "Appels", dark: true },
          { n: "6 h", l: "En rendez-vous" },
          { n: "48", l: "Suggestions" },
        ].map((k) => (
          <div key={k.l} className={cn("rounded-xl p-3 ring-1", k.dark ? "bg-brand-900 text-white ring-brand-900" : "bg-card ring-border")}>
            <p className="text-[19px] font-extrabold tracking-[-0.03em]">{k.n}</p>
            <p className={cn("text-[10.5px] font-medium", k.dark ? "text-white/70" : "text-muted-foreground")}>{k.l}</p>
          </div>
        ))}
      </div>
      <div className="mt-3 rounded-xl bg-card p-3 ring-1 ring-border">
        <p className="text-[11px] font-semibold text-muted-foreground">7 derniers jours</p>
        <div className="mt-2 flex h-20 items-end gap-2">
          {bars.map((h, i) => (
            <span
              key={i}
              className={cn("flex-1 rounded-md", i === bars.length - 1 ? "bg-brand-500" : "bg-brand-100")}
              style={{ height: `${h}%` }}
            />
          ))}
        </div>
      </div>
    </WindowChrome>
  );
}
