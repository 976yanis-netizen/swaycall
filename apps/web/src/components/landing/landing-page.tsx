import Link from "next/link";
import { ArrowRight, ChevronDown, Play } from "lucide-react";
import { CopilotOrb } from "@/components/brand/copilot-orb";
import { CtaButton } from "./cta-button";
import { ScrollSheet } from "./scroll-sheet";
import { SheetMain } from "./sheet-main";
import { HeroPreview } from "./hero-preview";
import { PersonaGallery, type Persona } from "./persona-gallery";
import { HowItWorks } from "./how-it-works";
import { FeatureShowcase } from "./feature-showcase";
import { PlatformShowcase } from "./platform-showcase";
import { tr, type Locale, type T } from "./i18n";
import { LocaleProvider } from "./locale-context";
import { SiteHeader } from "./site-header";
import { SiteMeasure } from "@/components/measure/site-measure";
import { Grain, HeroBackdrop, SectionHeading, SiteFooter } from "./site-shell";

/*
 * Page d'accueil publique de SwayCall, alignée sur le positionnement validé par Ires :
 * « plateforme de développement commercial », promesse business (l'IA est le moyen, pas la promesse),
 * 4 piliers (Préparer, Convaincre, Analyser, Progresser).
 * Structure inspirée des sites SaaS de référence (hero + aperçu produit, bandeau, chiffres, fonctionnalités
 * numérotées, étapes, confiance, FAQ, appel final), dans la DA SwayCall : cadre sombre vert, Manrope, tokens.
 * Aucune fausse preuve sociale : pas de logos clients, pas d'avis, pas de nombre d'utilisateurs.
 */

type Primary = { href: string; label: string; short: string };

/** Appel à l'action principal : liste d'attente, ou espace si déjà connecté. */
export function primaryCta(signedIn: boolean, t: T): Primary {
  return signedIn
    ? {
        href: "/accueil",
        label: t("Ouvrir mon espace", "Open my workspace"),
        short: t("Ouvrir mon espace", "Open my workspace"),
      }
    : {
        href: "/liste-attente",
        label: t("Rejoindre la liste d'attente", "Join the waitlist"),
        short: t("Liste d'attente", "Waitlist"),
      };
}

export function LandingPage({ signedIn, locale = "fr" }: { signedIn: boolean; locale?: Locale }) {
  const t = tr(locale);
  const primary = primaryCta(signedIn, t);

  return (
    <LocaleProvider locale={locale}>
      <div lang={locale} className="sc-landing min-h-svh bg-[#030605]">
        {/* Les comptes connectés ne sont pas comptés. */}
        {!signedIn && <SiteMeasure path={locale === "en" ? "/en" : "/"} />}
        <SheetMain>
          <Hero signedIn={signedIn} primary={primary} t={t} />
          <ScrollSheet>
            <Audiences t={t} />
          </ScrollSheet>

          <section id="fonctionnalites" data-zone="Fonctionnalités" className="mx-auto max-w-[1304px] scroll-mt-24 px-2 pt-16 sm:px-3 sm:pt-28">
            <div className="px-3 sm:px-4 lg:px-6">
              <FeatureShowcase
                heading={
                  <SectionHeading
                    eyebrow={t("Fonctionnalités", "Features")}
                    title={t("Arrête de perdre des contrats que tu aurais dû signer.", "Stop losing deals you should have closed.")}
                    align="left"
                  />
                }
              />
            </div>
          </section>

          <section id="piliers" data-zone="La plateforme" className="mx-auto max-w-[1304px] scroll-mt-24 px-2 pt-16 sm:px-3 sm:pt-28">
            <div className="px-3 sm:px-4 lg:px-6">
              <div className="grid gap-5 lg:grid-cols-2 lg:items-end lg:gap-14">
                <SectionHeading
                  eyebrow={t("La plateforme", "The platform")}
                  title={t("Une plateforme, deux leviers pour signer plus.", "One platform, two levers to close more.")}
                  align="left"
                />
                <p className="px-3 text-[16px] leading-relaxed text-pretty text-muted-foreground sm:px-0 lg:max-w-[520px] lg:justify-self-end">
                  {t(
                    "Prépare tes rendez-vous et retrouve tes échanges dans l'app web. Pendant tes appels Google Meet, l'extension Chrome affiche le prompteur et la transcription dans ton navigateur.",
                    "Prepare your meetings and review your conversations in the web app. During your Google Meet calls, the Chrome extension shows the prompter and the transcript in your browser.",
                  )}
                </p>
              </div>
              <div className="mt-8 sm:mt-10">
                <PlatformShowcase />
              </div>
            </div>
            <SectionCta primary={primary} t={t} />
          </section>

          <Steps t={t} />
          <Upcoming t={t} />
          <FinalCta primary={primary} t={t} />
          <Faq signedIn={signedIn} t={t} />
        </SheetMain>

        <SiteFooter signedIn={signedIn} locale={locale} />
      </div>
    </LocaleProvider>
  );
}

