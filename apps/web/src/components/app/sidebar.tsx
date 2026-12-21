"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronsLeft, ChevronsRight, LogOut, Settings, UserRound } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { CopilotOrb } from "@/components/brand/copilot-orb";
import { useAssistant } from "@/components/assistant/assistant-provider";
import {
  AccueilIcon,
  AideIcon,
  AppelsIcon,
  CoachingIcon,
  ConnaissancesIcon,
  CopiloteIcon,
  DocumentIcon,
  ExtensionIcon,
  NotificationsIcon,
  OffresIcon,
  ParametresIcon,
  PerformancesIcon,
  type IconComponent,
} from "@/components/brand/app-icons";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  icon: IconComponent;
  badge?: number;
}

const STORAGE_KEY = "sc:sidebar-collapsed";

export function Sidebar({
  user,
  unreadCount,
  extensionConnected,
}: {
  user: { firstName: string | null; lastName: string | null; email: string; avatarUrl: string | null };
  unreadCount: number;
  extensionConnected: boolean;
}) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const assistant = useAssistant();

  useEffect(() => {
    // Préférence d'interface uniquement : localStorage est approprié ici.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCollapsed(window.localStorage.getItem(STORAGE_KEY) === "1");
  }, []);

  const toggle = () => {
    setCollapsed((c) => {
      window.localStorage.setItem(STORAGE_KEY, c ? "0" : "1");
      return !c;
    });
  };

  const groups: { label: string; items: NavItem[] }[] = [
    {
      label: "Espace de travail",
      items: [
        { href: "/accueil", label: "Accueil", icon: AccueilIcon },
        { href: "/appels", label: "Mes appels", icon: AppelsIcon },
        { href: "/preparation", label: "Préparation d'appel", icon: DocumentIcon },
        { href: "/copilote", label: "Mon copilote", icon: CopiloteIcon },
        { href: "/offres", label: "Mes offres", icon: OffresIcon },
        { href: "/connaissances", label: "Base de connaissances", icon: ConnaissancesIcon },
      ],
    },
    {
      label: "Progression commerciale",
      items: [
        { href: "/performances", label: "Performances", icon: PerformancesIcon },
        { href: "/coaching", label: "Coaching", icon: CoachingIcon },
      ],
    },
  ];
  const secondary: NavItem[] = [
    { href: "/extension", label: "Extension Chrome", icon: ExtensionIcon },
    { href: "/notifications", label: "Notifications", icon: NotificationsIcon, badge: unreadCount },
    { href: "/aide", label: "Aide et feedback", icon: AideIcon },
    { href: "/parametres", label: "Paramètres", icon: ParametresIcon },
  ];

  const displayName = [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email;
  const initials = (user.firstName?.[0] ?? user.email[0] ?? "?").toUpperCase() + (user.lastName?.[0] ?? "").toUpperCase();

  return (
    <aside
      data-collapsed={collapsed}
      className={cn(
        "flex h-svh shrink-0 flex-col bg-sidebar text-sidebar-foreground transition-[width] duration-200 ease-out",
        collapsed ? "w-[72px]" : "w-[248px]",
      )}
    >
      <div className={cn("flex h-16 items-center", collapsed ? "justify-center px-2" : "justify-between px-5")}>
        <Link href="/accueil" aria-label="Accueil SwayCall" className="rounded-md focus-visible:ring-2 focus-visible:ring-white/40">
          <Logo collapsed={collapsed} onDark />
        </Link>
        {!collapsed && (
          <span className="rounded-full bg-sidebar-accent px-2 py-0.5 text-[10px] font-bold tracking-wider text-sidebar-muted uppercase">
            Bêta
          </span>
        )}
      </div>

      <div className={cn("px-3 pb-3", collapsed && "flex justify-center")}>
        <AssistantTrigger collapsed={collapsed} open={assistant.open} onClick={assistant.toggle} />
      </div>

      <nav aria-label="Navigation principale" className="sc-scroll-dark flex-1 overflow-y-auto px-3 pt-1 pb-4">
        {groups.map((group) => (
          <div key={group.label} className="mb-4">
            {!collapsed ? (
              <p className="mb-1 px-2.5 text-[12px] font-medium text-sidebar-muted">{group.label}</p>
            ) : (
              <div className="mx-auto mb-2 h-px w-6 bg-sidebar-border" />
            )}
            <ul className="grid gap-0.5">
              {group.items.map((item) => (
                <NavLink key={item.href} item={item} collapsed={collapsed} active={isActive(pathname, item.href)} />
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="px-3 pt-2 pb-3">
        <ul className="grid gap-0.5">
          {secondary.map((item) => (
            <NavLink
              key={item.href}
              item={item}
              collapsed={collapsed}
              active={isActive(pathname, item.href)}
              trailing={
                item.href === "/extension" ? (
                  <span
                    className={cn("size-2 rounded-full", extensionConnected ? "bg-brand-400" : "bg-white/25")}
                    aria-label={extensionConnected ? "Extension connectée" : "Extension non connectée"}
                  />
                ) : undefined
              }
            />
          ))}
        </ul>

        <div className={cn("mt-3 flex items-center gap-1", collapsed && "flex-col")}>
          <DropdownMenu>
            <DropdownMenuTrigger
              className={cn(
                "flex min-w-0 flex-1 items-center gap-2.5 rounded-lg p-1.5 text-left transition-colors outline-none hover:bg-sidebar-hover focus-visible:ring-2 focus-visible:ring-white/40",
                collapsed && "flex-none",
              )}
              aria-label="Menu du compte"
            >
              {user.avatarUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={user.avatarUrl} alt="" referrerPolicy="no-referrer" className="size-8 shrink-0 rounded-full object-cover" />
              ) : (
                <span className="grid size-8 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand-400 to-brand-700 text-[12px] font-bold text-white">
                  {initials}
                </span>
              )}
              {!collapsed && (
                <span className="min-w-0">
                  <span className="block truncate text-[13px] font-semibold text-white">{displayName}</span>
                  <span className="block truncate text-[12px] text-sidebar-muted">{user.email}</span>
                </span>
              )}
            </DropdownMenuTrigger>
            <DropdownMenuContent side="top" align="start" className="w-60">
              <DropdownMenuLabel className="truncate text-xs font-medium text-muted-foreground">{user.email}</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem asChild>
                <Link href="/parametres">
                  <UserRound /> Mon compte
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild>
                <Link href="/parametres?section=preferences">
                  <Settings /> Paramètres
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <form action="/auth/deconnexion" method="post">
                <DropdownMenuItem asChild>
                  <button type="submit" className="w-full">
                    <LogOut /> Se déconnecter
                  </button>
                </DropdownMenuItem>
              </form>
            </DropdownMenuContent>
          </DropdownMenu>
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                type="button"
                onClick={toggle}
                aria-label={collapsed ? "Déplier la barre latérale" : "Réduire la barre latérale"}
                className="grid size-8 shrink-0 place-items-center rounded-md text-sidebar-muted transition-colors hover:bg-sidebar-hover hover:text-white focus-visible:ring-2 focus-visible:ring-white/40 focus-visible:outline-none"
              >
                {collapsed ? <ChevronsRight className="size-4" /> : <ChevronsLeft className="size-4" />}
              </button>
            </TooltipTrigger>
            <TooltipContent side="right">{collapsed ? "Déplier" : "Réduire"}</TooltipContent>
          </Tooltip>
        </div>
      </div>
    </aside>
  );
}

function isActive(pathname: string, href: string) {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavLink({
  item,
  collapsed,
  active,
  trailing,
}: {
  item: NavItem;
  collapsed: boolean;
  active: boolean;
  trailing?: React.ReactNode;
}) {
  const Icon = item.icon;
  const link = (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "group relative flex h-8 items-center gap-2.5 rounded-lg px-2.5 text-[13px] font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-white/40",
        active ? "bg-sidebar-accent text-white" : "text-sidebar-foreground/85 hover:bg-sidebar-hover hover:text-white",
        collapsed && "justify-center px-0",
      )}
    >
      <Icon className={cn("size-4 shrink-0", active ? "text-white" : "text-sidebar-muted group-hover:text-white")} />
      {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
      {!collapsed && item.badge ? (
        <span className="rounded-full bg-brand-700 px-1.5 py-px text-[11px] font-bold text-white tabular-nums">{item.badge > 99 ? "99+" : item.badge}</span>
      ) : null}
      {collapsed && item.badge ? <span className="absolute top-1.5 right-3 size-2 rounded-full bg-brand-500" /> : null}
      {!collapsed && trailing}
    </Link>
  );
  return (
    <li>
      {collapsed ? (
        <Tooltip>
          <TooltipTrigger asChild>{link}</TooltipTrigger>
          <TooltipContent side="right">{item.label}</TooltipContent>
        </Tooltip>
      ) : (
        link
      )}
    </li>
  );
}

/** Ouvre ou ferme l'assistant (raccourci ⌘J / Ctrl+J). */
function AssistantTrigger({ collapsed, open, onClick }: { collapsed: boolean; open: boolean; onClick: () => void }) {
  const [mac, setMac] = useState(true);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMac(/Mac|iPhone|iPad/.test(navigator.platform));
  }, []);
  const button = (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={open}
      aria-label={collapsed ? "Assistant SwayCall" : undefined}
      className={cn(
        "flex h-9 items-center gap-2.5 rounded-lg border border-white/10 bg-white/[0.06] text-[13px] font-medium text-sidebar-foreground/90 transition-colors outline-none hover:bg-white/10 hover:text-white focus-visible:ring-2 focus-visible:ring-white/40",
        open && "border-white/20 bg-white/10 text-white",
        collapsed ? "w-9 justify-center" : "w-full px-2.5",
      )}
    >
      <CopilotOrb size={16} state={open ? "live" : "ready"} />
      {!collapsed && (
        <>
          <span className="flex-1 text-left">Assistant</span>
          <kbd className="font-sans text-[11px] text-sidebar-muted">{mac ? "⌘J" : "Ctrl J"}</kbd>
        </>
      )}
    </button>
  );
  return collapsed ? (
    <Tooltip>
      <TooltipTrigger asChild>{button}</TooltipTrigger>
      <TooltipContent side="right">Assistant</TooltipContent>
    </Tooltip>
  ) : (
    button
  );
}
