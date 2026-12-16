import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  ChevronDown,
  Clock3,
  Copy,
  GraduationCap,
  Handshake,
  Link2,
  Megaphone,
  ShieldCheck,
  UserPlus,
  UsersRound,
  Video,
  Wallet,
} from "lucide-react";
import { LogoMark } from "@/components/brand/logo";
import { CtaButton } from "./cta-button";
import { primaryCta } from "./landing-page";
import { homeSection, tr, type Locale, type T } from "./i18n";
import { LocaleProvider } from "./locale-context";
import { SiteHeader } from "./site-header";
import { SheetMain } from "./sheet-main";
import { Grain, HeroBackdrop, SectionHeading, SiteFooter } from "./site-shell";

/*
 * Page « Affiliation », dans la DA de l'accueil (cadre sombre, champ vert, grain, cartes claires).
 * Le programme n'existe pas encore : la page le dit clairement (« Bientôt disponible »), n'avance
 * aucun taux de commission ni aucun gain, et propose seulement d'être prévenu via la liste d'attente.
 */

export function AffiliatePage({ signedIn, locale }: { signedIn: boolean; locale: Locale }) {
  const t = tr(locale);
  const primary = primaryCta(signedIn, t);
  // Connecté ou non, l'action utile est la même : être prévenu à l'ouverture.
  const notify = signedIn
    ? primary
    : {
        ...primary,
        label: t("Être prévenu à l'ouverture", "Get notified at launch"),
      };

  return (
    <LocaleProvider locale={locale}>
      <div lang={locale} className="sc-landing min-h-svh bg-[#030605]">
        <SheetMain>
          <Hero signedIn={signedIn} primary={primary} notify={notify} t={t} />
          <HowItWillWork t={t} />
          <Profiles t={t} />
          <WhyRecommend t={t} locale={locale} />
          <Terms t={t} />
          <Faq t={t} />
          <FinalCta notify={notify} signedIn={signedIn} t={t} />
        </SheetMain>
        <SiteFooter signedIn={signedIn} locale={locale} page="affiliate" />
      </div>
    </LocaleProvider>
  );
}

type Cta = { href: string; label: string; short: string };

/* --- Hero ---------------------------------------------------------------------- */

function Hero({ signedIn, primary, notify, t }: { signedIn: boolean; primary: Cta; notify: Cta; t: T }) {
  return (
    <section className="px-2 pt-2 sm:px-3 sm:pt-3">
      <div className="relative isolate overflow-hidden rounded-[28px] bg-[#06100c] text-white sm:rounded-[36px] lg:rounded-[40px]">
        <HeroBackdrop />
        <SiteHeader page="affiliate" signedIn={signedIn} primary={primary} />

        <div className="relative mx-auto flex max-w-[960px] flex-col items-center px-5 pt-30 text-center sm:pt-36 lg:pt-39">
          <span className="sc-appear inline-flex h-8.5 items-center gap-2 rounded-full bg-white/[0.05] pr-3 pl-3 text-[13px] leading-none font-medium text-white/80 shadow-[inset_0_1px_0_rgb(255_255_255/0.08)] ring-1 ring-white/10 backdrop-blur [animation-delay:80ms] sm:pl-1.5">
            <span className="hidden h-5.5 items-center gap-1.5 rounded-full bg-brand-500/20 px-2 text-[12px] font-bold text-brand-300 ring-1 ring-brand-400/30 sm:inline-flex">
              <span className="size-1.5 rounded-full bg-brand-400" />
              {t("Bientôt disponible", "Coming soon")}
            </span>
            {t("Programme d'affiliation SwayCall", "SwayCall affiliate program")}
          </span>

          <h1 className="sc-appear mt-7 bg-[linear-gradient(180deg,#fff_35%,rgb(255_255_255/0.7))] bg-clip-text text-[38px] leading-[1.1] font-extrabold tracking-[-0.04em] text-balance text-transparent [animation-delay:160ms] md:text-[64px]">
            {t("Recommande SwayCall. Gagne à chaque client apporté.", "Recommend SwayCall. Earn on every client you bring.")}
          </h1>

          <p className="sc-appear mt-6 max-w-[46ch] text-[18px] leading-[1.5] text-pretty text-white/[0.73] [animation-delay:240ms]">
            {t(
              "Tu connais des freelances, des agences ou des coachs qui vendent en rendez-vous ? Bientôt, tu pourras leur recommander SwayCall et être rémunéré pour chaque client apporté.",
              "Know freelancers, agencies or coaches who sell in meetings? Soon, you'll be able to recommend SwayCall to them and get paid for every client you bring.",
            )}
          </p>

          <div className="sc-appear mt-8 flex flex-col items-center gap-3 [animation-delay:320ms] sm:flex-row">
            <CtaButton href={notify.href} size="lg" variant="light">
              {notify.label}
              <ArrowRight className="size-4" />
            </CtaButton>
            <a
              href="#fonctionnement"
              className="inline-flex h-12 items-center gap-2 rounded-full bg-white/[0.06] px-6 text-[15px] font-semibold text-white/85 shadow-[inset_0_1px_0_rgb(255_255_255/0.1)] ring-1 ring-white/15 backdrop-blur transition-colors hover:bg-white/[0.1] hover:text-white"
            >
              {t("Comment ça marchera", "How it will work")}
            </a>
          </div>
        </div>

        <div className="sc-appear relative mx-auto mt-14 max-w-[1000px] px-3 pb-10 [--appear-y:40px] [animation-delay:420ms] sm:px-6 sm:pb-14">
          <ReferralPreview t={t} />
        </div>
      </div>
    </section>
  );
}

