import Link from "next/link";
import { ArrowRight, ChevronDown, Play, Sparkles } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { CopilotOrb } from "@/components/brand/copilot-orb";
import { cn } from "@/lib/utils";
import { CtaButton } from "./cta-button";
import { HeroPreview } from "./hero-preview";
import { PersonaGallery, type Persona } from "./persona-gallery";
import { HowItWorks } from "./how-it-works";
import { FeatureShowcase } from "./feature-showcase";
import { PlatformShowcase } from "./platform-showcase";

/*
 * Page d'accueil publique de SwayCall, alignée sur le positionnement validé par Ires :
 * « plateforme de développement commercial », promesse business (l'IA est le moyen, pas la promesse),
 * 4 piliers (Préparer, Convaincre, Analyser, Progresser).
 * Structure inspirée des sites SaaS de référence (hero + aperçu produit, bandeau, chiffres, fonctionnalités
 * numérotées, étapes, confiance, FAQ, appel final), dans la DA SwayCall : cadre sombre vert, Manrope, tokens.
 * Aucune fausse preuve sociale : pas de logos clients, pas d'avis, pas de nombre d'utilisateurs.
 */

const NAV = [
  { href: "#piliers", label: "La plateforme" },
  { href: "#comment-ca-marche", label: "Comment ça marche" },
  { href: "#faq", label: "FAQ" },
];

export function LandingPage({ signedIn }: { signedIn: boolean }) {
  const primary = signedIn ? { href: "/accueil", label: "Ouvrir mon espace" } : { href: "/liste-attente", label: "Rejoindre la liste d'attente" };

  return (
    <div className="sc-landing min-h-svh bg-card">
      <main>
        <Hero signedIn={signedIn} primary={primary} />
        <Audiences />

        <section id="fonctionnalites" className="mx-auto max-w-[1304px] scroll-mt-24 px-2 pt-16 sm:px-3 sm:pt-28">
          <div className="px-3 sm:px-4 lg:px-6">
            <FeatureShowcase heading={<SectionHeading eyebrow="Fonctionnalités" title="Arrête de perdre des contrats que tu aurais dû signer." align="left" />} />
          </div>
        </section>

        <section id="piliers" className="mx-auto max-w-[1304px] scroll-mt-24 px-2 pt-16 sm:px-3 sm:pt-28">
          <div className="px-3 sm:px-4 lg:px-6">
            <div className="grid gap-5 lg:grid-cols-2 lg:items-end lg:gap-14">
              <SectionHeading eyebrow="La plateforme" title="Une plateforme, deux leviers pour signer plus." align="left" />
              <p className="px-3 text-[16px] leading-relaxed text-pretty text-muted-foreground sm:px-0 lg:max-w-[520px] lg:justify-self-end">
                Prépare tes rendez-vous et retrouve tes échanges dans l&apos;app web. Pendant tes appels Google Meet, l&apos;extension Chrome affiche le
                prompteur et la transcription dans ton navigateur.
              </p>
            </div>
            <div className="mt-8 sm:mt-10">
              <PlatformShowcase />
            </div>
          </div>
          <SectionCta primary={primary} />
        </section>

        <Steps />
        <Upcoming />
        <FinalCta primary={primary} />
        <Faq signedIn={signedIn} />
      </main>

      <Footer signedIn={signedIn} />
    </div>
  );
}

/* --- En-tête ----------------------------------------------------------------- */

