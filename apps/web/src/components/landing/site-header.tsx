"use client";

import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowRight,
  AudioLines,
  Briefcase,
  Check,
  ChevronDown,
  ChevronRight,
  ClipboardList,
  Globe,
  History,
  LifeBuoy,
  Menu,
  MessageSquareQuote,
  X,
} from "lucide-react";
import { Logo, LogoMark } from "@/components/brand/logo";
import { cn } from "@/lib/utils";
import { homeSection, ROUTES, type Locale, type PublicPage } from "./i18n";
import { useLocale, useT } from "./locale-context";

/*
 * Barre de navigation du site public : logo, pilule en verre (méga menu « Fonctionnalités », sections, Affiliation),
 * connexion, liste d'attente et choix de la langue. Sous lg, un bouton ouvre un menu plein écran.
 * Le méga menu ne liste que des fonctionnalités réelles ; l'encart de droite est un aperçu illustratif.
 */

type Primary = { href: string; label: string; short: string };

function useFeatures() {
  const t = useT();
  const locale = useLocale();
  return [
    {
      icon: MessageSquareQuote,
      title: t("Copilote en direct", "Live copilot"),
      text: t("La bonne réplique, en haut de ta réunion.", "The right reply, at the top of your meeting."),
      href: homeSection(locale, "fonctionnalites"),
    },
    {
      icon: ClipboardList,
      title: t("Préparation d'appel", "Call preparation"),
      text: t("Ton prospect, ton objectif, tes objections.", "Your prospect, your goal, your objections."),
      href: homeSection(locale, "fonctionnalites"),
    },
    {
      icon: LifeBuoy,
      title: t("Bouton Aide", "Help button"),
      text: t("Une suggestion à la demande, sans rien taper.", "A suggestion on demand, no typing."),
      href: homeSection(locale, "comment-ca-marche"),
    },
    {
      icon: Briefcase,
      title: t("Offres et objections", "Offers and objections"),
      text: t("Tes arguments, ressortis au bon moment.", "Your arguments, surfaced at the right time."),
      href: homeSection(locale, "comment-ca-marche"),
    },
    {
      icon: AudioLines,
      title: t("Transcription", "Transcription"),
      text: t("Toi et ton prospect, captés séparément.", "You and your prospect, captured separately."),
      href: homeSection(locale, "piliers"),
    },
    {
      icon: History,
      title: t("Historique des appels", "Call history"),
      text: t("Transcriptions et suggestions, après l'appel.", "Transcripts and suggestions, after the call."),
      href: homeSection(locale, "fonctionnalites"),
    },
  ];
}

function useLinks(page: PublicPage) {
  const t = useT();
  const locale = useLocale();
  return [
    { href: homeSection(locale, "pour-qui"), label: t("Cas d'usage", "Use cases"), current: false },
    {
      href: homeSection(locale, "comment-ca-marche"),
      label: t("Comment ça marche", "How it works"),
      current: false,
    },
    {
      href: ROUTES.affiliate[locale],
      label: t("Affiliation", "Affiliate"),
      current: page === "affiliate",
    },
    { href: homeSection(locale, "faq"), label: "FAQ", current: false },
  ];
}

