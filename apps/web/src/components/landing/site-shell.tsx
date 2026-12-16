import Link from "next/link";
import { Sparkles } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { cn } from "@/lib/utils";
import { homeSection, ROUTES, tr, type Locale } from "./i18n";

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

export function SiteFooter({ signedIn, locale }: { signedIn: boolean; locale: Locale }) {
  const t = tr(locale);
  const product = [
    { href: homeSection(locale, "fonctionnalites"), label: t("Fonctionnalités", "Features") },
    { href: homeSection(locale, "piliers"), label: t("La plateforme", "The platform") },
    { href: homeSection(locale, "pour-qui"), label: t("Cas d'usage", "Use cases") },
    { href: homeSection(locale, "comment-ca-marche"), label: t("Comment ça marche", "How it works") },
    { href: homeSection(locale, "faq"), label: "FAQ" },
  ];
  return (
    <footer className="mx-auto mt-16 max-w-[1280px] border-t border-border px-5 pt-14 pb-10 sm:mt-24 sm:px-10">
      <div className="flex flex-col gap-10 border-b border-border pb-10 md:flex-row md:items-start md:justify-between">
        <div className="max-w-[320px]">
          <Logo />
          <p className="mt-4 text-[13.5px] leading-relaxed text-muted-foreground">
            {t(
              "La plateforme de développement commercial des entrepreneurs. Mieux répondre aujourd'hui, mieux vendre demain.",
              "The sales growth platform for entrepreneurs. Answer better today, sell better tomorrow.",
            )}
          </p>
        </div>
        <div className="grid grid-cols-2 gap-10 text-[13.5px] sm:grid-cols-3">
          <div>
            <p className="font-bold">{t("Produit", "Product")}</p>
            <ul className="mt-3 flex flex-col gap-2 text-muted-foreground">
              {product.map((n) => (
                <li key={n.href}>
                  <a href={n.href} className="hover:text-foreground">
                    {n.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <p className="font-bold">{t("Ressources", "Resources")}</p>
            <ul className="mt-3 flex flex-col gap-2 text-muted-foreground">
              <li>
                <Link href={ROUTES.affiliate[locale]} className="hover:text-foreground">
                  {t("Affiliation", "Affiliate program")}
                </Link>
              </li>
              <li>
                <Link href={ROUTES.home[locale === "fr" ? "en" : "fr"]} hrefLang={locale === "fr" ? "en" : "fr"} className="hover:text-foreground">
                  {t("English version", "Version française")}
                </Link>
              </li>
            </ul>
          </div>
          <div>
            <p className="font-bold">{t("Compte", "Account")}</p>
            <ul className="mt-3 flex flex-col gap-2 text-muted-foreground">
              {signedIn ? (
                <li>
                  <Link href="/accueil" className="hover:text-foreground">
                    {t("Mon espace", "My workspace")}
                  </Link>
                </li>
              ) : (
                <>
                  <li>
                    <Link href="/connexion" className="hover:text-foreground">
                      {t("Se connecter", "Log in")}
                    </Link>
                  </li>
                  <li>
                    <Link href="/liste-attente" className="hover:text-foreground">
                      {t("Rejoindre la liste d'attente", "Join the waitlist")}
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
          {t("Bêta privée", "Private beta")}
        </span>
      </div>
    </footer>
  );
}