/** Barre de navigation posée en haut du hero : logo, liens regroupés dans une pilule en verre, bouton à droite. */
function Header({ signedIn, primary }: { signedIn: boolean; primary: { href: string; label: string } }) {
  return (
    <header className="absolute inset-x-0 top-0 z-20 mx-auto flex max-w-[1180px] items-center gap-4 px-5 pt-5 sm:px-8 sm:pt-7">
      <Link href="/" aria-label="SwayCall, accueil" className="shrink-0">
        <Logo onDark />
      </Link>

      <nav
        aria-label="Sections"
        className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-0.5 rounded-full bg-white/[0.04] p-1 shadow-[inset_0_1px_0_rgb(255_255_255/0.08)] ring-1 ring-white/10 backdrop-blur-md lg:flex"
      >
        <a href="#" className="rounded-full bg-white/[0.09] px-4 py-1.5 text-[13.5px] font-semibold text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.12)]">
          Accueil
        </a>
        {NAV.map((n) => (
          <a key={n.href} href={n.href} className="rounded-full px-4 py-1.5 text-[13.5px] font-medium text-white/60 transition-colors hover:text-white">
            {n.label}
          </a>
        ))}
      </nav>

      <div className="ml-auto flex items-center gap-1">
        {!signedIn && (
          <Link href="/connexion" className="hidden rounded-full px-3.5 py-2 text-[13.5px] font-semibold text-white/75 transition-colors hover:text-white sm:block">
            Se connecter
          </Link>
        )}
        <Link
          href={primary.href}
          className="rounded-full bg-white/[0.06] px-4 py-2 text-[13.5px] font-semibold text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.1)] ring-1 ring-white/15 backdrop-blur-md transition-colors hover:bg-white/[0.12]"
        >
          {/* Libellé court dans la barre : le libellé complet chevaucherait la navigation centrée. */}
          {signedIn ? primary.label : "Liste d'attente"}
        </Link>
      </div>
    </header>
  );
}

/* --- Hero -------------------------------------------------------------------- */

function Hero({ signedIn, primary }: { signedIn: boolean; primary: { href: string; label: string } }) {
  return (
    <section className="px-2 pt-2 sm:px-3 sm:pt-3">
      <div className="relative isolate overflow-hidden rounded-[28px] bg-[#06100c] text-white sm:rounded-[36px] lg:rounded-[40px]">
        <HeroBackdrop />
        <Header signedIn={signedIn} primary={primary} />

        {/* Mesures calées sur le modèle de référence : conteneur 960 px, titre 38 → 68 px et sous-titre 18 px comme Trendtrack et Limova */}
        <div className="relative mx-auto flex max-w-[960px] flex-col items-center px-5 pt-30 text-center sm:pt-36 lg:pt-39">
          <span className="sc-appear inline-flex h-8.5 items-center gap-2 rounded-full bg-white/[0.05] pr-3 pl-3 text-[13px] leading-none font-medium text-white/80 shadow-[inset_0_1px_0_rgb(255_255_255/0.08)] ring-1 ring-white/10 backdrop-blur [animation-delay:80ms] sm:pl-1.5">
            <span className="hidden h-5.5 items-center gap-1.5 rounded-full bg-brand-500/20 px-2 text-[12px] font-bold text-brand-300 ring-1 ring-brand-400/30 sm:inline-flex">
              <span className="size-1.5 rounded-full bg-brand-400" />
              Bêta privée
            </span>
            La plateforme de développement commercial
          </span>

          <h1 className="sc-appear mt-7 bg-[linear-gradient(180deg,#fff_35%,rgb(255_255_255/0.7))] bg-clip-text text-[38px] leading-[1.1] font-extrabold md:text-[68px] tracking-[-0.04em] text-balance text-transparent [animation-delay:160ms]">
            Fais de tes{" "}
            {/* Logo Google Meet en tuile carrée : jamais étiré (taille fixe, object-contain) */}
            <span
              aria-hidden="true"
              className="relative inline-grid size-[0.98em] translate-y-[-0.06em] place-items-center overflow-hidden rounded-[0.24em] bg-white align-middle shadow-[0_0_0_0.05em_rgb(255_255_255/0.85),0_0.18em_0.5em_-0.1em_rgb(0_0_0/0.55),0_0_0.6em_rgb(95_227_201/0.25)]"
            >
              {/* eslint-disable-next-line @next/next/no-img-element -- petite icône statique, pas besoin de next/image */}
              <img src="/landing/logos/google-meet.png" alt="" width={192} height={192} className="size-full object-contain" />
            </span>{" "}
            {/* Trait d'union insécable : « rendez-vous » ne se coupe pas en fin de ligne */}
            rendez&#8209;vous ton meilleur levier de croissance.
          </h1>

          <p className="sc-appear mt-6 max-w-[42ch] text-[18px] leading-[1.5] text-pretty text-white/[0.73] [animation-delay:240ms]">
            Prépare tes rendez-vous, trouve les bons mots face aux objections et progresse après chaque appel.
          </p>

          <div className="sc-appear mt-8 flex flex-col items-center gap-3 [animation-delay:320ms] sm:flex-row">
            <CtaButton href={primary.href} size="lg" variant="light">
              {primary.label}
              <ArrowRight className="size-4" />
            </CtaButton>
            <a
              href="#piliers"
              className="inline-flex h-12 items-center gap-2 rounded-full bg-white/[0.06] px-6 text-[15px] font-semibold text-white/85 shadow-[inset_0_1px_0_rgb(255_255_255/0.1)] ring-1 ring-white/15 backdrop-blur transition-colors hover:bg-white/[0.1] hover:text-white"
            >
              <Play className="size-3.5 fill-current" />
              Voir comment ça marche
            </a>
          </div>
        </div>

        {/* Visuel : hauteur visible 300 / 380 / 420 px, la fenêtre file sous le bord du hero */}
        <div className="sc-appear relative mx-auto mt-12 h-[300px] max-w-[1136px] px-3 [--appear-y:48px] [animation-delay:420ms] sm:mt-14 sm:h-[380px] sm:px-6 lg:h-[420px]">
          <HeroPreview />
        </div>
      </div>
    </section>
  );
}