export function SiteHeader({ page, signedIn, primary }: { page: PublicPage; signedIn: boolean; primary: Primary }) {
  const t = useT();
  const locale = useLocale();
  const links = useLinks(page);
  // Le méga menu se pose sous toute la barre : son panneau est rendu dans le header, pas dans la pilule.
  const [headerEl, setHeaderEl] = useState<HTMLElement | null>(null);

  // Bouton à bord fin, comme la barre de Trendtrack ; plus compact entre 1024 et 1280 px.
  const button =
    "hidden h-10 items-center rounded-[12px] bg-white/[0.04] px-3.5 text-[13.5px] font-semibold text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.08)] ring-1 ring-white/15 transition-colors hover:bg-white/[0.1] sm:inline-flex xl:px-4 xl:text-[14px]";

  return (
    // Même largeur et mêmes marges que les sections : le logo s'aligne sur leurs titres (« Fonctionnalités »…).
    <header ref={setHeaderEl} className="absolute inset-x-0 top-0 z-30 mx-auto flex max-w-[1304px] items-center gap-4 px-5 pt-5 sm:px-7 sm:pt-7 lg:px-9">
      <Link href={ROUTES.home[locale]} aria-label={t("SwayCall, accueil", "SwayCall, home")} className="inline-flex shrink-0 items-center gap-2.5">
        <LogoMark className="size-8 text-white xl:size-9" />
        <span className="text-[19px] font-extrabold tracking-[-0.03em] text-white xl:text-[21px]">SwayCall</span>
      </Link>

      {/* Liens en texte, sans pilule : dans le flux entre 1024 et 1280 px, centrés sur la page au-delà. */}
      <nav
        aria-label={t("Navigation principale", "Main navigation")}
        className="hidden shrink-0 items-center gap-4 lg:ml-6 lg:flex xl:absolute xl:left-1/2 xl:ml-0 xl:-translate-x-1/2 xl:gap-6"
      >
        <FeaturesMenu container={headerEl} />
        {links.map((n) => (
          <Link
            key={n.href}
            href={n.href}
            aria-current={n.current ? "page" : undefined}
            className={cn(
              "py-2 text-[13.5px] font-medium whitespace-nowrap transition-colors xl:text-[14.5px]",
              n.current ? "text-white" : "text-white/75 hover:text-white",
            )}
          >
            {n.label}
          </Link>
        ))}
      </nav>

      <div className="ml-auto flex shrink-0 items-center gap-2 whitespace-nowrap">
        {!signedIn && (
          <Link href="/connexion" className={button}>
            {t("Se connecter", "Log in")}
          </Link>
        )}
        <Link href={primary.href} className={button}>
          {/* Libellé court dans la barre : le libellé complet chevaucherait la navigation. */}
          {primary.short}
        </Link>
        <LanguageSwitch page={page} />
        <MobileMenu page={page} signedIn={signedIn} primary={primary} />
      </div>
    </header>
  );
}

/* --- Méga menu « Fonctionnalités » ------------------------------------------------- */

