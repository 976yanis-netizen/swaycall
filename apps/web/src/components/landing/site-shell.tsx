import Link from "next/link";
import { Sparkles } from "lucide-react";
import { LogoMark } from "@/components/brand/logo";
import { cn } from "@/lib/utils";
import { homeSection, ROUTES, tr, type Locale, type PublicPage } from "./i18n";

/*
 * Pièces communes aux pages publiques (accueil, affiliation) : fond du hero, titres de section, pied de page.
 */

/** Grain photographique posé sur les blocs sombres. `id` unique par bloc (filtre SVG). */
export function Grain({ id, className }: { id: string; className?: string }) {
  return (
    <svg aria-hidden="true" className={cn("pointer-events-none absolute inset-0 size-full opacity-[0.2] mix-blend-overlay", className)}>
      <filter id={id}>
        <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" stitchTiles="stitch" />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width="100%" height="100%" filter={`url(#${id})`} />
    </svg>
  );
}

/** Fond du hero : base sombre, champ de lumière verte qui monte du bas en ondulant, quadrillage qui s'efface vers le haut, grain. */
export function HeroBackdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10 overflow-hidden [--field-ceiling:490px] sm:[--field-ceiling:590px] lg:[--field-ceiling:640px]">
      {/* Champ lumineux : dégradé plein en bas, bord supérieur ondulant (nappes floues qui dérivent lentement) */}
      <div className="absolute inset-x-0 bottom-0 h-(--field-ceiling) bg-[linear-gradient(to_top,rgb(31_174_122/0.95),rgb(22_120_86/0.45)_45%,transparent)]" />
      <div className="sc-field absolute bottom-[calc(var(--field-ceiling)*0.3)] left-[-20%] h-[calc(var(--field-ceiling)*0.55)] w-[75%] rounded-[50%] bg-[rgb(31_174_122/0.45)] blur-[90px]" />
      <div className="sc-field absolute right-[-15%] bottom-[calc(var(--field-ceiling)*0.25)] h-[calc(var(--field-ceiling)*0.6)] w-[70%] rounded-[50%] bg-[rgb(63_197_148/0.4)] blur-[100px] [animation-delay:-7s] [animation-direction:reverse]" />
      <div className="sc-field absolute bottom-[calc(var(--field-ceiling)*0.1)] left-[20%] h-[calc(var(--field-ceiling)*0.5)] w-[60%] rounded-[50%] bg-[rgb(95_227_201/0.3)] blur-[90px] [animation-delay:-13s]" />
      {/* Quadrillage 28 px, visible en bas, effacé vers le haut */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,rgb(255_255_255/0.08)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.08)_1px,transparent_1px)] bg-size-[28px_28px] bg-top [mask-image:linear-gradient(to_top,black_18%,transparent_82%)]" />
      <Grain id="hero-grain" className="opacity-[0.2]" />
    </div>
  );
}