/** Fond du hero : base sombre, champ de lumière verte qui monte du bas en ondulant, quadrillage qui s'efface vers le haut, grain. */
function HeroBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden [--field-ceiling:490px] sm:[--field-ceiling:590px] lg:[--field-ceiling:640px]">
      {/* Champ lumineux : dégradé plein en bas, bord supérieur ondulant (nappes floues qui dérivent lentement) */}
      <div className="absolute inset-x-0 bottom-0 h-(--field-ceiling) bg-[linear-gradient(to_top,rgb(31_174_122/0.95),rgb(22_120_86/0.45)_45%,transparent)]" />
      <div className="sc-field absolute bottom-[calc(var(--field-ceiling)*0.3)] left-[-20%] h-[calc(var(--field-ceiling)*0.55)] w-[75%] rounded-[50%] bg-[rgb(31_174_122/0.45)] blur-[90px]" />
      <div className="sc-field absolute right-[-15%] bottom-[calc(var(--field-ceiling)*0.25)] h-[calc(var(--field-ceiling)*0.6)] w-[70%] rounded-[50%] bg-[rgb(63_197_148/0.4)] blur-[100px] [animation-delay:-7s] [animation-direction:reverse]" />
      <div className="sc-field absolute bottom-[calc(var(--field-ceiling)*0.1)] left-[20%] h-[calc(var(--field-ceiling)*0.5)] w-[60%] rounded-[50%] bg-[rgb(95_227_201/0.3)] blur-[90px] [animation-delay:-13s]" />
      {/* Quadrillage 28 px, visible en bas, effacé vers le haut */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,rgb(255_255_255/0.08)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.08)_1px,transparent_1px)] bg-size-[28px_28px] bg-top [mask-image:linear-gradient(to_top,black_18%,transparent_82%)]" />
      {/* Grain */}
      <svg className="absolute inset-0 size-full opacity-[0.2] mix-blend-overlay">
        <filter id="hero-grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#hero-grain)" />
      </svg>
    </div>
  );
}

/* --- Titres de section --------------------------------------------------------- */

