"use client";
import { useEffect, useRef, useState } from "react";
import { MarketingContainer } from "../marketing/container";
import Link from "next/link";
import {
  ArrowRight,
  ChevronDown,
  Menu,
  X,
  BookOpen,
  AudioLines,
  MessagesSquare,
  ClipboardList,
  ChartNoAxesCombined,
  FileText,
  Presentation,
  Target,
  Video,
  Phone,
  Handshake,
  Tag,
  ScanText,
  MonitorPlay,
  Calculator,
  PencilLine,
} from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { marketingPages, marketingPaths, type MarketingPath } from "@swaycall/shared/marketing";
import { useLocale, useT } from "./locale-context";
import { ENGLISH_ENABLED, ROUTES, type PublicPage } from "./i18n";
import { featureGroups, toolGroups, type Primary } from "../marketing/config";
import "../marketing/marketing.css";

const examples = marketingPaths.filter((path) => path.startsWith("/exemples/"));
const panels = [
  {
    title: "Fonctionnalités",
    href: "/fonctionnalites",
    groups: featureGroups,
    icons: [ClipboardList, BookOpen, AudioLines, MessagesSquare, ScanText, FileText, ChartNoAxesCombined, Presentation, Target],
  },
  {
    title: "Exemples",
    href: "/exemples",
    groups: [
      { name: "En rendez-vous", paths: examples.slice(0, 3) },
      { name: "Décision et suivi", paths: examples.slice(3) },
      { name: "Sans compte", paths: ["/demo"] },
    ],
    icons: [Phone, Tag, Presentation, Target, Handshake, FileText, MonitorPlay],
  },
  {
    title: "Outils gratuits",
    href: "/outils",
    groups: toolGroups,
    icons: [ClipboardList, MessagesSquare, FileText, BookOpen, Video, Presentation, PencilLine, ScanText, Target, Calculator],
  },
] satisfies { title: string; href: MarketingPath; groups: { name: string; paths: MarketingPath[] }[]; icons: (typeof Menu)[] }[];
function Panel({ panel, close }: { panel: (typeof panels)[number]; close: () => void }) {
  let offset = 0;
  return (
    <div className="mk-menu">
      {panel.groups.map((group) => (
        <div key={group.name}>
          <p>{group.name}</p>
          {group.paths.map((path: MarketingPath) => {
            const Icon = panel.icons[offset++];
            return (
              <Link key={path} href={path} prefetch={false} onClick={close}>
                <Icon size={17} />
                <span>
                  {marketingPages[path]}
                  {path === "/fonctionnalites/preparation-appel" && <small>Arguments et objections à anticiper</small>}
                  {path === "/fonctionnalites/copilote" && <small>Prompteur intelligent et aide en direct</small>}
                  {["/fonctionnalites/compte-rendu", "/fonctionnalites/coaching", "/fonctionnalites/analyse-appels"].includes(path) && (
                    <small>À venir</small>
                  )}
                  {path === "/demo" && <small>Teste le prompteur sur un appel</small>}
                </span>
              </Link>
            );
          })}
        </div>
      ))}
      <Link className="mk-menu-index" href={panel.href} onClick={close}>
        {marketingPages[panel.href]} <ArrowRight size={16} />
      </Link>
    </div>
  );
}
export function SiteHeader({ signedIn, primary, page }: { signedIn: boolean; primary: Primary; page: PublicPage }) {
  const locale = useLocale(),
    t = useT();
  const [open, setOpen] = useState<number | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const nav = useRef<HTMLElement>(null);
  const timer = useRef<number>(undefined);
  const clear = () => window.clearTimeout(timer.current);
  const close = () => {
    clear();
    setOpen(null);
    dialog.current?.close();
  };
  useEffect(() => {
    function outside(e: PointerEvent) {
      if (!nav.current?.contains(e.target as Node)) {
        clear();
        setOpen(null);
      }
    }
    document.addEventListener("pointerdown", outside);
    return () => {
      clear();
      document.removeEventListener("pointerdown", outside);
    };
  }, []);
  const links =
    locale === "fr"
      ? [
          ["/tarifs", "Tarifs"],
          ["/affiliation", "Affiliation"],
        ]
      : [
          ["/en#fonctionnalites", "Features"],
          ["/en#pour-qui", "Use cases"],
          ["/en#comment-ca-marche", "How it works"],
          ["/en#faq", "FAQ"],
        ];
  const direct = links.map(([href, label]) => (
    <Link key={href} href={href} onClick={close}>
      {label}
    </Link>
  ));
  const login = !signedIn && (
    <Link href="/connexion" onClick={close}>
      {t("Connexion", "Log in")}
    </Link>
  );
  const lang = locale === "fr" ? "en" : "fr";
  const language = (
    <Link href={ROUTES[page][lang]} onClick={close} hrefLang={lang} aria-label={t("Accueil en anglais", "Home in French")}>
      {lang.toUpperCase()}
    </Link>
  );
  const logo = (
    <Link href={ROUTES.home[locale]} aria-label={t("SwayCall, accueil", "SwayCall, home")} onClick={close}>
      <Logo onDark className="h-7 xl:h-[30px]" />
    </Link>
  );
  return (
    <MarketingContainer as="header" className="mk-header" data-zone="Menu">
      {logo}
      <nav
        aria-label={t("Navigation principale", "Main navigation")}
        ref={nav}
        onBlur={(e) => {
          if (!e.currentTarget.contains(e.relatedTarget)) close();
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape" && open !== null) {
            nav.current?.querySelector<HTMLButtonElement>("[aria-expanded=true]")?.focus();
            close();
          }
        }}
      >
        {locale === "fr" &&
          panels.map((panel, i) => (
            <div
              key={panel.href}
              onPointerEnter={(e) => {
                if (e.pointerType === "mouse") {
                  clear();
                  setOpen(i);
                }
              }}
              onPointerLeave={(e) => {
                if (e.pointerType === "mouse") {
                  clear();
                  timer.current = window.setTimeout(() => setOpen(null), 240);
                }
              }}
            >
              <button
                onClick={(e) => {
                  clear();
                  setOpen(open === i && (e.detail === 0 || !window.matchMedia("(hover:hover)").matches) ? null : i);
                }}
                aria-expanded={open === i}
                aria-controls={"nav-" + i}
              >
                {panel.title}
                <ChevronDown size={14} />
              </button>
              <div id={"nav-" + i} hidden={open !== i} className="mk-flyout">
                <Panel panel={panel} close={close} />
              </div>
            </div>
          ))}
        {direct}
      </nav>
      <div className="mk-account">
        {login}
        <Link className="mk-access" href={primary.href}>
          <span>{primary.label}</span>
          <span>{primary.short}</span>
        </Link>
        {ENGLISH_ENABLED && language}
      </div>
      <button className="mk-burger" aria-label={t("Ouvrir le menu", "Open menu")} onClick={() => dialog.current?.showModal()}>
        <Menu size={21} />
      </button>
      <dialog ref={dialog} data-zone="Menu mobile" aria-label="Menu" className="mk-mobile">
        <div>
          {logo}
          <button autoFocus onClick={close} aria-label={t("Fermer le menu", "Close menu")}>
            <X />
          </button>
        </div>
        {locale === "fr" &&
          panels.map((panel) => (
            <details name="mobile" key={panel.href}>
              <summary>
                {panel.title}
                <ChevronDown size={18} />
              </summary>
              <Panel panel={panel} close={close} />
            </details>
          ))}
        {direct}
        {login}
        <Link href={primary.href} className="mk-access" onClick={close}>
          {primary.label}
        </Link>
        {ENGLISH_ENABLED && language}
      </dialog>
    </MarketingContainer>
  );
}
