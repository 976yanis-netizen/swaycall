import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  BarChart3,
  Briefcase,
  CalendarCheck,
  Check,
  ChevronDown,
  EyeOff,
  FileText,
  GraduationCap,
  Handshake,
  KeyRound,
  Lightbulb,
  Lock,
  MicOff,
  MousePointerClick,
  Puzzle,
  Rocket,
  ShieldCheck,
  Sparkles,
  Target,
  UserRoundCheck,
  UsersRound,
} from "lucide-react";
import { COPILOT_BEHAVIORS, SUGGESTION_KINDS, type SuggestionKind } from "@swaycall/shared";
import { Logo, LogoMark } from "@/components/brand/logo";
import { CopilotOrb } from "@/components/brand/copilot-orb";
import { cn } from "@/lib/utils";
import { CtaButton } from "./cta-button";
import { HeroPreview } from "./hero-preview";
import { ProductFacts } from "./product-facts";

/*
 * Page d'accueil publique de SwayCall.
 * Structure inspirée des sites SaaS de référence (hero + aperçu produit, bandeau, chiffres, fonctionnalités
 * numérotées, étapes, confiance, FAQ, appel final), dans la DA SwayCall : cadre sombre vert, Manrope, tokens.
 * Aucune fausse preuve sociale : pas de logos clients, pas d'avis, pas de nombre d'utilisateurs.
 */

const NAV = [
  { href: "#fonctionnalites", label: "Fonctionnalités" },
  { href: "#comment-ca-marche", label: "Comment ça marche" },
  { href: "#confidentialite", label: "Confidentialité" },
  { href: "#faq", label: "FAQ" },
];

const AUDIENCES = ["Agences", "Consultants", "Coachs", "Closers", "Freelances B2B", "Offres high ticket", "Appels de découverte", "Closing en visio"];

const KIND_COLORS: Record<SuggestionKind, string> = {
  reply: "var(--sg-reply)",
  objection: "var(--sg-objection)",
  question: "var(--sg-question)",
  key_info: "var(--sg-key-info)",
  buying_signal: "var(--sg-buying-signal)",
  opportunity: "var(--sg-opportunity)",
};

export function LandingPage({ signedIn }: { signedIn: boolean }) {
  const primary = signedIn ? { href: "/accueil", label: "Ouvrir mon espace" } : { href: "/inscription", label: "Rejoindre la bêta" };

  return (
    <div className="sc-landing min-h-svh bg-card">
      <Header signedIn={signedIn} primary={primary} />

      <main>
        <Hero primary={primary} />
        <AudienceStrip />

        <section className="mx-auto max-w-[1180px] px-5 pt-24 sm:px-8">
          <SectionHeading eyebrow="En bref" title="Un copilote taillé pour la vente en visio.">
            Pas de promesse de chiffre d&apos;affaires : juste ce que fait vraiment SwayCall, aujourd&apos;hui.
          </SectionHeading>
          <div className="mt-12">
            <ProductFacts />
          </div>
        </section>

        <Features />
        <Steps />
        <Audiences />
        <Privacy />
        <Upcoming />
        <Faq />
        <FinalCta primary={primary} />
      </main>

      <Footer signedIn={signedIn} />
    </div>
  );
}

/* --- En-tête ----------------------------------------------------------------- */

