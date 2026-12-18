import Image from "next/image";
import { MarketingContainer } from "../marketing/container";
import Link from "next/link";
import { ArrowRight, ChevronDown } from "lucide-react";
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
 * « plateforme de développement commercial », promesse business (l'IA est le moyen, pas la promesse),
 * 4 piliers (Préparer, Convaincre, Analyser, Progresser).
 * Structure inspirée des sites SaaS de référence (hero + aperçu produit, bandeau, chiffres, fonctionnalités
 * numérotées, étapes, confiance, FAQ, appel final), dans la DA SwayCall : cadre sombre vert, Manrope, tokens.
 * Aucune fausse preuve sociale : pas de logos clients, pas d'avis, pas de nombre d'utilisateurs.
 */

import { primaryCta, type Primary } from "../marketing/config";
import { More, Proof } from "../marketing/blocks";
import { AfterCall } from "./after-call";
import { Demo, Objections } from "../marketing/demo";
import { Meet } from "../marketing/product-view";

export function LandingPage({ signedIn, locale = "fr" }: { signedIn: boolean; locale?: Locale }) {
  const t = tr(locale);
  const primary = primaryCta(signedIn, t);
  const fr = locale === "fr";

  return (
    <LocaleProvider locale={locale}>
      <div lang={locale} className="sc-landing min-h-svh bg-[#030605]">
        {/* Les comptes connectés ne sont pas comptés. */}
        {!signedIn && <SiteMeasure path={locale === "en" ? "/en" : "/"} />}
        <SheetMain>
          <Hero signedIn={signedIn} primary={primary} t={t} />
          <ScrollSheet>
          <MarketingContainer as="section" id="fonctionnalites" data-zone="Fonctionnalités" className="mk-band scroll-mt-24">
              <FeatureShowcase
                heading={
                  <SectionHeading
                    eyebrow={t("Avant, pendant, après", "Before, during, after")}
                    title={t("Une vente se joue en trois temps.", "A sale is won in three moments.")}
                    align="left"
                  />
                }
              />
          </MarketingContainer>
          </ScrollSheet>

          <MarketingContainer as="section" id="piliers" data-zone="Avant l'appel" className="mk-band scroll-mt-24">
            <div className="mk-pair !items-end">
              <SectionHeading
                eyebrow={t("Avant l’appel", "Before the call")}
                title={t("Arrive en sachant exactement où tu vas.", "Walk in knowing exactly where you're going.")}
                align="left"
              />
              <p className="max-w-[56ch] text-base leading-relaxed text-pretty text-muted-foreground">
                {t(
                  "Renseigne ton prospect et ton objectif. SwayCall te prépare les questions à poser et les objections à anticiper, à partir de ton offre.",
                  "Add your prospect and your goal. SwayCall prepares the questions to ask and the objections to expect, based on your offer.",
                )}
              </p>
            </div>
            <div className="mt-8 sm:mt-10">
              <PlatformShowcase />
            </div>
          </MarketingContainer>

          <MarketingContainer as="section" className="mk-band">
            <span className="mk-kicker">{t("Pendant l’appel · Le prompteur", "During the call · The prompter")}</span>
            <h2>{t("Ton prospect hésite. Ta réponse est déjà à l’écran.", "Your prospect hesitates. Your answer is already on screen.")}</h2>
            <p className="mt-4 mb-8 max-w-[62ch] text-base leading-relaxed text-pretty text-muted-foreground">
              {t(
                "Pendant ton Google Meet, SwayCall suit la conversation. Quand une objection tombe, le prompteur t’affiche quoi dire, en haut de ton écran. Ton prospect, lui, ne voit rien.",
                "During your Google Meet, SwayCall follows the conversation. When an objection comes up, the prompter shows you what to say at the top of your screen. Your prospect sees nothing.",
              )}
            </p>
            <Demo initial={3} startAt={2} />
            {fr && (
              <div className="flex flex-wrap gap-x-8">
                <More href="/fonctionnalites/copilote">Découvrir le prompteur</More>
                <More href="/fonctionnalites">Toutes les fonctionnalités</More>
              </div>
            )}
          </MarketingContainer>
          <MarketingContainer as="section" className="mk-band">
            <span className="mk-kicker">{t("À toi d’essayer", "Your turn")}</span>
            <h2 className="mb-8">{t("Quelle objection entends-tu le plus souvent ?", "Which objection do you hear most often?")}</h2>
            <Objections />
            {fr && <More href="/exemples">Explorer les six rendez-vous</More>}
            <SectionCta primary={primary} t={t} />
          </MarketingContainer>
          <MarketingContainer as="section" data-zone="Après l'appel" className="mk-band mk-editorial">
            <AfterCall t={t} />
            <div>
              <span className="mk-kicker">{t("Après l’appel", "After the call")}</span>
              <h2>{t("Le rendez-vous est fini. Tout est déjà rangé.", "The meeting is over. Everything is already in place.")}</h2>
              <p>
                {t(
                  "SwayCall garde tout ce qui s’est dit, pour que tu prépares la suite sans repartir d’une page blanche.",
                  "SwayCall keeps everything that was said, so you can plan the next step without starting from a blank page.",
                )}
              </p>
              <Points
                className="mt-6"
                items={[
                  {
                    lead: t("Retrouve ton échange.", "Find your conversation."),
                    text: t("La transcription complète du rendez-vous, dans ton espace.", "The full transcript of the meeting, in your workspace."),
                  },
                  {
                    lead: t("Revois les réponses proposées.", "Review the suggested answers."),
                    text: t("Celles que le prompteur t’a affichées pendant l’appel.", "The ones the prompter showed you during the call."),
                  },
                  {
                    lead: t("Suis tes ventes.", "Track your sales."),
                    text: t("Note l’issue du rendez-vous, SwayCall calcule ton taux de closing.", "Log the meeting outcome, SwayCall works out your closing rate."),
                  },
                ]}
              />
              {fr && <More href="/fonctionnalites/performances">Comprendre le suivi des ventes</More>}
            </div>
          </MarketingContainer>
          <Steps t={t} />
          <Upcoming t={t} />
          {fr && (
            <div className="text-center">
              <More href="/roadmap">Voir la feuille de route</More>
            </div>
          )}
          <Audiences t={t} />
          {fr && (
            <div className="text-center">
              <More href="/solutions">Voir tous les métiers</More>
            </div>
          )}
          <MarketingContainer as="section" data-zone="Confiance" className="mk-band mk-editorial">
            <div>
              <span className="mk-kicker">{t("Confidentialité", "Privacy")}</span>
              <h2>{t("Ton prospect ne voit rien. Et aucun audio n’est gardé.", "Your prospect sees nothing. And no audio is kept.")}</h2>
              <Points
                className="mt-6"
                items={[
                  {
                    lead: t("Invisible pour lui.", "Invisible to them."),
                    text: t("Le prompteur s’affiche seulement sur ton écran.", "The prompter only shows on your screen."),
                  },
                  {
                    lead: t("C’est toi qui décides.", "You’re in control."),
                    text: t(
                      "Tu lances l’écoute avec l’accord des participants, et tu la mets en pause quand tu veux.",
                      "You start listening with participants’ consent, and pause it whenever you want.",
                    ),
                  },
                  {
                    lead: t("Pas d’enregistrement.", "No recording."),
                    text: t("SwayCall conserve le texte de l’échange, jamais l’audio.", "SwayCall keeps the text of the conversation, never the audio."),
                  },
                ]}
              />
              {fr && (
                <div className="flex flex-wrap gap-x-6">
                  <More href="/securite">Comprendre le traitement des données</More>
                  <More href="/integrations/google-meet">Utiliser Google Meet</More>
                </div>
              )}
            </div>
            <Meet en={!fr} />
          </MarketingContainer>
          {fr && <Proof />}
          <Faq signedIn={signedIn} t={t} />
          <FinalCta primary={primary} t={t} home />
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

          <h1 className="sc-appear mt-7 bg-[linear-gradient(180deg,#fff_35%,rgb(255_255_255/0.7))] bg-clip-text text-[38px] leading-[1.1] font-extrabold md:text-[64px] lg:w-[min(1200px,calc(100vw-48px))] lg:max-w-none lg:text-[clamp(52px,5.4vw,64px)] tracking-[-0.04em] text-balance text-transparent [animation-delay:160ms]">
            {/* Titre sur 2 lignes à partir de lg (le titre déborde du conteneur de 960 px, jusqu'à 1200 px) ; en dessous, la largeur ne le permet pas */}
            {t("Ton meilleur allié pour convaincre", "Your best ally to convince")}
            <br className="hidden lg:block" /> {t("et conclure à chaque", "and close in every")}{" "}
            {/* Logos Meet et Chrome collés à « rendez-vous » (même ligne, jamais seuls en bout de ligne) : en tuiles carrées qui se chevauchent, légèrement inclinées en sens opposés ; jamais étirés (taille fixe, object-contain) */}
            <span className="whitespace-nowrap">
              <span aria-hidden="true" className="relative ml-[0.06em] inline-flex translate-y-[-0.06em] items-center align-middle">
                <span className="relative z-10 inline-grid size-[0.86em] -rotate-[7deg] place-items-center overflow-hidden rounded-[0.24em] bg-white shadow-[0_0_0_0.05em_rgb(255_255_255/0.9),0_0.18em_0.5em_-0.1em_rgb(0_0_0/0.55),0_0_0.6em_rgb(95_227_201/0.25)]">
                  {/* eslint-disable-next-line @next/next/no-img-element -- petite icône statique, pas besoin de next/image */}
                  <img src="/landing/logos/google-meet.png" alt="" width={192} height={192} className="size-full object-contain" />
                </span>
                <span className="relative -ml-[0.18em] inline-grid size-[0.86em] translate-y-[0.06em] rotate-[8deg] place-items-center overflow-hidden rounded-[0.24em] bg-white shadow-[0_0_0_0.05em_rgb(255_255_255/0.9),0_0.18em_0.5em_-0.1em_rgb(0_0_0/0.55),0_0_0.6em_rgb(11_92_255/0.25)]">
                  <span className="grid size-[86%] place-items-center rounded-full bg-[conic-gradient(from_-60deg,#e94235_0_33%,#fabb05_33%_66%,#34a853_66%)]">
                    <span className="size-[48%] rounded-full border-[0.045em] border-white bg-[#4285f4]" />
                  </span>
                </span>
              </span>{" "}
              {/* Trait d'union insécable : « rendez-vous » ne se coupe pas en fin de ligne */}
              {t("rendez\u2011vous.", "meeting.")}
            </span>
          </h1>

          <p className="sc-appear mt-6 max-w-[42ch] text-[18px] leading-[1.5] text-pretty text-white/[0.73] [animation-delay:240ms]">
            {t(
              "Prépare tes rendez-vous, trouve les bons mots face aux objections et progresse après chaque appel.",
              "Prepare your meetings, find the right words when objections come up, and improve after every call.",
            )}
          </p>

          <div className="sc-appear mt-8 flex justify-center [animation-delay:320ms]">
            <CtaButton href={primary.href} size="lg" variant="light">
              {primary.label}
              <ArrowRight className="size-4" />
            </CtaButton>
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

/** Liste courte de bénéfices : un début en gras, puis une phrase. */
function Points({ items, className = "" }: { items: { lead: string; text: string }[]; className?: string }) {
  return (
    <ul className={"grid gap-x-8 gap-y-3.5 " + className}>
      {items.map((it) => (
        <li key={it.lead} className="flex gap-3 text-[15px] leading-relaxed text-pretty text-muted-foreground">
          <span aria-hidden="true" className="mt-[9px] size-1.5 shrink-0 rounded-full bg-brand-500" />
          <span>
            <strong className="font-semibold text-foreground">{it.lead}</strong> {it.text}
          </span>
        </li>
      ))}
    </ul>
  );
}

/* --- Étapes -------------------------------------------------------------------- */

function Steps({ t }: { t: T }) {
  return (
    <section id="comment-ca-marche" data-zone="Comment ça marche" className="mk-block scroll-mt-24">
      <div className="relative isolate overflow-clip bg-[#06100c]">
        <Grain id="steps-grain" className="-z-10" />
        <MarketingContainer className="relative py-14 sm:py-20">
          <div className="mk-pair !items-start">
            <h2 className="mk-title text-white">
              {t("Quatre étapes,", "Four steps,")}{" "}
              <span className="text-white/65">{t("et ton prochain rendez\u2011vous est prêt.", "and your next meeting is ready.")}</span>
            </h2>
            <p className="text-base leading-relaxed text-white/75 lg:pt-2">
              {t(
                "Pas de formation, pas de configuration compliquée. Tu présentes ton offre une seule fois, et SwayCall s’en sert à chaque rendez-vous.",
                "No training, no complicated setup. You describe your offer once, and SwayCall uses it in every meeting.",
              )}
            </p>
          </div>
          <div className="relative mt-10">
            <HowItWorks />
          </div>
        </MarketingContainer>
      </div>
    </section>
  );
}

/* --- Pour qui ------------------------------------------------------------------ */

const personas = (t: T): Persona[] => [
  {
    portrait: "freelance",
    href: t("/solutions/freelances", "") || undefined,
    tint: "#dff3ea",
    title: t("Freelances", "Freelancers"),
    text: t("Tu sais faire. Tu n'as juste pas appris à vendre.", "You know your craft. You just never learned to sell."),
  },
  {
    portrait: "founder",
    href: t("/solutions/agences", "") || undefined,
    tint: "#e1eeea",
    title: t("Agences", "Agencies"),
    text: t("On te compare au moins cher ? Défends ce qui fait ta différence.", "Compared to the cheapest? Defend what sets you apart."),
  },
  {
    portrait: "consultant",
    href: t("/solutions/consultants", "") || undefined,
    tint: "#e3ebf2",
    title: t("Consultants", "Consultants"),
    text: t("Aide ton client à décider, sans jamais forcer.", "Help your client decide, without ever pushing."),
  },
  {
    portrait: "trainer",
    href: t("/solutions/formateurs", "") || undefined,
    tint: "#ece6f4",
    title: t("Coachs et formations high ticket", "Coaches and high-ticket programs"),
    text: t("Garde ton calme face aux objections, même sur une grosse somme.", "Stay calm under objections, even on a big ticket."),
  },
  {
    portrait: "provider",
    href: t("/solutions/closers", "") || undefined,
    tint: "#f6ede1",
    title: t("Closers", "Closers"),
    text: t("Plus d'appels gagnés, sans script récité par cœur.", "Win more calls, without reciting a script."),
  },
];

function Audiences({ t }: { t: T }) {
  return (
    <MarketingContainer as="section" id="pour-qui" data-zone="Pour qui" className="mk-band scroll-mt-24">
      <SectionHeading
        eyebrow={t("Pour qui", "Who it's for")}
        title={t("Pour ceux qui vendent leur savoir-faire.", "For people who sell their expertise.")}
        wide
      >
        {t(
          "Tu es excellent dans ton métier. SwayCall t'aide à le vendre au juste prix.",
          "You excel at what you do. SwayCall helps you sell it at the price it's worth.",
        )}
      </SectionHeading>
      <div className="mt-10 sm:mt-12">
        <PersonaGallery personas={personas(t)} />
      </div>
    </MarketingContainer>
  );
}

/* --- Bientôt disponible -------------------------------------------------------- */

function Upcoming({ t }: { t: T }) {
  const items = [
    {
      art: <PerformanceArt t={t} />,
      title: t("Analyse de tes appels", "Call analysis"),
      text: t(
        "Tes points forts et ce qui t'a fait perdre une vente, appel après appel.",
        "Your strengths, your mistakes and missed opportunities, call after call.",
      ),
    },
    {
      art: <SimulationArt t={t} />,
      title: t("Simulation de rendez-vous", "Meeting simulation"),
      text: t(
        "Entraîne-toi face à un prospect avant les rendez-vous qui comptent.",
        "Practice with a prospect before the meetings that matter.",
      ),
    },
    {
      art: <CoachingArt t={t} />,
      title: t("Coaching personnalisé", "Personal coaching"),
      text: t(
        "Des conseils concrets, tirés de tes propres appels.",
        "Concrete ways to improve, drawn from your own calls.",
      ),
    },
  ];
  return (
    <MarketingContainer as="section" className="mk-band">
      <div className="mx-auto max-w-[620px] text-center">
        <span className="rounded-full bg-secondary px-3 py-1 text-[12px] font-bold text-muted-foreground ring-1 ring-border">
          {t("Bientôt sur SwayCall", "Coming soon")}
        </span>
        <h2 className="mt-5 text-[28px] leading-[1.08] font-extrabold tracking-[-0.04em] sm:text-[34px]">
          {t("Deviens meilleur à chaque rendez-vous.", "Get better with every meeting.")}
        </h2>
        <p className="mt-3 text-[16px] leading-relaxed text-balance text-muted-foreground">
          {t(
            "L’analyse, la simulation et le coaching arrivent pendant la bêta.",
            "These features aren't available yet. Priorities may change.",
          )}
        </p>
      </div>
      <ul className="mt-10 grid gap-3 sm:mt-12 md:grid-cols-3">
        {items.map((it) => (
          <li key={it.title} className="overflow-hidden rounded-[24px] bg-card ring-1 ring-border">
            <div aria-hidden="true" className="relative h-[180px] overflow-hidden bg-[linear-gradient(180deg,#f2f6f4,#fafcfb)]">
              <span className="absolute inset-0 bg-[radial-gradient(rgb(13_40_30/0.07)_1px,transparent_1px)] bg-size-[16px_16px] [mask-image:linear-gradient(to_bottom,black,transparent)]" />
              <div className="absolute inset-0">{it.art}</div>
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
    </MarketingContainer>
  );
}

/** Trois constats tirés d'un appel : ce que l'analyse automatique fera ressortir. */
function PerformanceArt({ t }: { t: T }) {
  const rows = [
    { dot: "bg-brand-500", label: t("Point fort", "Strength"), text: t("Questions posées", "Good questions") },
    { dot: "bg-[#d49a3a]", label: t("À revoir", "To review"), text: t("Remise trop tôt", "Discount too early") },
    { dot: "bg-[var(--sg-opportunity)]", label: t("Opportunité", "Opportunity"), text: t("Besoin d'autonomie", "Wants autonomy") },
  ];
  return (
    <div className="absolute inset-x-6 top-6 bottom-0 rounded-t-[16px] bg-white px-4 pt-3.5 shadow-[0_20px_40px_-25px_rgb(13_40_30/0.35)] ring-1 ring-border">
      <div className="flex items-center justify-between text-[11px]">
        <span className="font-bold text-foreground">{t("Analyse de l’appel", "Call analysis")}</span>
        <span className="text-muted-foreground">41 min</span>
      </div>
      <ul className="mt-3 divide-y divide-border">
        {rows.map((r) => (
          <li key={r.label} className="flex items-center gap-2.5 py-2">
            <span className={`size-2 shrink-0 rounded-full ${r.dot}`} />
            <span className="w-[74px] shrink-0 text-[11px] font-semibold text-muted-foreground">{r.label}</span>
            <span className="truncate text-[12px] font-semibold text-foreground">{r.text}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Un conseil concret, rattaché à un moment précis d'un appel. */
function CoachingArt({ t }: { t: T }) {
  return (
    <div className="absolute inset-x-6 top-5 bottom-0 space-y-2">
      <div className="rounded-[14px] bg-white px-3.5 py-3 shadow-[0_20px_40px_-25px_rgb(13_40_30/0.35)] ring-1 ring-border">
        <span className="text-[11px] font-semibold text-muted-foreground">{t("Toi", "You")} · 12:40</span>
        <p className="mt-0.5 text-[12px] leading-snug text-foreground">
          {t("« Je peux vous faire ", "“I can give you ")}
          <span className="underline decoration-[#d49a3a] decoration-2 underline-offset-2">{t("10 % de remise", "a 10% discount")}</span>
          {t(". »", ".”")}
        </p>
      </div>
      <div className="ml-6 rounded-[14px] bg-[#f1f7f4] px-3.5 py-3 ring-1 ring-brand-200">
        <span className="text-[11px] font-bold text-brand-700">{t("Conseil pour le prochain appel", "Tip for your next call")}</span>
        <p className="mt-0.5 text-[12px] leading-snug text-foreground">
          {t("Reformule son besoin avant de parler prix.", "Restate their need before talking price.")}
        </p>
      </div>
    </div>
  );
}

/** Un prospect d'entraînement qui pose une objection, et ta réponse à travailler. */
function SimulationArt({ t }: { t: T }) {
  return (
    <div className="absolute inset-x-6 top-6 bottom-0 rounded-t-[16px] bg-white px-4 pt-3.5 shadow-[0_20px_40px_-25px_rgb(13_40_30/0.35)] ring-1 ring-border">
      <div className="flex items-center gap-2">
        <Image src="/landing/personas/consultant-avatar.webp" alt="" width={24} height={24} className="size-6 rounded-full" />
        <span className="truncate text-[11px] font-bold text-foreground">{t("Prospect d’entraînement", "Practice prospect")}</span>
        <span className="ml-auto rounded-full bg-secondary px-2 py-0.5 text-[10px] font-bold text-muted-foreground">{t("Exigeant", "Demanding")}</span>
      </div>
      <p className="mt-3 w-fit max-w-[85%] rounded-[12px] rounded-tl-[4px] bg-secondary px-3 py-2 text-[12px] leading-snug text-foreground">
        {t("« Je dois en parler à mon associé. »", "“I need to talk to my partner.”")}
      </p>
      <div className="mt-2 ml-auto flex w-fit items-center gap-2 rounded-[12px] rounded-tr-[4px] bg-brand-700 px-3 py-2 text-[12px] text-white">
        <CopilotOrb size={14} state="idle" />
        {t("À toi de répondre…", "Your turn to answer…")}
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
      q: t("Qu'est-ce que SwayCall fait concrètement ?", "What does SwayCall actually do?"),
      a: t(
        "Il t'aide à préparer tes rendez-vous, te souffle quoi répondre pendant l'appel et garde tout l'échange pour la suite. D'autres fonctions arrivent pendant la bêta.",
        "It helps you prepare your meetings, tells you what to say during the call and keeps the whole conversation for later. More features arrive during the beta.",
      ),
    },
    {
      q: t("Mon prospect voit-il le prompteur ?", "Can my prospect see the prompter?"),
      a: t(
        "Non. Il s'affiche uniquement dans ton navigateur. Évite juste de partager l'onglet de la réunion.",
        "No. It only shows in your browser. Just avoid sharing the meeting tab.",
      ),
    },
    {
      q: t("Avec quels outils ça marche ?", "Which tools does it work with?"),
      a: t("Google Meet, dans Google Chrome. D'autres plateformes suivront.", "Google Meet, in Google Chrome. Other platforms will follow."),
    },
    {
      q: t("Qu'est-ce qui est disponible aujourd'hui ?", "What's available today?"),
      a: t(
        "La préparation, le prompteur en direct, la transcription et le suivi des ventes. Les prochaines fonctions sont présentées sur la feuille de route.",
        "Preparation, the live prompter, the transcript and sales tracking. Upcoming features are listed on the roadmap.",
      ),
    },
    {
      q: t("Combien ça coûte ?", "How much does it cost?"),
      a: t(
        "Les tarifs seront annoncés à la sortie de la bêta. Rejoindre la liste d'attente ne demande aucune carte bancaire.",
        "Pricing will be announced when the beta ends. Joining the waitlist requires no credit card.",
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
    <MarketingContainer as="section" id="faq" data-zone="FAQ" className="mk-band scroll-mt-24">
      <div className="mk-faq">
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
    </MarketingContainer>
  );
}

/* --- Appel final --------------------------------------------------------------- */

export function FinalCta({ primary, t, secondary = "#comment-ca-marche", home = false }: { primary: Primary; t: T; secondary?: string; home?: boolean }) {
  return (
    <MarketingContainer as="section" data-zone="Appel final" className="mk-band">
      <div className="relative isolate overflow-hidden rounded-(--mk-radius) bg-[#040806] px-4 py-12 text-center sm:px-8 sm:py-16 lg:py-20">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.16)_1px,transparent_1.2px)] bg-size-[16px_16px] [mask-image:radial-gradient(ellipse_55%_70%_at_50%_0%,black,transparent_75%)]" />
          <div className="absolute top-[-40%] left-1/2 h-[80%] w-[60%] -translate-x-1/2 rounded-[50%] bg-[rgb(31_174_122/0.14)] blur-[90px]" />
          <Grain id="cta-grain" />
        </div>
        <div className="relative mx-auto flex max-w-[1000px] flex-col items-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/[0.05] py-1 pr-3.5 pl-1 text-[13px] font-medium text-white/75 ring-1 ring-white/10">
            <span className="rounded-full bg-brand-500/20 px-2 py-0.5 text-[11.5px] font-bold text-brand-300">
              {t("Bêta privée", "Private beta")}
            </span>
            {t("Liste d'attente ouverte", "Waitlist open")}
          </span>
          <h2 className="mt-6 !max-w-none text-[30px] leading-[1.1] font-extrabold tracking-[-0.04em] text-white sm:text-[44px] lg:text-[48px]">
            {home ? (
              <>
                {t("Ton prochain rendez\u2011vous", "Your next meeting")}
                <br className="hidden sm:block" /> {t("peut être le bon.", "could be the one.")}
              </>
            ) : (
              <>
                {t("Prêt à transformer ton prochain", "Ready to turn your next")}
                <br className="hidden sm:block" /> {t("rendez\u2011vous en client ?", "meeting into a client?")}
              </>
            )}
          </h2>
          <p className="mt-4 max-w-[520px] text-[16px] leading-relaxed text-balance text-white/60">
            {home
              ? t("Rejoins la bêta et teste SwayCall sur tes vrais rendez-vous.", "Join the beta and try SwayCall on your real meetings.")
              : t("Mieux répondre aujourd'hui. Mieux vendre demain.", "Answer better today. Sell better tomorrow.")}
          </p>
          <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row">
            <CtaButton href={primary.href} size="lg" variant="light">
              {primary.label}
              <ArrowRight className="size-4" />
            </CtaButton>
            <a
              href={home ? (t("fr", "en") === "fr" ? "/demo" : "#comment-ca-marche") : secondary}
              className="inline-flex h-12 items-center gap-2 rounded-full bg-white/[0.06] px-6 text-[15px] font-semibold text-white/85 shadow-[inset_0_1px_0_rgb(255_255_255/0.1)] ring-1 ring-white/15 backdrop-blur transition-colors hover:bg-white/[0.1]"
            >
              {home ? t("Essayer la démo", "Try the demo") : t("Voir comment ça marche", "See how it works")}
            </a>
          </div>
        </div>
      </div>
    </MarketingContainer>
  );
}