function SectionHeading({
  eyebrow,
  title,
  children,
  align = "center",
  dark = false,
  wide = false,
  small = false,
}: {
  eyebrow: string;
  title: string;
  children?: React.ReactNode;
  align?: "center" | "left";
  dark?: boolean;
  wide?: boolean;
  small?: boolean;
}) {
  return (
    <div className={cn(wide ? "max-w-[860px]" : "max-w-[720px]", align === "center" && "mx-auto text-center", !dark && "px-3 sm:px-0")}>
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
          "mt-5 font-extrabold tracking-[-0.04em] text-balance",
          small ? "text-[28px] sm:text-[34px]" : "text-[32px] sm:text-[44px]",
          // Après la taille : tailwind-merge retire un « leading-* » placé avant un « text-[…px] ».
          "leading-[1.08]",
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

/** Rappel d'appel à l'action sous une section, comme sur les sites de référence. */
function SectionCta({ primary }: { primary: { href: string; label: string } }) {
  return (
    <div className="mt-8 flex flex-col items-center gap-3">
      <CtaButton href={primary.href} size="md">
        {primary.label}
        <ArrowRight className="size-4" />
      </CtaButton>
      <span className="text-[12.5px] text-muted-foreground">Accès ouverts progressivement</span>
    </div>
  );
}

/* --- Étapes -------------------------------------------------------------------- */

function Steps() {
  return (
    <section id="comment-ca-marche" className="scroll-mt-24 px-2 pt-12 sm:px-3 sm:pt-20">
      {/* Même cadre que le hero : presque bord à bord, même fond et même grain */}
      {/* overflow-clip et non overflow-hidden : hidden casserait le menu collant (position: sticky) */}
      <div className="relative isolate overflow-clip rounded-[28px] bg-[#06100c] sm:rounded-[36px] lg:rounded-[40px]">
        <svg aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 size-full opacity-[0.2] mix-blend-overlay">
          <filter id="steps-grain">
            <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch" />
            <feColorMatrix type="saturate" values="0" />
          </filter>
          <rect width="100%" height="100%" filter="url(#steps-grain)" />
        </svg>
        <div className="relative mx-auto max-w-[1280px] px-5 pt-12 pb-14 sm:px-10 sm:pt-16 sm:pb-20 lg:px-14">
          {/* Repères fins, comme une grille de mise en page */}
          <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-5 hidden border-l border-white/[0.06] sm:left-10 sm:block lg:left-14" />
          <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-5 hidden border-r border-white/[0.06] sm:right-10 sm:block lg:right-14" />
          <div className="relative grid gap-5 sm:px-3 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:items-start lg:gap-14">
            <h2 className="text-[30px] leading-[1.1] font-semibold tracking-[-0.035em] text-balance text-white sm:text-[40px]">
              De ton activité à ton rendez&#8209;vous, <span className="text-white/45">étape par étape</span>
            </h2>
            <p className="text-[14.5px] leading-relaxed text-white/55 lg:pt-2">
              Pas de formation, pas de configuration compliquée. Ton prochain rendez-vous peut déjà se faire avec SwayCall. Les aperçus sont illustratifs.
            </p>
          </div>
          <div className="relative mt-12 sm:mt-16 sm:px-3">
            <HowItWorks />
          </div>
        </div>
      </div>
    </section>
  );
}

/* --- Pour qui ------------------------------------------------------------------ */

const PERSONAS: Persona[] = [
  { portrait: "freelance", tint: "#dff3ea", title: "Freelances et indépendants", text: "Tu sais faire. SwayCall t'aide à le vendre." },
  { portrait: "founder", tint: "#e1eeea", title: "Fondateurs d'agences", text: "Défends ta valeur quand on te compare au moins cher." },
  { portrait: "provider", tint: "#f6ede1", title: "Prestataires de services", text: "Sites, branding, marketing, e-commerce : transforme tes devis en contrats." },
  { portrait: "consultant", tint: "#e3ebf2", title: "Coachs et consultants", text: "Accompagne la décision sans forcer, avec les bons mots." },
  { portrait: "trainer", tint: "#ece6f4", title: "Formations high ticket", text: "Garde la main sur les objections, appel après appel." },
];

function Audiences() {
  return (
    <section className="mx-auto max-w-[1304px] px-2 pt-12 sm:px-3 sm:pt-20">
      <SectionHeading eyebrow="Pour qui" title="Fait pour ceux qui vendent leur expertise." wide>
        Tu excelles dans ton métier. SwayCall t&apos;aide à le vendre au prix qu&apos;il vaut.
      </SectionHeading>
      <div className="mt-10 sm:mt-12">
        <PersonaGallery personas={PERSONAS} />
      </div>
    </section>
  );
}

/* --- Bientôt disponible -------------------------------------------------------- */

function Upcoming() {
  const items = [
    { art: <PerformanceArt />, title: "Analyse de performance", text: "Tes points forts, tes erreurs et les opportunités manquées, appel après appel." },
    { art: <CoachingArt />, title: "Coaching personnalisé", text: "Des pistes concrètes pour progresser, tirées de tes propres appels." },
    { art: <SimulationArt />, title: "Simulation de rendez-vous", text: "T'entraîner face à un prospect avant les rendez-vous qui comptent." },
  ];
  return (
    <section className="mx-auto max-w-[1304px] px-2 pt-12 sm:px-3 sm:pt-20">
      <div className="mx-auto max-w-[620px] text-center">
        <span className="rounded-full bg-secondary px-3 py-1 text-[12px] font-bold text-muted-foreground ring-1 ring-border">Bientôt disponible</span>
        <h2 className="mt-5 text-[28px] leading-[1.08] font-extrabold tracking-[-0.04em] sm:text-[34px]">Et ce n&apos;est que le début.</h2>
        <p className="mt-3 text-[16px] leading-relaxed text-balance text-muted-foreground">Ces fonctionnalités ne sont pas encore disponibles. Les inscrits de la liste d&apos;attente y auront accès en premier.</p>
      </div>
      <ul className="mt-10 grid gap-3 sm:mt-12 md:grid-cols-3">
        {items.map((it) => (
          <li key={it.title} className="overflow-hidden rounded-[24px] bg-card ring-1 ring-border">
            {/* Aperçu volontairement estompé : la fonctionnalité n'existe pas encore */}
            <div aria-hidden="true" className="relative h-[180px] overflow-hidden bg-[linear-gradient(180deg,#f2f6f4,#fafcfb)]">
              <span className="absolute inset-0 bg-[radial-gradient(rgb(13_40_30/0.07)_1px,transparent_1px)] bg-size-[16px_16px] [mask-image:linear-gradient(to_bottom,black,transparent)]" />
              <div className="absolute inset-0 opacity-70 grayscale-[35%]">{it.art}</div>
            </div>
            <div className="border-t border-border p-6">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-background px-2.5 py-1 text-[11px] font-bold text-muted-foreground ring-1 ring-border">
                <span className="size-1.5 rounded-full bg-[var(--sg-opportunity)]" />
                Bientôt disponible
              </span>
              <h3 className="mt-4 text-[17px] font-bold tracking-[-0.01em]">{it.title}</h3>
              <p className="mt-1.5 text-[14px] leading-relaxed text-muted-foreground">{it.text}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Courbe muette (sans valeurs) : l'analyse d'appels est encore à venir. */
function PerformanceArt() {
  return (
    <div className="absolute inset-x-6 top-6 bottom-0 rounded-t-[16px] bg-white p-4 shadow-[0_20px_40px_-25px_rgb(13_40_30/0.35)] ring-1 ring-border">
      <div className="flex gap-1.5">
        <span className="h-2 w-16 rounded-full bg-secondary" />
        <span className="h-2 w-10 rounded-full bg-secondary" />
      </div>
      <svg viewBox="0 0 240 90" className="mt-3 h-[96px] w-full" preserveAspectRatio="none">
        <defs>
          <linearGradient id="avenir-courbe" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="var(--color-brand-400)" stopOpacity="0.35" />
            <stop offset="1" stopColor="var(--color-brand-400)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d="M0 70 C 30 66 50 52 80 56 S 130 30 160 34 S 210 14 240 10 L240 90 L0 90Z" fill="url(#avenir-courbe)" />
        <path d="M0 70 C 30 66 50 52 80 56 S 130 30 160 34 S 210 14 240 10" fill="none" stroke="var(--color-brand-500)" strokeWidth="2" strokeDasharray="5 5" />
      </svg>
    </div>
  );
}

/** Une réplique annotée, en pointillés : le coaching n'est pas encore disponible. */
function CoachingArt() {
  return (
    <div className="absolute inset-x-6 top-6 space-y-2.5">
      <div className="rounded-[14px] bg-white p-3.5 shadow-[0_20px_40px_-25px_rgb(13_40_30/0.35)] ring-1 ring-border">
        <span className="block h-2 w-3/4 rounded-full bg-secondary" />
        <span className="mt-2 block h-2 w-1/2 rounded-full border-b-2 border-dotted border-[var(--sg-opportunity)] bg-secondary" />
      </div>
      <div className="ml-8 rounded-[14px] border border-dashed border-input bg-white/70 p-3.5">
        <span className="flex items-center gap-1.5">
          <span className="size-1.5 rounded-full bg-[var(--sg-opportunity)]" />
          <span className="h-2 w-20 rounded-full bg-secondary" />
        </span>
        <span className="mt-2 block h-2 w-5/6 rounded-full bg-secondary" />
      </div>
    </div>
  );
}

/** Un prospect d'entraînement face à l'orbe du copilote. */
function SimulationArt() {
  return (
    <div className="absolute inset-x-6 top-6 bottom-0 grid grid-cols-2 gap-2">
      <div className="grid place-items-center rounded-t-[16px] bg-[radial-gradient(80%_80%_at_50%_60%,#d7ebe2,#eef5f1)] ring-1 ring-border">
        <span className="grid size-12 place-items-center rounded-full bg-white text-[18px] font-semibold text-muted-foreground ring-1 ring-border">P</span>
      </div>
      <div className="grid place-items-center rounded-t-[16px] bg-white ring-1 ring-border">
        <CopilotOrb size={44} state="idle" />
      </div>
    </div>
  );
}

/* --- FAQ ----------------------------------------------------------------------- */

const linkClass = "font-semibold text-brand-700 underline decoration-brand-200 underline-offset-4 hover:decoration-brand-600";

/** Réponses courtes, reprises de ce que le produit fait réellement (docs/etat-v0.md). */
function faqItems(signedIn: boolean): { q: string; a: React.ReactNode }[] {
  return [
    {
      q: "Comment SwayCall m'aide pendant un appel ?",
      a: "Une fois l'écoute lancée et le consentement validé, l'extension affiche en haut de ta réunion la réplique à dire face à une objection, une question ou un signal d'achat. Le bouton « Aide » te propose une suggestion à la demande, sans rien taper.",
    },
    {
      q: "Avec quels outils de visio puis-je l'utiliser ?",
      a: "Google Meet, dans Google Chrome, grâce à l'extension SwayCall. D'autres plateformes pourront suivre, mais rien n'est encore annoncé.",
    },
    {
      q: "Mon prospect voit-il le prompteur ?",
      a: "Non. Le prompteur s'affiche uniquement dans ton navigateur, par-dessus ta réunion, pas dans celle de tes interlocuteurs. Évite simplement de partager l'onglet de la réunion à l'écran.",
    },
    {
      q: "Qu'est-ce que je retrouve après l'appel ?",
      a: "Dans l'app web, chaque rendez-vous garde sa transcription texte et les suggestions reçues. L'audio brut n'est jamais conservé. Les analyses de performance arrivent bientôt.",
    },
    {
      q: "Comment rejoindre la bêta ?",
      a: signedIn ? (
        <>
          Tu as déjà ton accès.{" "}
          <Link href="/accueil" className={linkClass}>
            Ouvre ton espace
          </Link>{" "}
          pour préparer ton prochain rendez-vous.
        </>
      ) : (
        <>
          Inscris-toi sur la{" "}
          <Link href="/liste-attente" className={linkClass}>
            liste d&apos;attente
          </Link>
          . Les accès sont ouverts progressivement. Déjà invité ?{" "}
          <Link href="/connexion" className={linkClass}>
            Connecte-toi
          </Link>
          .
        </>
      ),
    },
  ];
}

function Faq({ signedIn }: { signedIn: boolean }) {
  return (
    <section id="faq" className="mx-auto max-w-[1304px] scroll-mt-24 px-2 pt-16 sm:px-3 sm:pt-24">
      <div className="grid gap-8 px-3 sm:px-4 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-14 lg:px-6">
        <SectionHeading eyebrow="FAQ" title="Tes questions, nos réponses." align="left" small />
        <div className="divide-y divide-border border-y border-border">
          {faqItems(signedIn).map((f) => (
            <details key={f.q} className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-[16px] font-bold tracking-[-0.01em] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-500 [&::-webkit-details-marker]:hidden">
                {f.q}
                <span className="grid size-7 shrink-0 place-items-center rounded-full ring-1 ring-border transition-transform group-open:rotate-180">
                  <ChevronDown className="size-4" />
                </span>
              </summary>
              <p className="max-w-[62ch] pb-5 text-[15px] leading-relaxed text-muted-foreground">{f.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

/* --- Appel final --------------------------------------------------------------- */

function FinalCta({ primary }: { primary: { href: string; label: string } }) {
  return (
    <section className="px-2 pt-12 sm:px-3 sm:pt-20">
      {/* Bloc sombre et compact : presque noir, grain du hero, fine trame de points éclairée en haut au centre */}
      <div className="relative isolate overflow-hidden rounded-[28px] bg-[#040806] px-5 py-14 text-center ring-1 ring-white/[0.08] sm:rounded-[36px] sm:py-16 lg:rounded-[40px]">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.16)_1px,transparent_1.2px)] bg-size-[16px_16px] [mask-image:radial-gradient(ellipse_55%_70%_at_50%_0%,black,transparent_75%)]" />
          <div className="absolute top-[-40%] left-1/2 h-[80%] w-[60%] -translate-x-1/2 rounded-[50%] bg-[rgb(31_174_122/0.14)] blur-[90px]" />
          <svg className="absolute inset-0 size-full opacity-[0.2] mix-blend-overlay">
            <filter id="cta-grain">
              <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch" />
              <feColorMatrix type="saturate" values="0" />
            </filter>
            <rect width="100%" height="100%" filter="url(#cta-grain)" />
          </svg>
        </div>
        <div className="relative mx-auto flex max-w-[1000px] flex-col items-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/[0.05] py-1 pr-3.5 pl-1 text-[13px] font-medium text-white/75 ring-1 ring-white/10">
            <span className="rounded-full bg-brand-500/20 px-2 py-0.5 text-[11.5px] font-bold text-brand-300">Bêta privée</span>
            Liste d&apos;attente ouverte
          </span>
          <h2 className="mt-6 text-[30px] leading-[1.1] font-extrabold tracking-[-0.04em] text-white sm:text-[44px] lg:text-[54px]">
            Prêt à transformer ton prochain
            <br className="hidden sm:block" /> rendez&#8209;vous en client ?
          </h2>
          <p className="mt-4 max-w-[520px] text-[16px] leading-relaxed text-balance text-white/60">
            Mieux répondre aujourd&apos;hui. Mieux vendre demain.
          </p>
          <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row">
            <CtaButton href={primary.href} size="lg" variant="light">
              {primary.label}
              <ArrowRight className="size-4" />
            </CtaButton>
            <a
              href="#comment-ca-marche"
              className="inline-flex h-12 items-center gap-2 rounded-full bg-white/[0.06] px-6 text-[15px] font-semibold text-white/85 shadow-[inset_0_1px_0_rgb(255_255_255/0.1)] ring-1 ring-white/15 backdrop-blur transition-colors hover:bg-white/[0.1]"
            >
              Voir comment ça marche
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

/* --- Pied de page -------------------------------------------------------------- */

function Footer({ signedIn }: { signedIn: boolean }) {
  return (
    <footer className="mx-auto mt-16 max-w-[1280px] border-t border-border px-5 pt-14 pb-10 sm:mt-24 sm:px-10">
      <div className="flex flex-col gap-10 border-b border-border pb-10 md:flex-row md:items-start md:justify-between">
        <div className="max-w-[320px]">
          <Logo />
          <p className="mt-4 text-[13.5px] leading-relaxed text-muted-foreground">
            La plateforme de développement commercial des entrepreneurs. Mieux répondre aujourd&apos;hui, mieux vendre demain.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-10 text-[13.5px]">
          <div>
            <p className="font-bold">Produit</p>
            <ul className="mt-3 flex flex-col gap-2 text-muted-foreground">
              {[{ href: "#fonctionnalites", label: "Fonctionnalités" }, ...NAV].map((n) => (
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
                    <Link href="/liste-attente" className="hover:text-foreground">
                      Rejoindre la liste d&apos;attente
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