export function SectionHeading({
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

/* --- Pied de page -------------------------------------------------------------- */

type FooterLink = { href: string; label: string; route?: boolean };

/**
 * Pied de page sombre, bord à bord, façon Trendtrack : la feuille blanche (`SheetMain`) s'arrondit au-dessus.
 * Pas de réseaux sociaux tant que SwayCall n'a pas de comptes officiels.
 */
export function SiteFooter({ signedIn, locale, page = "home" }: { signedIn: boolean; locale: Locale; page?: PublicPage }) {
  const t = tr(locale);
  const columns: { title: string; links: FooterLink[] }[] = [
    {
      title: "Navigation",
      links: [
        { href: homeSection(locale, "pour-qui"), label: t("Cas d'usage", "Use cases") },
        { href: homeSection(locale, "comment-ca-marche"), label: t("Comment ça marche", "How it works") },
        { href: homeSection(locale, "piliers"), label: t("La plateforme", "The platform") },
        { href: ROUTES.affiliate[locale], label: t("Affiliation", "Affiliate program"), route: true },
        { href: homeSection(locale, "faq"), label: "FAQ" },
      ],
    },
    {
      title: t("Fonctionnalités", "Features"),
      links: [
        { href: homeSection(locale, "fonctionnalites"), label: t("Copilote en direct", "Live copilot") },
        { href: homeSection(locale, "fonctionnalites"), label: t("Préparation d'appel", "Call preparation") },
        { href: homeSection(locale, "comment-ca-marche"), label: t("Bouton Aide", "Help button") },
        { href: homeSection(locale, "comment-ca-marche"), label: t("Offres et objections", "Offers and objections") },
        { href: homeSection(locale, "piliers"), label: t("Transcription", "Transcription") },
        { href: homeSection(locale, "fonctionnalites"), label: t("Historique des appels", "Call history") },
      ],
    },
    {
      title: t("Compte", "Account"),
      links: signedIn
        ? [{ href: "/accueil", label: t("Mon espace", "My workspace"), route: true }]
        : [
            { href: "/connexion", label: t("Se connecter", "Log in"), route: true },
            { href: "/liste-attente", label: t("Rejoindre la liste d'attente", "Join the waitlist"), route: true },
          ],
    },
  ];
  const langs: { key: Locale; label: string }[] = [
    { key: "fr", label: "Français" },
    { key: "en", label: "English" },
  ];
  const linkClass =
    "rounded-sm text-white/55 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400";

  return (
    <footer className="relative isolate overflow-hidden text-white">
      {/* Halo vert discret au ras du bas, rappel du champ lumineux du hero */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute bottom-[-55%] left-1/2 h-[70%] w-[80%] -translate-x-1/2 rounded-[50%] bg-[rgb(31_174_122/0.16)] blur-[110px]" />
        <Grain id="footer-grain" className="opacity-[0.16]" />
      </div>
      <div className="mx-auto max-w-[1304px] px-5 pt-16 pb-10 sm:px-7 sm:pt-24 lg:px-9">
        <div className="flex flex-col gap-12 lg:flex-row lg:justify-between">
          <div className="flex flex-col gap-6">
            <Link
              href={ROUTES.home[locale]}
              aria-label={t("SwayCall, accueil", "SwayCall, home")}
              className="inline-flex items-center gap-2.5 self-start"
            >
              <LogoMark className="size-8 text-white xl:size-9" />
              <span className="text-[19px] font-extrabold tracking-[-0.03em] text-white xl:text-[21px]">SwayCall</span>
            </Link>
            <p className="max-w-[300px] text-[14px] leading-relaxed text-white/55">
              {t("Mieux répondre aujourd'hui. Mieux vendre demain.", "Answer better today. Sell better tomorrow.")}
            </p>
            <nav aria-label={t("Langue", "Language")} className="inline-flex self-start rounded-[12px] bg-white/[0.06] p-1 ring-1 ring-white/10">
              {langs.map((l) => (
                <Link
                  key={l.key}
                  href={ROUTES[page][l.key]}
                  hrefLang={l.key}
                  aria-current={l.key === locale ? "true" : undefined}
                  className={cn(
                    "rounded-[9px] px-3.5 py-2 text-[13.5px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-brand-400",
                    l.key === locale ? "bg-white/[0.1] text-white" : "text-white/55 hover:text-white",
                  )}
                >
                  {l.label}
                </Link>
              ))}
            </nav>
          </div>

          <div className="grid grid-cols-2 gap-x-8 gap-y-10 sm:grid-cols-3 lg:gap-x-20">
            {columns.map((c) => (
              <div key={c.title}>
                <p className="text-[16px] font-bold tracking-[-0.01em]">{c.title}</p>
                <ul className="mt-5 flex flex-col gap-3 text-[14.5px]">
                  {c.links.map((l) => (
                    <li key={l.label}>
                      {l.route ? (
                        <Link href={l.href} className={linkClass}>
                          {l.label}
                        </Link>
                      ) : (
                        <a href={l.href} className={linkClass}>
                          {l.label}
                        </a>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-16 flex flex-wrap items-center justify-between gap-3 border-t border-dashed border-white/15 pt-7 text-[13.5px] text-white/50 sm:mt-20">
          <span>
            © {new Date().getFullYear()} SwayCall. {t("Tous droits réservés.", "All rights reserved.")}
          </span>
          <span className="inline-flex items-center gap-2">
            <span className="size-1.5 rounded-full bg-brand-400" />
            {t("Bêta privée", "Private beta")}
          </span>
        </div>
      </div>
    </footer>
  );
}