function Header({ signedIn, primary }: { signedIn: boolean; primary: { href: string; label: string } }) {
  return (
    <header className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-5">
      <div className="mx-auto flex h-14 max-w-[1180px] items-center gap-6 rounded-full bg-[#0d1512]/80 pr-2 pl-5 shadow-[0_10px_30px_rgb(0_0_0/0.25)] ring-1 ring-white/10 backdrop-blur-xl">
        <Link href="/" aria-label="SwayCall, accueil">
          <Logo onDark />
        </Link>
        <nav className="hidden items-center gap-1 md:flex" aria-label="Sections">
          {NAV.map((n) => (
            <a key={n.href} href={n.href} className="rounded-full px-3 py-1.5 text-[13.5px] font-medium text-white/65 transition-colors hover:bg-white/[0.06] hover:text-white">
              {n.label}
            </a>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          {!signedIn && (
            <Link href="/connexion" className="hidden rounded-full px-3 py-1.5 text-[13.5px] font-semibold text-white/80 transition-colors hover:text-white sm:block">
              Se connecter
            </Link>
          )}
          <CtaButton href={primary.href} size="sm">
            {primary.label}
          </CtaButton>
        </div>
      </div>
    </header>
  );
}

/* --- Hero -------------------------------------------------------------------- */

function Hero({ primary }: { primary: { href: string; label: string } }) {
  return (
    <section className="p-2 sm:p-3">
      <div className="relative overflow-hidden rounded-[28px] bg-[#0d1512] px-5 pt-32 pb-16 text-white sm:rounded-[36px] sm:px-8 sm:pt-40 sm:pb-24">
        {/* Lueur de marque + trame, comme le panneau des pages de connexion */}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_50%_at_50%_0%,rgb(31_174_122/0.42),transparent_70%),radial-gradient(50%_40%_at_100%_100%,rgb(95_227_201/0.12),transparent_70%)]" />
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgb(255_255_255/0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.04)_1px,transparent_1px)] bg-[size:56px_56px] [mask-image:radial-gradient(ellipse_at_50%_10%,black_15%,transparent_65%)]" />

        <div className="relative mx-auto flex max-w-[880px] flex-col items-center text-center">
          <span className="sc-fade-up inline-flex items-center gap-2 rounded-full bg-white/[0.06] py-1 pr-3 pl-1 text-[12.5px] font-medium text-white/75 ring-1 ring-white/10">
            <span className="rounded-full bg-brand-400 px-2 py-0.5 text-[11px] font-bold text-brand-900">Bêta privée</span>
            Extension Chrome pour Google Meet
          </span>

          <h1 className="sc-fade-up mt-7 bg-[linear-gradient(180deg,#fff_40%,rgb(255_255_255/0.62))] bg-clip-text text-[40px] leading-[1.04] font-extrabold tracking-[-0.045em] text-balance text-transparent sm:text-[64px] lg:text-[76px]">
            Ne perds plus une vente par manque de répartie.
          </h1>

          <p className="sc-fade-up mt-6 max-w-[640px] text-[16px] leading-relaxed text-balance text-white/60 sm:text-[18px]">
            SwayCall écoute tes rendez-vous Google Meet et te souffle, en direct, la bonne réplique : objections, questions,
            signaux d&apos;achat. Construit à partir de tes offres et de ta façon de vendre.
          </p>

          <div className="sc-fade-up mt-9 flex flex-col items-center gap-3 sm:flex-row">
            <CtaButton href={primary.href} size="lg">
              {primary.label}
              <ArrowRight className="size-4" />
            </CtaButton>
            <a
              href="#comment-ca-marche"
              className="inline-flex items-center gap-2 rounded-full px-5 py-3 text-[15px] font-semibold text-white/75 ring-1 ring-white/15 transition-colors hover:bg-white/[0.06] hover:text-white"
            >
              Voir comment ça marche
            </a>
          </div>

          <ul className="mt-8 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-[13px] text-white/50">
            {["Accès sur invitation", "Visible uniquement par toi", "Aucun audio conservé"].map((t) => (
              <li key={t} className="inline-flex items-center gap-1.5">
                <Check className="size-3.5 text-brand-400" />
                {t}
              </li>
            ))}
          </ul>
        </div>

        <div className="relative mt-16 sm:mt-20">
          <HeroPreview />
        </div>
      </div>
    </section>
  );
}

/* --- Bandeau défilant ---------------------------------------------------------- */