function FeaturesMenu({ container }: { container: HTMLElement | null }) {
  const t = useT();
  const locale = useLocale();
  const features = useFeatures();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const closeTimer = useRef<number | undefined>(undefined);
  const pointerType = useRef("keyboard");
  const panelId = useId();

  // Fermeture : clic à l'extérieur, Échap (le focus revient sur le bouton).
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (!root.current?.contains(target) && !panel.current?.contains(target)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => () => window.clearTimeout(closeTimer.current), []);

  // Survol à la souris : ouverture immédiate, fermeture avec un court délai pour traverser l'espace vers le panneau.
  const hoverOpen = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    window.clearTimeout(closeTimer.current);
    setOpen(true);
  };
  const hoverClose = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse") return;
    window.clearTimeout(closeTimer.current);
    closeTimer.current = window.setTimeout(() => setOpen(false), 160);
  };

  return (
    <div ref={root} onPointerEnter={hoverOpen} onPointerLeave={hoverClose} className="static">
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onPointerDown={(e) => (pointerType.current = e.pointerType)}
        // Souris : le survol ouvre déjà le panneau, le clic le garde ouvert. Clavier et tactile : le clic bascule.
        onClick={() => (pointerType.current === "mouse" ? setOpen(true) : setOpen((o) => !o))}
        onKeyDown={() => (pointerType.current = "keyboard")}
        className={cn(
          "inline-flex items-center gap-1 rounded-md py-2 text-[13.5px] font-medium whitespace-nowrap transition-colors xl:text-[14.5px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400",
          open ? "text-white" : "text-white/75 hover:text-white",
        )}
      >
        {t("Fonctionnalités", "Features")}
        <ChevronDown className={cn("size-3.5 transition-transform duration-200", open && "rotate-180")} />
      </button>

      {/* Panneau : posé sous toute la barre (le header est le repère), pas sous la pilule. */}
      {container &&
        createPortal(
          <div
            ref={panel}
            id={panelId}
            hidden={!open}
            onPointerEnter={hoverOpen}
            onPointerLeave={hoverClose}
            className="absolute inset-x-5 top-full pt-3 sm:inset-x-7 lg:inset-x-9"
          >
            <div className="sc-fade-up grid overflow-hidden rounded-[24px] bg-[#0a1410]/[0.96] p-2 text-left shadow-[0_40px_80px_-30px_rgb(0_0_0/0.85),inset_0_1px_0_rgb(255_255_255/0.06)] ring-1 ring-white/10 backdrop-blur-xl lg:grid-cols-[minmax(0,1fr)_300px] xl:grid-cols-[minmax(0,1fr)_340px]">
              <div className="flex flex-col">
                <ul className="grid grid-cols-2 gap-1 p-1">
                  {features.map((f) => (
                    <li key={f.title}>
                      <a
                        href={f.href}
                        onClick={() => setOpen(false)}
                        className="group flex items-start gap-3.5 rounded-[16px] p-3 transition-colors hover:bg-white/[0.05] focus-visible:bg-white/[0.05] focus-visible:outline-none"
                      >
                        <span className="grid size-10 shrink-0 place-items-center rounded-[12px] bg-white/[0.06] text-white/80 ring-1 ring-white/[0.08] transition-colors group-hover:bg-brand-500/15 group-hover:text-brand-300 group-hover:ring-brand-400/30">
                          <f.icon className="size-[18px]" />
                        </span>
                        <span className="min-w-0 pt-0.5">
                          <span className="block text-[14.5px] font-semibold tracking-[-0.01em] text-white">{f.title}</span>
                          <span className="mt-0.5 block text-[13px] leading-snug text-white/55">{f.text}</span>
                        </span>
                      </a>
                    </li>
                  ))}
                </ul>
                <a
                  href={homeSection(locale, "fonctionnalites")}
                  onClick={() => setOpen(false)}
                  className="mx-1 mt-auto flex items-center justify-between border-t border-white/[0.07] px-3 pt-3.5 pb-2.5 text-[13.5px] font-medium text-white/65 transition-colors hover:text-white"
                >
                  {t("Toutes les fonctionnalités", "All features")}
                  <ChevronRight className="size-4" />
                </a>
              </div>
              <MenuShowcase />
            </div>
          </div>,
          container,
        )}
    </div>
  );
}

/** Encart de droite : dégradé de la marque et une réplique d'exemple, étiquetée comme telle. */
function MenuShowcase() {
  const t = useT();
  return (
    <div
      aria-hidden="true"
      className="relative hidden min-h-[300px] overflow-hidden rounded-[18px] bg-[linear-gradient(150deg,#2fae82_0%,#13684b_45%,#0d3a2a_100%)] p-5 lg:block"
    >
      <span className="absolute inset-0 bg-[radial-gradient(70%_60%_at_100%_0%,rgb(230_255_245/0.45),transparent_65%)]" />
      <span className="absolute inset-0 opacity-[0.18] mix-blend-overlay [background-image:radial-gradient(rgb(255_255_255/0.6)_1px,transparent_1.2px)] [background-size:14px_14px]" />
      <div className="relative flex h-full flex-col justify-center">
        <div className="rounded-[16px] bg-[#0b1611]/[0.88] p-4 shadow-[0_24px_50px_-20px_rgb(0_0_0/0.7)] ring-1 ring-white/10 backdrop-blur">
          <div className="flex items-center gap-2.5">
            <span className="grid size-8 place-items-center rounded-[10px] bg-white/[0.08] text-[13px] font-bold text-white ring-1 ring-white/10">C</span>
            <div className="min-w-0">
              <p className="truncate text-[13.5px] font-semibold text-white">Clara · Atelier Nord</p>
              <p className="truncate text-[11.5px] text-white/50">{t("Rendez-vous découverte", "Discovery call")}</p>
            </div>
          </div>
          <div className="mt-3.5 rounded-[12px] bg-white/[0.05] px-3 py-2.5 ring-1 ring-white/[0.07]">
            <p className="text-[11px] font-semibold text-white/45">{t("Prospect", "Prospect")}</p>
            <p className="mt-0.5 text-[12.5px] leading-snug text-white/80">{t("« J'ai reçu un devis moins cher. »", "“I got a cheaper quote.”")}</p>
          </div>
          <div className="mt-2 rounded-[12px] bg-white px-3 py-2.5 text-[#1c2420]">
            <p className="flex items-center gap-1.5 text-[11px]">
              <span className="size-1.5 rounded-full bg-[var(--sg-objection)]" />
              <span className="font-bold text-[var(--sg-objection)]">{t("À dire", "Say")}</span>
              <span className="truncate text-black/45">· {t("Objection tarifaire", "Price objection")}</span>
            </p>
            <p className="mt-1 text-[12.5px] leading-snug font-semibold">
              {t(
                "« Qu'est-ce que cet autre devis inclut pour le suivi après la mise en ligne ? »",
                "“What does that other quote include for support after launch?”",
              )}
            </p>
          </div>
        </div>
        <p className="mt-3 text-center text-[11px] font-medium text-white/70">{t("Aperçu illustratif", "Illustrative preview")}</p>
      </div>
    </div>
  );
}