/* --- Hero -------------------------------------------------------------------- */

function Hero({ signedIn, primary, t }: { signedIn: boolean; primary: Primary; t: T }) {
  return (
    <section data-zone="Haut de page">
      {/* Bord à bord, sans marge ni arrondi : c'est la feuille blanche suivante qui s'arrondit au défilement */}
      <div className="relative isolate overflow-hidden bg-[#06100c] text-white">
        <HeroBackdrop />
        <SiteHeader page="home" signedIn={signedIn} primary={primary} />

        {/* Mesures calées sur le modèle de référence : conteneur 960 px, titre 38 → 68 px et sous-titre 18 px comme Trendtrack et Limova */}
        <div className="relative mx-auto flex max-w-[960px] flex-col items-center px-5 pt-30 text-center sm:pt-36 lg:pt-39">
          <span className="sc-appear inline-flex h-8.5 items-center gap-2 rounded-full bg-white/[0.05] pr-3 pl-3 text-[13px] leading-none font-medium text-white/80 shadow-[inset_0_1px_0_rgb(255_255_255/0.08)] ring-1 ring-white/10 backdrop-blur [animation-delay:80ms] sm:pl-1.5">
            <span className="hidden h-5.5 items-center gap-1.5 rounded-full bg-brand-500/20 px-2 text-[12px] font-bold text-brand-300 ring-1 ring-brand-400/30 sm:inline-flex">
              <span className="size-1.5 rounded-full bg-brand-400" />
              {t("Bêta privée", "Private beta")}
            </span>
            {t("La plateforme de développement commercial", "The sales growth platform")}
          </span>

          <h1 className="sc-appear mt-7 bg-[linear-gradient(180deg,#fff_35%,rgb(255_255_255/0.7))] bg-clip-text text-[38px] leading-[1.1] font-extrabold md:text-[64px] tracking-[-0.04em] text-balance text-transparent [animation-delay:160ms]">
            {t("Fais de tes", "Turn your")} {/* Logos Meet et Zoom en tuiles carrées qui se chevauchent, légèrement inclinées en sens opposés pour un effet flottant ; jamais étirés (taille fixe, object-contain) */}
            <span aria-hidden="true" className="relative ml-[0.06em] inline-flex translate-y-[-0.06em] items-center align-middle">
              <span className="relative z-10 inline-grid size-[0.86em] -rotate-[7deg] place-items-center overflow-hidden rounded-[0.24em] bg-white shadow-[0_0_0_0.05em_rgb(255_255_255/0.9),0_0.18em_0.5em_-0.1em_rgb(0_0_0/0.55),0_0_0.6em_rgb(95_227_201/0.25)]">
                {/* eslint-disable-next-line @next/next/no-img-element -- petite icône statique, pas besoin de next/image */}
                <img src="/landing/logos/google-meet.png" alt="" width={192} height={192} className="size-full object-contain" />
              </span>
              <span className="relative -ml-[0.18em] inline-grid size-[0.86em] translate-y-[0.06em] rotate-[8deg] place-items-center overflow-hidden rounded-[0.24em] bg-[#0b5cff] shadow-[0_0_0_0.05em_rgb(255_255_255/0.9),0_0.18em_0.5em_-0.1em_rgb(0_0_0/0.55),0_0_0.6em_rgb(11_92_255/0.25)]">
                {/* eslint-disable-next-line @next/next/no-img-element -- petite icône statique, pas besoin de next/image */}
                <img src="/landing/logos/zoom.png" alt="" width={192} height={192} className="size-full translate-x-[0.08em] object-cover" />
              </span>
            </span>{" "}
            {/* Trait d'union insécable : « rendez-vous » ne se coupe pas en fin de ligne */}
            {t("rendez\u2011vous ton meilleur levier de croissance.", "meetings into your biggest growth lever.")}
          </h1>

          <p className="sc-appear mt-6 max-w-[42ch] text-[18px] leading-[1.5] text-pretty text-white/[0.73] [animation-delay:240ms]">
            {t(
              "Prépare tes rendez-vous, trouve les bons mots face aux objections et progresse après chaque appel.",
              "Prepare your meetings, find the right words when objections come up, and improve after every call.",
            )}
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
              {t("Voir comment ça marche", "See how it works")}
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

/** Rappel d'appel à l'action sous une section, comme sur les sites de référence. */
function SectionCta({ primary, t }: { primary: Primary; t: T }) {
  return (
    <div data-zone="Milieu de page" className="mt-8 flex flex-col items-center gap-3">
      <CtaButton href={primary.href} size="md">
        {primary.label}
        <ArrowRight className="size-4" />
      </CtaButton>
      <span className="text-[12.5px] text-muted-foreground">{t("Accès ouverts progressivement", "Access opens gradually")}</span>
    </div>
  );
}

/* --- Étapes -------------------------------------------------------------------- */

function Steps({ t }: { t: T }) {
  return (
    <section id="comment-ca-marche" data-zone="Comment ça marche" className="scroll-mt-24 px-2 pt-12 sm:px-3 sm:pt-20">
      {/* Même cadre que le hero : presque bord à bord, même fond et même grain */}
      {/* overflow-clip et non overflow-hidden : hidden casserait le menu collant (position: sticky) */}
      <div className="relative isolate overflow-clip rounded-[28px] bg-[#06100c] sm:rounded-[36px] lg:rounded-[40px]">
        <Grain id="steps-grain" className="-z-10" />
        <div className="relative mx-auto max-w-[1280px] px-5 pt-12 pb-14 sm:px-10 sm:pt-16 sm:pb-20 lg:px-14">
          {/* Repères fins, comme une grille de mise en page */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-5 hidden border-l border-white/[0.06] sm:left-10 sm:block lg:left-14"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-5 hidden border-r border-white/[0.06] sm:right-10 sm:block lg:right-14"
          />
          <div className="relative grid gap-5 sm:px-3 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,0.8fr)] lg:items-start lg:gap-14">
            <h2 className="text-[30px] leading-[1.1] font-semibold tracking-[-0.035em] text-balance text-white sm:text-[40px]">
              {t("De ton activité à ton rendez\u2011vous,", "From your business to your meeting,")}{" "}
              <span className="text-white/45">{t("étape par étape", "step by step")}</span>
            </h2>
            <p className="text-[14.5px] leading-relaxed text-white/55 lg:pt-2">
              {t(
                "Pas de formation, pas de configuration compliquée. Ton prochain rendez-vous peut déjà se faire avec SwayCall. Les aperçus sont illustratifs.",
                "No training, no complicated setup. Your next meeting can already run with SwayCall. Previews are illustrative.",
              )}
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

const personas = (t: T): Persona[] => [
  {
    portrait: "freelance",
    tint: "#dff3ea",
    title: t("Freelances et indépendants", "Freelancers and independents"),
    text: t("Tu sais faire. SwayCall t'aide à le vendre.", "You know your craft. SwayCall helps you sell it."),
  },
  {
    portrait: "founder",
    tint: "#e1eeea",
    title: t("Fondateurs d'agences", "Agency founders"),
    text: t("Défends ta valeur quand on te compare au moins cher.", "Defend your value when you're compared to the cheapest."),
  },
  {
    portrait: "provider",
    tint: "#f6ede1",
    title: t("Prestataires de services", "Service providers"),
    text: t(
      "Sites, branding, marketing, e-commerce : transforme tes devis en contrats.",
      "Websites, branding, marketing, e-commerce: turn your quotes into contracts.",
    ),
  },
  {
    portrait: "consultant",
    tint: "#e3ebf2",
    title: t("Coachs et consultants", "Coaches and consultants"),
    text: t("Accompagne la décision sans forcer, avec les bons mots.", "Guide the decision without pushing, with the right words."),
  },
  {
    portrait: "trainer",
    tint: "#ece6f4",
    title: t("Formations high ticket", "High-ticket programs"),
    text: t("Garde la main sur les objections, appel après appel.", "Stay in control of objections, call after call."),
  },
];

function Audiences({ t }: { t: T }) {
  return (
    <section id="pour-qui" data-zone="Pour qui" className="mx-auto max-w-[1304px] scroll-mt-24 px-2 pt-12 sm:px-3 sm:pt-20">
      <SectionHeading
        eyebrow={t("Pour qui", "Who it's for")}
        title={t("Fait pour ceux qui vendent leur expertise.", "Built for people who sell their expertise.")}
        wide
      >
        {t(
          "Tu excelles dans ton métier. SwayCall t'aide à le vendre au prix qu'il vaut.",
          "You excel at what you do. SwayCall helps you sell it at the price it's worth.",
        )}
      </SectionHeading>
      <div className="mt-10 sm:mt-12">
        <PersonaGallery personas={personas(t)} />
      </div>
    </section>
  );
}

/* --- Bientôt disponible -------------------------------------------------------- */

function Upcoming({ t }: { t: T }) {
  const items = [
    {
      art: <PerformanceArt />,
      title: t("Analyse de performance", "Performance analysis"),
      text: t(
        "Tes points forts, tes erreurs et les opportunités manquées, appel après appel.",
        "Your strengths, your mistakes and missed opportunities, call after call.",
      ),
    },
    {
      art: <CoachingArt />,
      title: t("Coaching personnalisé", "Personal coaching"),
      text: t("Des pistes concrètes pour progresser, tirées de tes propres appels.", "Concrete ways to improve, drawn from your own calls."),
    },
    {
      art: <SimulationArt />,
      title: t("Simulation de rendez-vous", "Meeting simulation"),
      text: t("T'entraîner face à un prospect avant les rendez-vous qui comptent.", "Practice with a prospect before the meetings that matter."),
    },
  ];
  return (
    <section className="mx-auto max-w-[1304px] px-2 pt-12 sm:px-3 sm:pt-20">
      <div className="mx-auto max-w-[620px] text-center">
        <span className="rounded-full bg-secondary px-3 py-1 text-[12px] font-bold text-muted-foreground ring-1 ring-border">
          {t("Bientôt disponible", "Coming soon")}
        </span>
        <h2 className="mt-5 text-[28px] leading-[1.08] font-extrabold tracking-[-0.04em] sm:text-[34px]">
          {t("Et ce n'est que le début.", "And this is just the beginning.")}
        </h2>
        <p className="mt-3 text-[16px] leading-relaxed text-balance text-muted-foreground">
          {t(
            "Ces fonctionnalités ne sont pas encore disponibles. Les inscrits de la liste d'attente y auront accès en premier.",
            "These features aren't available yet. People on the waitlist will get them first.",
          )}
        </p>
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
                {t("Bientôt disponible", "Coming soon")}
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
function faqItems(signedIn: boolean, t: T): { q: string; a: React.ReactNode }[] {
  return [
    {
      q: t("Comment SwayCall m'aide pendant un appel ?", "How does SwayCall help me during a call?"),
      a: t(
        "Une fois l'écoute lancée et le consentement validé, l'extension affiche en haut de ta réunion la réplique à dire face à une objection, une question ou un signal d'achat. Le bouton « Aide » te propose une suggestion à la demande, sans rien taper.",
        "Once listening is on and consent is confirmed, the extension shows at the top of your meeting what to say when an objection, a question or a buying signal comes up. The “Help” button gives you a suggestion on demand, without typing anything.",
      ),
    },
    {
      q: t("Avec quels outils de visio puis-je l'utiliser ?", "Which video tools does it work with?"),
      a: t(
        "Google Meet, dans Google Chrome, grâce à l'extension SwayCall. D'autres plateformes pourront suivre, mais rien n'est encore annoncé.",
        "Google Meet, in Google Chrome, through the SwayCall extension. Other platforms may follow, but nothing has been announced yet.",
      ),
    },
    {
      q: t("Mon prospect voit-il le prompteur ?", "Can my prospect see the prompter?"),
      a: t(
        "Non. Le prompteur s'affiche uniquement dans ton navigateur, par-dessus ta réunion, pas dans celle de tes interlocuteurs. Évite simplement de partager l'onglet de la réunion à l'écran.",
        "No. The prompter only shows in your browser, on top of your meeting, not in anyone else's. Just avoid sharing the meeting tab on screen.",
      ),
    },
    {
      q: t("Qu'est-ce que je retrouve après l'appel ?", "What do I get after the call?"),
      a: t(
        "Dans l'app web, chaque rendez-vous garde sa transcription texte et les suggestions reçues. L'audio brut n'est jamais conservé. Les analyses de performance arrivent bientôt.",
        "In the web app, each meeting keeps its text transcript and the suggestions you received. Raw audio is never stored. Performance analysis is coming soon.",
      ),
    },
    {
      q: t("Comment rejoindre la bêta ?", "How do I join the beta?"),
      a: signedIn ? (
        <>
          {t("Tu as déjà ton accès.", "You already have access.")}{" "}
          <Link href="/accueil" className={linkClass}>
            {t("Ouvre ton espace", "Open your workspace")}
          </Link>{" "}
          {t("pour préparer ton prochain rendez-vous.", "to prepare your next meeting.")}
        </>
      ) : (
        <>
          {t("Inscris-toi sur la", "Sign up for the")}{" "}
          <Link href="/liste-attente" className={linkClass}>
            {t("liste d'attente", "waitlist")}
          </Link>
          {t(". Les accès sont ouverts progressivement. Déjà invité ?", ". Access opens gradually. Already invited?")}{" "}
          <Link href="/connexion" className={linkClass}>
            {t("Connecte-toi", "Log in")}
          </Link>
          .
        </>
      ),
    },
  ];
}

function Faq({ signedIn, t }: { signedIn: boolean; t: T }) {
  return (
    <section id="faq" data-zone="FAQ" className="mx-auto max-w-[1304px] scroll-mt-24 px-2 pt-16 sm:px-3 sm:pt-24">
      <div className="grid gap-8 px-3 sm:px-4 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-14 lg:px-6">
        <SectionHeading eyebrow="FAQ" title={t("Tes questions, nos réponses.", "Your questions, answered.")} align="left" small />
        <div className="divide-y divide-border border-y border-border">
          {faqItems(signedIn, t).map((f) => (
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

function FinalCta({ primary, t }: { primary: Primary; t: T }) {
  return (
    <section data-zone="Appel final" className="px-2 pt-12 sm:px-3 sm:pt-20">
      {/* Bloc sombre et compact : presque noir, grain du hero, fine trame de points éclairée en haut au centre */}
      <div className="relative isolate overflow-hidden rounded-[28px] bg-[#040806] px-5 py-14 text-center ring-1 ring-white/[0.08] sm:rounded-[36px] sm:py-16 lg:rounded-[40px]">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.16)_1px,transparent_1.2px)] bg-size-[16px_16px] [mask-image:radial-gradient(ellipse_55%_70%_at_50%_0%,black,transparent_75%)]" />
          <div className="absolute top-[-40%] left-1/2 h-[80%] w-[60%] -translate-x-1/2 rounded-[50%] bg-[rgb(31_174_122/0.14)] blur-[90px]" />
          <Grain id="cta-grain" />
        </div>
        <div className="relative mx-auto flex max-w-[1000px] flex-col items-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/[0.05] py-1 pr-3.5 pl-1 text-[13px] font-medium text-white/75 ring-1 ring-white/10">
            <span className="rounded-full bg-brand-500/20 px-2 py-0.5 text-[11.5px] font-bold text-brand-300">{t("Bêta privée", "Private beta")}</span>
            {t("Liste d'attente ouverte", "Waitlist open")}
          </span>
          <h2 className="mt-6 text-[30px] leading-[1.1] font-extrabold tracking-[-0.04em] text-white sm:text-[44px] lg:text-[54px]">
            {t("Prêt à transformer ton prochain", "Ready to turn your next")}
            <br className="hidden sm:block" /> {t("rendez\u2011vous en client ?", "meeting into a client?")}
          </h2>
          <p className="mt-4 max-w-[520px] text-[16px] leading-relaxed text-balance text-white/60">
            {t("Mieux répondre aujourd'hui. Mieux vendre demain.", "Answer better today. Sell better tomorrow.")}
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
              {t("Voir comment ça marche", "See how it works")}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