function AudienceStrip() {
  const items = [...AUDIENCES, ...AUDIENCES];
  return (
    <section aria-label="Pensé pour" className="mx-auto mt-14 max-w-[1180px] px-5 sm:px-8">
      <p className="text-center text-[13px] font-semibold text-muted-foreground">Pensé pour celles et ceux qui vendent des prestations à forte valeur</p>
      <div className="relative mt-6 overflow-hidden [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]">
        <ul className="sc-marquee flex w-max gap-3">
          {items.map((a, i) => (
            <li
              key={`${a}-${i}`}
              aria-hidden={i >= AUDIENCES.length}
              className="inline-flex items-center gap-2 rounded-full bg-secondary px-4 py-2 text-[14px] font-semibold whitespace-nowrap text-secondary-foreground ring-1 ring-border"
            >
              <LogoMark className="size-3.5" />
              {a}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* --- Titres de section --------------------------------------------------------- */

function SectionHeading({
  eyebrow,
  title,
  children,
  align = "center",
  dark = false,
}: {
  eyebrow: string;
  title: string;
  children?: React.ReactNode;
  align?: "center" | "left";
  dark?: boolean;
}) {
  return (
    <div className={cn("max-w-[720px]", align === "center" && "mx-auto text-center")}>
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[12px] font-bold tracking-[0.02em]",
          dark ? "bg-white/[0.07] text-brand-300 ring-1 ring-white/10" : "bg-brand-50 text-brand-700 ring-1 ring-brand-100",
        )}
      >
        <Sparkles className="size-3" />
        {eyebrow}
      </span>
      <h2
        className={cn(
          "mt-5 text-[32px] leading-[1.08] font-extrabold tracking-[-0.04em] text-balance sm:text-[44px]",
          dark ? "text-white" : "text-foreground",
        )}
      >
        {title}
      </h2>
      {children && (
        <p className={cn("mt-4 text-[16px] leading-relaxed text-balance", dark ? "text-white/60" : "text-muted-foreground")}>{children}</p>
      )}
    </div>
  );
}

/* --- Fonctionnalités ----------------------------------------------------------- */

const FEATURES = [
  {
    n: "01",
    tag: "Avant l'appel",
    title: "Prépare ton rendez-vous en deux minutes.",
    text: "Note le prospect, l'objectif, l'offre et les points à aborder. L'extension récupère ta préparation dès que la visio commence.",
    points: ["Tous les champs sont facultatifs", "Une préparation par rendez-vous", "Liée au bon copilote et à la bonne offre"],
    visual: <PrepVisual />,
  },
  {
    n: "02",
    tag: "Pendant l'appel",
    title: "La bonne réplique, au bon moment.",
    text: "Le prompteur s'affiche en haut de ta réunion. Il repère les objections, les questions à poser et les signaux d'achat, et te donne la phrase à dire.",
    points: ["Mots importants en gras pour lire d'un coup d'œil", "Bouton « Aide » pour une suggestion à la demande", "Épingle ce qui compte, retrouve l'historique"],
    visual: <SuggestionsVisual />,
  },
  {
    n: "03",
    tag: "Ton copilote",
    title: "Il vend comme toi, pas comme un robot.",
    text: "Choisis un modèle (découverte, closing, négociation, démo) puis règle le ton, les comportements et tes propres consignes.",
    points: ["Plusieurs copilotes selon le type de rendez-vous", "Tes offres et leurs objections", "Ta base de connaissances : scripts, études de cas, témoignages"],
    visual: <CopilotVisual />,
  },
  {
    n: "04",
    tag: "Après l'appel",
    title: "Tout est retrouvable, rien ne se perd.",
    text: "Chaque rendez-vous garde sa transcription et les suggestions affichées. Tu sais ce qui a été dit et ce que ton copilote t'a proposé.",
    points: ["Transcription par interlocuteur", "Suggestions jugées utiles ou non", "Durée de conservation réglable"],
    visual: <AfterVisual />,
  },
];

function Features() {
  return (
    <section id="fonctionnalites" className="mx-auto max-w-[1180px] scroll-mt-24 px-5 pt-28 sm:px-8">
      <SectionHeading eyebrow="Fonctionnalités" title="Avant, pendant et après chaque rendez-vous.">
        Tout ce qu&apos;il faut pour arriver préparé, rester serein face aux objections et garder une trace de chaque échange.
      </SectionHeading>

      <div className="mt-16 flex flex-col gap-6">
        {FEATURES.map((f, i) => (
          <article
            key={f.n}
            className="grid items-center gap-10 overflow-hidden rounded-[32px] bg-background p-6 ring-1 ring-border sm:p-10 lg:grid-cols-2 lg:gap-14 lg:p-14"
          >
            <div className={cn(i % 2 === 1 && "lg:order-2")}>
              <div className="flex items-center gap-3">
                <span className="text-[13px] font-extrabold text-brand-500 tabular-nums">{f.n}</span>
                <span className="h-px w-8 bg-brand-200" />
                <span className="text-[13px] font-bold text-muted-foreground">{f.tag}</span>
              </div>
              <h3 className="mt-4 text-[28px] leading-[1.1] font-extrabold tracking-[-0.035em] text-balance sm:text-[34px]">{f.title}</h3>
              <p className="mt-4 text-[15.5px] leading-relaxed text-muted-foreground">{f.text}</p>
              <ul className="mt-6 flex flex-col gap-2.5">
                {f.points.map((p) => (
                  <li key={p} className="flex items-start gap-2.5 text-[14.5px] font-medium">
                    <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-full bg-brand-900 text-white">
                      <Check className="size-3" />
                    </span>
                    {p}
                  </li>
                ))}
              </ul>
            </div>
            <div className={cn("relative", i % 2 === 1 && "lg:order-1")}>{f.visual}</div>
          </article>
        ))}
      </div>
    </section>
  );
}

/** Cadre commun des visuels : fond menthe, lueur, étiquette « Exemple ». */
function VisualFrame({ children, dark = false }: { children: React.ReactNode; dark?: boolean }) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-[24px] p-5 sm:p-8",
        dark ? "bg-[#0d1512] ring-1 ring-white/10" : "bg-[linear-gradient(160deg,var(--brand-50),var(--card)_60%)] ring-1 ring-brand-100",
      )}
    >
      <div
        className={cn(
          "pointer-events-none absolute -top-24 -right-24 size-72 rounded-full blur-3xl",
          dark ? "bg-brand-500/25" : "bg-brand-200/50",
        )}
      />
      <span
        className={cn(
          "absolute top-4 right-4 z-10 rounded-full px-2 py-0.5 text-[10.5px] font-bold tracking-[0.04em] uppercase",
          dark ? "bg-white/[0.08] text-white/50" : "bg-white/80 text-muted-foreground ring-1 ring-border",
        )}
      >
        Exemple
      </span>
      <div className="relative">{children}</div>
    </div>
  );
}