/* --- Choix de la langue ------------------------------------------------------------ */

const LANGS: { key: Locale; short: string; label: string }[] = [
  { key: "fr", short: "FR", label: "Français" },
  { key: "en", short: "EN", label: "English" },
];

function LanguageSwitch({ page }: { page: PublicPage }) {
  const t = useT();
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={root} className="relative hidden lg:block">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label={t("Langue : français", "Language: English")}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex items-center gap-1 rounded-full px-2 py-2 text-[13.5px] font-semibold text-white/75 xl:text-[14.5px] transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400"
      >
        {locale.toUpperCase()}
        <ChevronDown className={cn("size-3.5 transition-transform duration-200", open && "rotate-180")} />
      </button>
      <ul
        id={menuId}
        hidden={!open}
        className="sc-fade-up absolute top-full right-0 mt-2 w-[168px] rounded-[16px] bg-[#0a1410]/[0.96] p-1.5 shadow-[0_24px_50px_-20px_rgb(0_0_0/0.8)] ring-1 ring-white/10 backdrop-blur-xl"
      >
        {LANGS.map((l) => (
          <li key={l.key}>
            <Link
              href={ROUTES[page][l.key]}
              hrefLang={l.key}
              lang={l.key}
              aria-current={l.key === locale ? "true" : undefined}
              onClick={() => setOpen(false)}
              className={cn(
                "flex items-center gap-2.5 rounded-[11px] px-3 py-2 text-[13.5px] transition-colors hover:bg-white/[0.06]",
                l.key === locale ? "font-semibold text-white" : "text-white/65",
              )}
            >
              <span className="w-6 text-[11.5px] font-bold text-white/45">{l.short}</span>
              {l.label}
              {l.key === locale && <Check className="ml-auto size-3.5 text-brand-400" />}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

/* --- Menu mobile -------------------------------------------------------------------- */

function MobileMenu({ page, signedIn, primary }: { page: PublicPage; signedIn: boolean; primary: Primary }) {
  const t = useT();
  const locale = useLocale();
  const features = useFeatures();
  const links = useLinks(page);
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [openedAt, setOpenedAt] = useState(pathname);

  // Changement de page : le menu se referme (ajustement pendant le rendu, sans effet).
  if (openedAt !== pathname) {
    setOpenedAt(pathname);
    setOpen(false);
  }

  // Page figée derrière le menu ouvert, Échap pour fermer.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const close = () => setOpen(false);

  return (
    <div className="lg:hidden">
      <button
        type="button"
        aria-expanded={open}
        aria-label={open ? t("Fermer le menu", "Close menu") : t("Ouvrir le menu", "Open menu")}
        onClick={() => setOpen((o) => !o)}
        className="grid size-10 place-items-center rounded-full bg-white/[0.06] text-white ring-1 ring-white/15 backdrop-blur-md"
      >
        <Menu className="size-[18px]" />
      </button>

      {/* Rendu dans <body> : le hero coupe ce qui déborde et crée son propre contexte d'empilement. */}
      {open &&
        createPortal(
          <div
            lang={locale}
            role="dialog"
            aria-modal="true"
            aria-label={t("Menu", "Menu")}
            className="sc-fade-up fixed inset-0 z-50 overflow-y-auto bg-[#06100c]/[0.98] px-5 pt-5 pb-8 font-sans backdrop-blur-xl sm:px-8 sm:pt-7"
          >
            <div className="mb-6 flex items-center justify-between">
              <Link href={ROUTES.home[locale]} onClick={close} aria-label={t("SwayCall, accueil", "SwayCall, home")}>
                <Logo onDark />
              </Link>
              <button
                type="button"
                autoFocus
                onClick={close}
                aria-label={t("Fermer le menu", "Close menu")}
                className="grid size-10 place-items-center rounded-full bg-white/[0.06] text-white ring-1 ring-white/15"
              >
                <X className="size-[18px]" />
              </button>
            </div>
            <p className="px-1 text-[12px] font-semibold tracking-[0.02em] text-white/45">{t("Fonctionnalités", "Features")}</p>
            <ul className="mt-2 grid gap-1 sm:grid-cols-2">
              {features.map((f) => (
                <li key={f.title}>
                  <a href={f.href} onClick={close} className="flex items-center gap-3 rounded-[14px] p-2.5 active:bg-white/[0.05]">
                    <span className="grid size-9 shrink-0 place-items-center rounded-[11px] bg-white/[0.06] text-white/80 ring-1 ring-white/[0.08]">
                      <f.icon className="size-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-[14.5px] font-semibold text-white">{f.title}</span>
                      <span className="block truncate text-[12.5px] text-white/50">{f.text}</span>
                    </span>
                  </a>
                </li>
              ))}
            </ul>

            <ul className="mt-5 grid border-t border-white/[0.08] pt-3">
              {links.map((n) => (
                <li key={n.href}>
                  <Link
                    href={n.href}
                    onClick={close}
                    aria-current={n.current ? "page" : undefined}
                    className={cn(
                      "flex items-center justify-between rounded-[12px] px-2.5 py-3 text-[16px] font-semibold",
                      n.current ? "text-white" : "text-white/75",
                    )}
                  >
                    {n.label}
                    <ChevronRight className="size-4 text-white/35" />
                  </Link>
                </li>
              ))}
            </ul>

            <div className="mt-4 flex items-center gap-2 border-t border-white/[0.08] px-1 pt-5">
              <Globe className="size-4 text-white/45" />
              <div className="ml-1 inline-flex rounded-full bg-white/[0.05] p-1 ring-1 ring-white/10">
                {LANGS.map((l) => (
                  <Link
                    key={l.key}
                    href={ROUTES[page][l.key]}
                    hrefLang={l.key}
                    lang={l.key}
                    aria-current={l.key === locale ? "true" : undefined}
                    className={cn("rounded-full px-3.5 py-1.5 text-[13px] font-semibold", l.key === locale ? "bg-white text-[#06100c]" : "text-white/65")}
                  >
                    {l.label}
                  </Link>
                ))}
              </div>
            </div>

            <div className="mt-8 grid gap-2.5">
              <Link
                href={primary.href}
                onClick={close}
                className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-white text-[15px] font-semibold text-[#06100c]"
              >
                {primary.label}
                <ArrowRight className="size-4" />
              </Link>
              {!signedIn && (
                <Link
                  href="/connexion"
                  onClick={close}
                  className="inline-flex h-12 items-center justify-center rounded-full text-[15px] font-semibold text-white/80 ring-1 ring-white/15"
                >
                  {t("Se connecter", "Log in")}
                </Link>
              )}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}