/** Aperçu illustratif du parcours d'une recommandation : aucun chiffre, aucun gain affiché. */
function ReferralPreview({ t }: { t: T }) {
  const flow = [
    {
      icon: Link2,
      title: t("Ton lien", "Your link"),
      text: t("Partagé à ton réseau", "Shared with your network"),
    },
    {
      icon: UserPlus,
      title: t("Ton contact s'inscrit", "Your contact signs up"),
      text: t("Via ton lien personnel", "Through your personal link"),
    },
    {
      icon: Wallet,
      title: t("Tu es rémunéré", "You get paid"),
      text: t("Selon les conditions du programme", "Under the program terms"),
    },
  ];
  return (
    <figure className="rounded-[26px] bg-white/[0.06] p-2 shadow-[inset_0_1px_0_rgb(255_255_255/0.25),0_-20px_80px_-30px_rgb(63_197_148/0.5)] ring-1 ring-white/20 backdrop-blur-md sm:rounded-[30px] sm:p-3">
      <div className="rounded-[18px] bg-[#0b1611]/[0.92] p-4 ring-1 ring-white/[0.06] sm:p-6">
        <div className="flex flex-wrap items-center gap-3">
          <span className="grid size-9 place-items-center rounded-[11px] bg-white text-[#0b1611]">
            <LogoMark className="size-5" />
          </span>
          <div className="min-w-0">
            <p className="text-[14.5px] font-semibold">{t("Ton espace affilié", "Your affiliate space")}</p>
            <p className="text-[12px] text-white/50">{t("Aperçu illustratif · programme en préparation", "Illustrative preview · program in preparation")}</p>
          </div>
          <span className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-white/[0.06] px-2.5 py-1 text-[11.5px] font-semibold text-white/70 ring-1 ring-white/10">
            <Clock3 className="size-3.5" />
            {t("Bientôt", "Soon")}
          </span>
        </div>

        <div className="mt-5 flex items-center gap-2 rounded-full bg-white/[0.05] py-1.5 pr-1.5 pl-4 ring-1 ring-white/[0.08]">
          <Link2 className="size-4 shrink-0 text-brand-300" />
          <span className="min-w-0 flex-1 truncate text-[13.5px] text-white/70">
            swaycall.fr/?ref=
            <span className="font-semibold text-white">{t("ton-nom", "your-name")}</span>
          </span>
          <span
            aria-hidden="true"
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-[12px] font-semibold text-[#0b1611]"
          >
            <Copy className="size-3.5" />
            {t("Copier", "Copy")}
          </span>
        </div>

        <ol className="mt-4 grid gap-2 sm:grid-cols-3">
          {flow.map((f, i) => (
            <li key={f.title} className="relative rounded-[14px] bg-white/[0.04] p-4 ring-1 ring-white/[0.06]">
              <span className="text-[12px] font-semibold text-brand-400 tabular-nums">{String(i + 1).padStart(2, "0")}</span>
              <p className="mt-2 flex items-center gap-2 text-[14px] font-semibold">
                <f.icon className="size-4 text-brand-300" />
                {f.title}
              </p>
              <p className="mt-1 text-[12.5px] text-white/50">{f.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </figure>
  );
}

/* --- Fonctionnement ---------------------------------------------------------------- */

function HowItWillWork({ t }: { t: T }) {
  const steps = [
    {
      icon: BadgeCheck,
      title: t("Rejoins le programme", "Join the program"),
      text: t(
        "Inscris-toi sur la liste d'attente. À l'ouverture, on te présente les conditions et tu confirmes ta participation.",
        "Sign up for the waitlist. At launch, we'll share the terms and you confirm your participation.",
      ),
    },
    {
      icon: Megaphone,
      title: t("Partage ton lien", "Share your link"),
      text: t(
        "Tu reçois un lien personnel à partager à ton réseau, dans tes contenus ou auprès de tes clients.",
        "You get a personal link to share with your network, in your content or with your clients.",
      ),
    },
    {
      icon: Wallet,
      title: t("Sois rémunéré", "Get paid"),
      text: t(
        "Chaque client qui rejoint SwayCall grâce à toi te rapporte une commission, selon des conditions annoncées à l'ouverture.",
        "Every client who joins SwayCall through you earns you a commission, under terms announced at launch.",
      ),
    },
  ];
  return (
    <section id="fonctionnement" className="mx-auto max-w-[1304px] scroll-mt-24 px-2 pt-16 sm:px-3 sm:pt-28">
      <SectionHeading eyebrow={t("Comment ça marchera", "How it will work")} title={t("Trois étapes, aucune complication.", "Three steps, no hassle.")}>
        {t("Tu recommandes un outil que tu connais. On s'occupe du reste.", "You recommend a tool you know. We take care of the rest.")}
      </SectionHeading>
      <ol className="mt-10 grid gap-3 sm:mt-12 md:grid-cols-3">
        {steps.map((s, i) => (
          <li key={s.title} className="overflow-hidden rounded-[24px] bg-card ring-1 ring-border">
            <div className="relative h-[150px] overflow-hidden bg-[linear-gradient(135deg,#0d3a2a_0%,#13684b_45%,#2fae82_80%,#bdf3df_100%)]">
              <span aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(60%_70%_at_100%_100%,rgb(230_255_245/0.5),transparent_70%)]" />
              <span className="absolute top-5 left-6 text-[13px] font-semibold text-white/70 tabular-nums">{String(i + 1).padStart(2, "0")}</span>
              <span className="absolute bottom-5 left-6 grid size-12 place-items-center rounded-[14px] bg-[#0b1611]/90 text-white shadow-[0_20px_40px_-20px_rgb(0_0_0/0.7)] ring-1 ring-white/10">
                <s.icon className="size-5 text-brand-300" />
              </span>
            </div>
            <div className="p-6">
              <h3 className="text-[17px] font-bold tracking-[-0.01em]">{s.title}</h3>
              <p className="mt-1.5 text-[14px] leading-relaxed text-muted-foreground">{s.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

/* --- Pour qui ---------------------------------------------------------------------- */

function Profiles({ t }: { t: T }) {
  const profiles = [
    {
      icon: Video,
      title: t("Créateurs de contenu", "Content creators"),
      text: t(
        "Tu parles vente, freelancing ou business à une audience qui vend ses services.",
        "You talk sales, freelancing or business to an audience that sells services.",
      ),
    },
    {
      icon: GraduationCap,
      title: t("Formateurs et coachs", "Trainers and coaches"),
      text: t("Tu formes des commerciaux, des closers ou des indépendants à mieux vendre.", "You train salespeople, closers or independents to sell better."),
    },
    {
      icon: Handshake,
      title: t("Agences et consultants", "Agencies and consultants"),
      text: t("Tu accompagnes des entreprises qui passent leurs journées en rendez-vous.", "You support businesses that spend their days in meetings."),
    },
    {
      icon: UsersRound,
      title: t("Communautés d'entrepreneurs", "Entrepreneur communities"),
      text: t("Tu animes un réseau de freelances, de fondateurs ou de prestataires.", "You run a network of freelancers, founders or service providers."),
    },
  ];
  return (
    <section className="mx-auto max-w-[1304px] px-2 pt-16 sm:px-3 sm:pt-28">
      <div className="grid gap-8 px-3 sm:px-4 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-14 lg:px-6">
        <SectionHeading
          eyebrow={t("Pour qui", "Who it's for")}
          title={t("Fait pour ceux qui ont l'oreille des vendeurs.", "Made for people whose network sells.")}
          align="left"
        >
          {t(
            "Si ton audience vend ses services en rendez-vous, SwayCall lui parle directement.",
            "If your audience sells its services in meetings, SwayCall speaks directly to them.",
          )}
        </SectionHeading>
        <ul className="grid gap-3 sm:grid-cols-2">
          {profiles.map((p) => (
            <li key={p.title} className="rounded-[20px] bg-secondary/60 p-5 ring-1 ring-border">
              <span className="grid size-10 place-items-center rounded-[12px] bg-card text-brand-700 ring-1 ring-border">
                <p.icon className="size-[18px]" />
              </span>
              <h3 className="mt-4 text-[16px] font-bold tracking-[-0.01em]">{p.title}</h3>
              <p className="mt-1 text-[14px] leading-relaxed text-muted-foreground">{p.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/* --- Pourquoi recommander SwayCall (faits produit uniquement) ---------------------------- */

function WhyRecommend({ t, locale }: { t: T; locale: Locale }) {
  const points = [
    {
      title: t("Un résultat concret, pendant l'appel", "A concrete result, during the call"),
      text: t(
        "Face à une objection, la bonne réplique s'affiche en haut de la réunion Google Meet. Rien à apprendre, rien à taper.",
        "When an objection comes up, the right reply shows at the top of the Google Meet call. Nothing to learn, nothing to type.",
      ),
    },
    {
      title: t("Pensé pour les vendeurs de services", "Built for people who sell services"),
      text: t(
        "Freelances, agences, coachs, consultants : SwayCall apprend leur offre et leurs objections.",
        "Freelancers, agencies, coaches, consultants: SwayCall learns their offer and their objections.",
      ),
    },
    {
      title: t("Respectueux des échanges", "Respectful of conversations"),
      text: t(
        "L'écoute démarre seulement après le consentement, et l'audio brut n'est jamais conservé.",
        "Listening only starts after consent, and raw audio is never stored.",
      ),
    },
  ];
  return (
    <section className="px-2 pt-16 sm:px-3 sm:pt-28">
      <div className="relative isolate overflow-hidden rounded-[28px] bg-[#06100c] sm:rounded-[36px] lg:rounded-[40px]">
        <Grain id="why-grain" className="-z-10" />
        <div aria-hidden="true" className="absolute top-[-30%] right-[-10%] -z-10 h-[80%] w-[55%] rounded-[50%] bg-[rgb(31_174_122/0.18)] blur-[100px]" />
        <div className="relative mx-auto grid max-w-[1180px] gap-10 px-6 py-14 sm:px-10 sm:py-20 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-16">
          <div>
            <h2 className="text-[30px] leading-[1.1] font-semibold tracking-[-0.035em] text-balance text-white sm:text-[40px]">
              {t("Un outil facile à recommander,", "A tool that's easy to recommend,")}{" "}
              <span className="text-white/45">{t("parce qu'il sert dès le premier appel.", "because it helps from the very first call.")}</span>
            </h2>
            <a
              href={homeSection(locale, "comment-ca-marche")}
              className="mt-6 inline-flex items-center gap-1.5 text-[14px] font-semibold text-brand-300 hover:text-brand-200"
            >
              {t("Découvrir le produit", "Discover the product")}
              <ArrowRight className="size-4" />
            </a>
          </div>
          <ul className="grid gap-3">
            {points.map((p) => (
              <li key={p.title} className="rounded-[18px] bg-white/[0.04] p-5 ring-1 ring-white/[0.07]">
                <h3 className="flex items-center gap-2.5 text-[16px] font-semibold text-white">
                  <ShieldCheck className="size-4 shrink-0 text-brand-400" />
                  {p.title}
                </h3>
                <p className="mt-1.5 text-[14px] leading-relaxed text-white/55">{p.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/* --- Conditions : ce qui est connu, ce qui ne l'est pas encore --------------------------- */

function Terms({ t }: { t: T }) {
  const rows = [
    { k: t("Statut", "Status"), v: t("En préparation", "In preparation") },
    {
      k: t("Taux de commission", "Commission rate"),
      v: t("Annoncé à l'ouverture", "Announced at launch"),
    },
    {
      k: t("Durée de la commission", "Commission duration"),
      v: t("Annoncée à l'ouverture", "Announced at launch"),
    },
    {
      k: t("Paiement", "Payout"),
      v: t("Annoncé à l'ouverture", "Announced at launch"),
    },
  ];
  return (
    <section className="mx-auto max-w-[1304px] px-2 pt-16 sm:px-3 sm:pt-28">
      <div className="mx-auto grid max-w-[1080px] gap-8 rounded-[28px] bg-secondary/60 p-6 ring-1 ring-border sm:p-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-center lg:gap-14">
        <div>
          <span className="rounded-full bg-card px-3 py-1 text-[12px] font-bold text-muted-foreground ring-1 ring-border">
            {t("Bientôt disponible", "Coming soon")}
          </span>
          <h2 className="mt-5 text-[28px] leading-[1.08] font-extrabold tracking-[-0.04em] text-balance sm:text-[34px]">
            {t("Les conditions, en toute transparence.", "The terms, in full transparency.")}
          </h2>
          <p className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
            {t(
              "On préfère ne rien promettre avant d'être sûrs. Les conditions exactes seront publiées ici et envoyées aux inscrits dès l'ouverture.",
              "We'd rather not promise anything until we're sure. The exact terms will be published here and sent to everyone on the list at launch.",
            )}
          </p>
        </div>
        <dl className="divide-y divide-border overflow-hidden rounded-[18px] bg-card ring-1 ring-border">
          {rows.map((r) => (
            <div key={r.k} className="flex items-center justify-between gap-4 px-5 py-4">
              <dt className="text-[14px] text-muted-foreground">{r.k}</dt>
              <dd className="text-right text-[14px] font-semibold">{r.v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

/* --- FAQ ------------------------------------------------------------------------------ */

function Faq({ t }: { t: T }) {
  const items = [
    {
      q: t("Le programme est-il déjà ouvert ?", "Is the program already open?"),
      a: t(
        "Pas encore. Il est en préparation pendant la bêta privée. Inscris-toi sur la liste d'attente pour être prévenu de son ouverture.",
        "Not yet. It's being prepared during the private beta. Join the waitlist to be notified when it opens.",
      ),
    },
    {
      q: t("Combien vais-je toucher ?", "How much will I earn?"),
      a: t(
        "Le taux et la durée de la commission seront annoncés à l'ouverture. Aucun chiffre n'est publié tant qu'il n'est pas définitif.",
        "The commission rate and duration will be announced at launch. No figures are published until they're final.",
      ),
    },
    {
      q: t("Qui peut devenir affilié ?", "Who can become an affiliate?"),
      a: t(
        "Toute personne dont le réseau vend ses services en rendez-vous : créateurs, formateurs, agences, consultants, communautés. Les demandes seront étudiées à l'ouverture.",
        "Anyone whose network sells services in meetings: creators, trainers, agencies, consultants, communities. Applications will be reviewed at launch.",
      ),
    },
    {
      q: t("Comment serai-je prévenu ?", "How will I be notified?"),
      a: t(
        "Par e-mail, à l'adresse laissée sur la liste d'attente. Elle sert uniquement à te prévenir.",
        "By email, at the address you left on the waitlist. It's only used to notify you.",
      ),
    },
  ];
  return (
    <section id="faq-affiliation" className="mx-auto max-w-[1304px] scroll-mt-24 px-2 pt-16 sm:px-3 sm:pt-24">
      <div className="grid gap-8 px-3 sm:px-4 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] lg:gap-14 lg:px-6">
        <SectionHeading eyebrow="FAQ" title={t("Tes questions sur l'affiliation.", "Your affiliate questions.")} align="left" small />
        <div className="divide-y divide-border border-y border-border">
          {items.map((f) => (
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

/* --- Appel final ------------------------------------------------------------------------ */

function FinalCta({ notify, signedIn, t }: { notify: Cta; signedIn: boolean; t: T }) {
  return (
    <section className="px-2 pt-12 sm:px-3 sm:pt-20">
      <div className="relative isolate overflow-hidden rounded-[28px] bg-[#040806] px-5 py-14 text-center ring-1 ring-white/[0.08] sm:rounded-[36px] sm:py-16 lg:rounded-[40px]">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
          <div className="absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.16)_1px,transparent_1.2px)] bg-size-[16px_16px] [mask-image:radial-gradient(ellipse_55%_70%_at_50%_0%,black,transparent_75%)]" />
          <div className="absolute top-[-40%] left-1/2 h-[80%] w-[60%] -translate-x-1/2 rounded-[50%] bg-[rgb(31_174_122/0.14)] blur-[90px]" />
          <Grain id="affiliate-cta-grain" />
        </div>
        <div className="relative mx-auto flex max-w-[1000px] flex-col items-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/[0.05] py-1 pr-3.5 pl-1 text-[13px] font-medium text-white/75 ring-1 ring-white/10">
            <span className="rounded-full bg-brand-500/20 px-2 py-0.5 text-[11.5px] font-bold text-brand-300">{t("Affiliation", "Affiliate")}</span>
            {t("Bientôt disponible", "Coming soon")}
          </span>
          <h2 className="mt-6 text-[30px] leading-[1.1] font-extrabold tracking-[-0.04em] text-white sm:text-[44px] lg:text-[54px]">
            {t("Envie d'être parmi les premiers affiliés ?", "Want to be one of the first affiliates?")}
          </h2>
          <p className="mt-4 max-w-[520px] text-[16px] leading-relaxed text-balance text-white/60">
            {t("Laisse ton adresse : on te prévient dès l'ouverture du programme.", "Leave your email: we'll let you know as soon as the program opens.")}
          </p>
          <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row">
            <CtaButton href={notify.href} size="lg" variant="light">
              {notify.label}
              <ArrowRight className="size-4" />
            </CtaButton>
            {!signedIn && (
              <Link
                href="/connexion"
                className="inline-flex h-12 items-center gap-2 rounded-full bg-white/[0.06] px-6 text-[15px] font-semibold text-white/85 shadow-[inset_0_1px_0_rgb(255_255_255/0.1)] ring-1 ring-white/15 backdrop-blur transition-colors hover:bg-white/[0.1]"
              >
                {t("Déjà inscrit ? Se connecter", "Already a user? Log in")}
              </Link>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