function PrepVisual() {
  const rows = [
    { icon: UserRoundCheck, label: "Prospect", value: "Camille, fondatrice d'un studio de design" },
    { icon: Target, label: "Objectif", value: "Valider le besoin et proposer l'accompagnement" },
    { icon: Briefcase, label: "Offre", value: "Accompagnement 3 mois" },
  ];
  return (
    <VisualFrame>
      <div className="rounded-2xl bg-card p-5 shadow-[var(--shadow-lg)] ring-1 ring-border">
        <div className="flex items-center gap-2.5">
          <span className="grid size-9 place-items-center rounded-xl bg-brand-900 text-white">
            <CalendarCheck className="size-4" />
          </span>
          <div>
            <p className="text-[14px] font-bold">Rendez-vous de découverte</p>
            <p className="text-[12px] text-muted-foreground">Préparation</p>
          </div>
          <span className="ml-auto rounded-full bg-brand-50 px-2.5 py-1 text-[11.5px] font-bold text-brand-700 ring-1 ring-brand-100">Prête</span>
        </div>
        <dl className="mt-5 flex flex-col gap-3">
          {rows.map((r) => (
            <div key={r.label} className="flex items-start gap-3 rounded-xl bg-background px-3.5 py-3 ring-1 ring-border">
              <r.icon className="mt-0.5 size-4 shrink-0 text-brand-600" />
              <div>
                <dt className="text-[11.5px] font-semibold text-muted-foreground">{r.label}</dt>
                <dd className="text-[13.5px] font-semibold">{r.value}</dd>
              </div>
            </div>
          ))}
        </dl>
        <div className="mt-4 rounded-xl border border-dashed border-brand-200 px-3.5 py-3">
          <p className="text-[11.5px] font-semibold text-muted-foreground">Points à aborder</p>
          <ul className="mt-1.5 flex flex-col gap-1 text-[13px]">
            {["Budget prévu pour le trimestre", "Qui décide avec elle ?", "Date de démarrage souhaitée"].map((p) => (
              <li key={p} className="flex items-center gap-2">
                <span className="size-1.5 rounded-full bg-brand-400" />
                {p}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </VisualFrame>
  );
}

function SuggestionsVisual() {
  const cards: { kind: SuggestionKind; text: string }[] = [
    { kind: "objection", text: "Avant de parler prix, qu'est-ce qui te ferait dire que c'est un **bon investissement** ?" },
    { kind: "buying_signal", text: "Elle demande la date de démarrage : propose de **caler le lancement** maintenant." },
    { kind: "question", text: "Qui d'autre **participe à la décision** de ton côté ?" },
  ];
  return (
    <VisualFrame dark>
      <div className="flex flex-col gap-3">
        {cards.map((c, i) => (
          <div
            key={c.kind}
            className={cn("rounded-2xl bg-white/[0.04] p-4 ring-1 ring-white/10 backdrop-blur", i === 0 && "bg-white/[0.07] ring-brand-400/30")}
            style={{ boxShadow: `inset 3px 0 0 ${KIND_COLORS[c.kind]}` }}
          >
            <span className="text-[11px] font-bold tracking-[0.08em] uppercase" style={{ color: KIND_COLORS[c.kind] }}>
              {SUGGESTION_KINDS[c.kind].label}
            </span>
            <p className="mt-1.5 text-[14.5px] leading-snug font-medium text-white/85">
              {c.text.split(/(\*\*[^*]+\*\*)/g).map((part, j) =>
                part.startsWith("**") ? (
                  <strong key={j} className="font-extrabold text-white">
                    {part.slice(2, -2)}
                  </strong>
                ) : (
                  <span key={j}>{part}</span>
                ),
              )}
            </p>
          </div>
        ))}
      </div>
      <div className="mt-5 flex flex-wrap gap-1.5">
        {(Object.keys(SUGGESTION_KINDS) as SuggestionKind[]).map((k) => (
          <span key={k} className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.05] px-2.5 py-1 text-[11.5px] font-medium text-white/60 ring-1 ring-white/10">
            <span className="size-1.5 rounded-full" style={{ background: KIND_COLORS[k] }} />
            {SUGGESTION_KINDS[k].label}
          </span>
        ))}
      </div>
    </VisualFrame>
  );
}

function CopilotVisual() {
  const enabled = new Set(["dig_objections", "highlight_buying_signals", "no_discount"]);
  return (
    <VisualFrame>
      <div className="rounded-2xl bg-card p-5 shadow-[var(--shadow-lg)] ring-1 ring-border">
        <div className="flex items-center gap-3">
          <CopilotOrb size={40} />
          <div>
            <p className="text-[14px] font-bold">Copilote de closing</p>
            <p className="text-[12px] text-muted-foreground">Ton : direct et professionnel</p>
          </div>
        </div>
        <ul className="mt-5 flex flex-col gap-2">
          {COPILOT_BEHAVIORS.slice(0, 5).map((b) => {
            const on = enabled.has(b.key);
            return (
              <li key={b.key} className="flex items-center justify-between gap-3 rounded-xl bg-background px-3.5 py-2.5 ring-1 ring-border">
                <span className="text-[13px] font-medium">{b.label}</span>
                <span className={cn("relative h-5 w-9 shrink-0 rounded-full transition-colors", on ? "bg-brand-500" : "bg-input")}>
                  <span className={cn("absolute top-0.5 size-4 rounded-full bg-white shadow-sm", on ? "right-0.5" : "left-0.5")} />
                </span>
              </li>
            );
          })}
        </ul>
        <div className="mt-4 flex flex-wrap gap-1.5">
          {["Offre : Accompagnement 3 mois", "Script de découverte", "Étude de cas"].map((t) => (
            <span key={t} className="inline-flex items-center gap-1.5 rounded-full bg-brand-50 px-2.5 py-1 text-[11.5px] font-semibold text-brand-800 ring-1 ring-brand-100">
              <FileText className="size-3" />
              {t}
            </span>
          ))}
        </div>
      </div>
    </VisualFrame>
  );
}

function AfterVisual() {
  const lines = [
    { who: "Prospect", text: "Franchement, le format me plaît, mais je dois en parler à mon associé." },
    { who: "Toi", text: "Bien sûr. Qu'est-ce qui pourrait le faire hésiter, d'après toi ?" },
    { who: "Prospect", text: "Surtout le timing, on lance une nouvelle offre en janvier." },
  ];
  return (
    <VisualFrame>
      <div className="rounded-2xl bg-card p-5 shadow-[var(--shadow-lg)] ring-1 ring-border">
        <div className="flex items-center justify-between">
          <p className="text-[14px] font-bold">Transcription</p>
          <span className="rounded-full bg-secondary px-2.5 py-1 text-[11.5px] font-semibold text-muted-foreground">Appel terminé</span>
        </div>
        <ul className="mt-4 flex flex-col gap-3">
          {lines.map((l, i) => (
            <li key={i} className={cn("flex flex-col gap-1", l.who === "Toi" && "items-end")}>
              <span className="text-[11px] font-bold text-muted-foreground">{l.who}</span>
              <span
                className={cn(
                  "max-w-[88%] rounded-2xl px-3.5 py-2 text-[13px] leading-snug",
                  l.who === "Toi" ? "rounded-br-md bg-brand-900 text-white" : "rounded-bl-md bg-background ring-1 ring-border",
                )}
              >
                {l.text}
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-4 flex items-start gap-3 rounded-xl bg-brand-50 p-3.5 ring-1 ring-brand-100">
          <Lightbulb className="mt-0.5 size-4 shrink-0 text-brand-700" />
          <div>
            <p className="text-[11.5px] font-bold text-brand-700">{SUGGESTION_KINDS.key_info.label}</p>
            <p className="text-[13px] font-medium text-brand-900">Lancement d&apos;une nouvelle offre en janvier : décision à deux.</p>
          </div>
          <BadgeCheck className="ml-auto size-4 shrink-0 text-brand-500" aria-label="Jugée utile" />
        </div>
      </div>
    </VisualFrame>
  );
}

/* --- Étapes -------------------------------------------------------------------- */

const STEPS = [
  {
    icon: Rocket,
    title: "Crée ton espace",
    text: "Réponds à quelques questions sur ton activité et ton offre. Ton copilote part de là.",
  },
  {
    icon: Puzzle,
    title: "Installe l'extension",
    text: "Ajoute l'extension Chrome et associe-la à ton compte, sans ressaisir de mot de passe.",
  },
  {
    icon: MousePointerClick,
    title: "Lance ton rendez-vous",
    text: "Ouvre ta réunion Google Meet, choisis ta préparation, accepte l'écran de consentement : c'est parti.",
  },
];

function Steps() {
  return (
    <section id="comment-ca-marche" className="mx-auto max-w-[1180px] scroll-mt-24 px-5 pt-28 sm:px-8">
      <SectionHeading eyebrow="Comment ça marche" title="Prêt en trois étapes.">
        Pas d&apos;installation compliquée, pas de logiciel à ouvrir à côté : tout se passe dans ton navigateur.
      </SectionHeading>
      <ol className="relative mt-14 grid gap-4 md:grid-cols-3">
        {STEPS.map((s, i) => (
          <li key={s.title} className="relative rounded-[28px] bg-background p-7 ring-1 ring-border">
            <div className="flex items-center justify-between">
              <span className="grid size-12 place-items-center rounded-2xl bg-brand-900 text-white shadow-[0_10px_24px_-8px_rgb(12_58_43/0.6)]">
                <s.icon className="size-5" />
              </span>
              <span className="text-[44px] leading-none font-extrabold tracking-[-0.05em] text-brand-100 tabular-nums">{i + 1}</span>
            </div>
            <h3 className="mt-6 text-[19px] font-extrabold tracking-[-0.02em]">{s.title}</h3>
            <p className="mt-2 text-[14.5px] leading-relaxed text-muted-foreground">{s.text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

/* --- Pour qui ------------------------------------------------------------------ */

const PERSONAS = [
  { icon: UsersRound, title: "Agences", text: "Défends la valeur de tes prestations face aux comparaisons de prix." },
  { icon: Briefcase, title: "Consultants", text: "Mène des découvertes plus profondes et repère les vrais enjeux." },
  { icon: GraduationCap, title: "Coachs", text: "Accompagne la décision sans forcer, avec les bons mots." },
  { icon: Handshake, title: "Closers", text: "Garde la main sur les objections, appel après appel." },
  { icon: Target, title: "Freelances B2B", text: "Vends seul·e sans perdre le fil, même en fin de journée." },
];

function Audiences() {
  return (
    <section className="mx-auto max-w-[1180px] px-5 pt-28 sm:px-8">
      <SectionHeading eyebrow="Pour qui" title="Pour celles et ceux qui vendent leur expertise." />
      <div className="mt-12 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {PERSONAS.map((p) => (
          <div key={p.title} className="group rounded-[24px] bg-card p-6 ring-1 ring-border transition-shadow hover:shadow-[var(--shadow-lg)]">
            <span className="grid size-10 place-items-center rounded-xl bg-brand-50 text-brand-700 ring-1 ring-brand-100 transition-colors group-hover:bg-brand-900 group-hover:text-white">
              <p.icon className="size-[18px]" />
            </span>
            <h3 className="mt-5 text-[16px] font-extrabold tracking-[-0.02em]">{p.title}</h3>
            <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted-foreground">{p.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

/* --- Confidentialité ----------------------------------------------------------- */

const PRIVACY = [
  { icon: ShieldCheck, title: "Consentement d'abord", text: "Aucune écoute sans ton action explicite, après un écran de consentement." },
  { icon: MicOff, title: "Aucun audio conservé", text: "Le son sert à la transcription en direct. L'audio brut n'est jamais stocké." },
  { icon: EyeOff, title: "Visible uniquement par toi", text: "Le copilote s'affiche dans ton navigateur, pas dans la réunion de ton prospect." },
  { icon: Lock, title: "Tes données restent à toi", text: "Chaque espace est isolé : personne d'autre ne voit tes appels, tes offres ou tes documents." },
  { icon: KeyRound, title: "Aucune clé exposée", text: "L'extension n'utilise que des accès temporaires, renouvelés automatiquement." },
];

function Privacy() {
  return (
    <section id="confidentialite" className="scroll-mt-24 p-2 pt-28 sm:p-3 sm:pt-28">
      <div className="relative overflow-hidden rounded-[28px] bg-[#0d1512] px-5 py-20 sm:rounded-[36px] sm:px-8 sm:py-24">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_60%_at_0%_0%,rgb(31_174_122/0.3),transparent_65%)]" />
        <div className="relative mx-auto grid max-w-[1180px] gap-12 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-center">
          <div>
            <SectionHeading eyebrow="Confidentialité" title="Discret pour ton prospect. Sûr pour toi." align="left" dark>
              Un copilote qui écoute tes rendez-vous doit être irréprochable. Voici nos règles, appliquées dans le produit.
            </SectionHeading>
            <div className="mt-10 flex items-center gap-4">
              <CopilotOrb size={56} state="idle" />
              <p className="max-w-[320px] text-[13px] leading-relaxed text-white/45">
                L&apos;écran de consentement est une aide : pense à informer tes interlocuteurs selon les règles qui s&apos;appliquent à toi.
              </p>
            </div>
          </div>
          <ul className="grid gap-3 sm:grid-cols-2">
            {PRIVACY.map((p, i) => (
              <li key={p.title} className={cn("rounded-[22px] bg-white/[0.04] p-5 ring-1 ring-white/10", i === PRIVACY.length - 1 && "sm:col-span-2")}>
                <p.icon className="size-5 text-brand-400" />
                <h3 className="mt-4 text-[15.5px] font-bold text-white">{p.title}</h3>
                <p className="mt-1.5 text-[13.5px] leading-relaxed text-white/55">{p.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/* --- Bientôt disponible -------------------------------------------------------- */

function Upcoming() {
  const items = [
    { icon: BarChart3, title: "Performances", text: "Suivre l'évolution de tes rendez-vous au fil des semaines." },
    { icon: GraduationCap, title: "Coaching après l'appel", text: "Des pistes concrètes pour progresser, tirées de tes propres appels." },
  ];
  return (
    <section className="mx-auto max-w-[1180px] px-5 pt-28 sm:px-8">
      <div className="grid gap-4 rounded-[32px] bg-background p-6 ring-1 ring-border sm:p-10 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:items-center">
        <div>
          <span className="rounded-full bg-secondary px-3 py-1 text-[12px] font-bold text-muted-foreground ring-1 ring-border">Bientôt disponible</span>
          <h2 className="mt-4 text-[26px] leading-[1.1] font-extrabold tracking-[-0.035em] sm:text-[32px]">La suite, en préparation.</h2>
          <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">Ces fonctionnalités ne sont pas encore disponibles. Les membres de la bêta les verront arriver en premier.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {items.map((it) => (
            <div key={it.title} className="rounded-[22px] border border-dashed border-input bg-card p-5">
              <it.icon className="size-5 text-muted-foreground" />
              <h3 className="mt-4 text-[15.5px] font-bold">{it.title}</h3>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted-foreground">{it.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* --- FAQ ----------------------------------------------------------------------- */

const FAQ = [
  {
    q: "Qu'est-ce que SwayCall ?",
    a: "Un copilote commercial en temps réel pour tes rendez-vous Google Meet. Une extension Chrome affiche des suggestions pendant l'appel, et ton espace web garde tes préparations, tes offres, tes copilotes et l'historique de tes appels.",
  },
  {
    q: "Avec quels outils de visio ça fonctionne ?",
    a: "Google Meet, dans Google Chrome. D'autres plateformes pourront suivre, mais rien n'est encore annoncé.",
  },
  {
    q: "Mon prospect voit-il le copilote ?",
    a: "Non. Le copilote s'affiche uniquement dans ton navigateur, par-dessus ta réunion. Il n'apparaît pas dans la réunion de tes interlocuteurs. Évite simplement de partager l'onglet de la réunion à l'écran.",
  },
  {
    q: "Est-ce que mes appels sont enregistrés ?",
    a: "L'audio brut n'est jamais conservé. Seule la transcription texte est enregistrée dans ton espace, et tu choisis sa durée de conservation dans les paramètres.",
  },
  {
    q: "Puis-je poser des questions au copilote pendant l'appel ?",
    a: "Pas de chat pendant l'appel : il te distrairait. Le bouton « Aide » te propose une suggestion à la demande, sans rien taper.",
  },
  {
    q: "Combien ça coûte ?",
    a: "SwayCall est en bêta privée, accessible sur invitation. Les tarifs ne sont pas encore annoncés.",
  },
];

function Faq() {
  return (
    <section id="faq" className="mx-auto max-w-[860px] scroll-mt-24 px-5 pt-28 sm:px-8">
      <SectionHeading eyebrow="FAQ" title="Les questions qu'on nous pose." />
      <div className="mt-12 flex flex-col gap-2.5">
        {FAQ.map((f) => (
          <details key={f.q} className="group rounded-[20px] bg-background ring-1 ring-border open:bg-card open:shadow-[var(--shadow-md)]">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-6 py-5 text-[15.5px] font-bold tracking-[-0.01em] [&::-webkit-details-marker]:hidden">
              {f.q}
              <span className="grid size-7 shrink-0 place-items-center rounded-full bg-card ring-1 ring-border transition-transform group-open:rotate-180 group-open:bg-brand-900 group-open:text-white group-open:ring-brand-900">
                <ChevronDown className="size-4" />
              </span>
            </summary>
            <p className="px-6 pb-6 text-[14.5px] leading-relaxed text-muted-foreground">{f.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

/* --- Appel final --------------------------------------------------------------- */

function FinalCta({ primary }: { primary: { href: string; label: string } }) {
  return (
    <section className="p-2 pt-28 sm:p-3 sm:pt-28">
      <div className="relative overflow-hidden rounded-[28px] bg-[#0d1512] px-5 py-20 text-center sm:rounded-[36px] sm:py-28">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_80%_at_50%_100%,rgb(31_174_122/0.45),transparent_70%)]" />
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgb(255_255_255/0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.04)_1px,transparent_1px)] bg-[size:56px_56px] [mask-image:radial-gradient(ellipse_at_50%_100%,black_15%,transparent_65%)]" />
        <div className="relative mx-auto flex max-w-[720px] flex-col items-center">
          <CopilotOrb size={84} />
          <h2 className="mt-8 text-[34px] leading-[1.06] font-extrabold tracking-[-0.045em] text-balance text-white sm:text-[52px]">
            Ton prochain rendez-vous mérite un copilote.
          </h2>
          <p className="mt-5 max-w-[520px] text-[16px] leading-relaxed text-balance text-white/60">
            Rejoins la bêta privée et prépare ton premier appel avec SwayCall.
          </p>
          <div className="mt-9">
            <CtaButton href={primary.href} size="lg">
              {primary.label}
              <ArrowRight className="size-4" />
            </CtaButton>
          </div>
        </div>
      </div>
    </section>
  );
}

/* --- Pied de page -------------------------------------------------------------- */

function Footer({ signedIn }: { signedIn: boolean }) {
  return (
    <footer className="mx-auto max-w-[1180px] px-5 pt-16 pb-10 sm:px-8">
      <div className="flex flex-col gap-10 border-b border-border pb-10 md:flex-row md:items-start md:justify-between">
        <div className="max-w-[320px]">
          <Logo />
          <p className="mt-4 text-[13.5px] leading-relaxed text-muted-foreground">
            Un copilote pendant tes appels. Un coach commercial après tes rendez-vous.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-10 text-[13.5px]">
          <div>
            <p className="font-bold">Produit</p>
            <ul className="mt-3 flex flex-col gap-2 text-muted-foreground">
              {NAV.map((n) => (
                <li key={n.href}>
                  <a href={n.href} className="hover:text-foreground">
                    {n.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="font-bold">Compte</p>
            <ul className="mt-3 flex flex-col gap-2 text-muted-foreground">
              {signedIn ? (
                <li>
                  <Link href="/accueil" className="hover:text-foreground">
                    Mon espace
                  </Link>
                </li>
              ) : (
                <>
                  <li>
                    <Link href="/connexion" className="hover:text-foreground">
                      Se connecter
                    </Link>
                  </li>
                  <li>
                    <Link href="/inscription" className="hover:text-foreground">
                      Rejoindre la bêta
                    </Link>
                  </li>
                </>
              )}
            </ul>
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 pt-6 text-[12.5px] text-muted-foreground">
        <span>© {new Date().getFullYear()} SwayCall</span>
        <span className="inline-flex items-center gap-1.5">
          <span className="size-1.5 rounded-full bg-brand-500" />
          Bêta privée
        </span>
      </div>
    </footer>
  );
}
