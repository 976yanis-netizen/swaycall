"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  Bell,
  BookOpen,
  ChevronsLeft,
  ChevronsRight,
  ClipboardList,
  GraduationCap,
  Home,
  LifeBuoy,
  LogOut,
  Package,
  PhoneCall,
  Puzzle,
  Settings,
  Sparkles,
  TrendingUp,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { Logo } from "@/components/brand/logo";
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
  icon: LucideIcon;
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
        { href: "/accueil", label: "Accueil", icon: Home },
        { href: "/appels", label: "Mes appels", icon: PhoneCall },
        { href: "/preparation", label: "Préparation d'appel", icon: ClipboardList },
        { href: "/copilote", label: "Mon copilote", icon: Sparkles },
        { href: "/offres", label: "Mes offres", icon: Package },
        { href: "/connaissances", label: "Base de connaissances", icon: BookOpen },
      ],
    },
    {
      label: "Progression commerciale",
      items: [
        { href: "/performances", label: "Performances", icon: TrendingUp },
        { href: "/coaching", label: "Coaching", icon: GraduationCap },
      ],
    },
  ];
  const secondary: NavItem[] = [
    { href: "/extension", label: "Extension Chrome", icon: Puzzle },
    { href: "/notifications", label: "Notifications", icon: Bell, badge: unreadCount },
    { href: "/aide", label: "Aide et feedback", icon: LifeBuoy },
    { href: "/parametres", label: "Paramètres", icon: Settings },
  ];

  const displayName = [user.firstName, user.lastName].filter(Boolean).join(" ") || user.email;
  const initials = (user.firstName?.[0] ?? user.email[0] ?? "?").toUpperCase() + (user.lastName?.[0] ?? "").toUpperCase();

  return (
    <aside
      data-collapsed={collapsed}
      className={cn(
        "sticky top-0 flex h-svh shrink-0 flex-col border-r border-sidebar-border bg-sidebar transition-[width] duration-200 ease-out",
        collapsed ? "w-[72px]" : "w-[256px]",
      )}
    >
      <div className={cn("flex h-16 items-center", collapsed ? "justify-center px-2" : "justify-between px-5")}>
        <Link href="/accueil" aria-label="Accueil SwayCall" className="rounded-md focus-visible:ring-2 focus-visible:ring-ring">
          <Logo collapsed={collapsed} />
        </Link>
        {!collapsed && (
          <span className="rounded-full border border-brand-200 bg-brand-50 px-2 py-0.5 text-[10px] font-bold tracking-wider text-brand-700 uppercase">
            Bêta
          </span>
        )}
      </div>

      <nav aria-label="Navigation principale" className="flex-1 overflow-y-auto px-3 pt-2 pb-4">
        {groups.map((group) => (
          <div key={group.label} className="mb-5">
            {!collapsed ? (
              <p className="mb-1.5 px-3 text-[11px] font-bold tracking-wider text-muted-foreground/80 uppercase">{group.label}</p>
            ) : (
              <div className="mx-auto mb-2 h-px w-6 bg-border" />
            )}
            <ul className="grid gap-0.5">
              {group.items.map((item) => (
                <NavLink key={item.href} item={item} collapsed={collapsed} active={isActive(pathname, item.href)} />
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="border-t border-sidebar-border px-3 py-3">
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
                    className={cn("size-2 rounded-full", extensionConnected ? "bg-success" : "bg-muted-foreground/30")}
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
                "flex min-w-0 flex-1 items-center gap-2.5 rounded-lg p-1.5 text-left transition-colors outline-none hover:bg-secondary focus-visible:ring-2 focus-visible:ring-ring",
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
                  <span className="block truncate text-[13px] font-semibold">{displayName}</span>
                  <span className="block truncate text-[12px] text-muted-foreground">{user.email}</span>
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
                className="grid size-8 shrink-0 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-secondary hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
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
        "group relative flex h-9 items-center gap-3 rounded-lg px-3 text-[13.5px] font-semibold transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
        active ? "bg-brand-50 text-brand-700" : "text-sidebar-foreground/75 hover:bg-secondary hover:text-sidebar-foreground",
        collapsed && "justify-center px-0",
      )}
    >
      {active && <span className="absolute top-2 bottom-2 -left-3 w-[3px] rounded-r-full bg-brand-600" aria-hidden="true" />}
      <Icon className={cn("size-[18px] shrink-0", active ? "text-brand-600" : "text-muted-foreground group-hover:text-foreground")} />
      {!collapsed && <span className="flex-1 truncate">{item.label}</span>}
      {!collapsed && item.badge ? (
        <span className="rounded-full bg-brand-600 px-1.5 py-px text-[11px] font-bold text-white tabular-nums">{item.badge > 99 ? "99+" : item.badge}</span>
      ) : null}
      {collapsed && item.badge ? <span className="absolute top-1.5 right-3 size-2 rounded-full bg-brand-600" /> : null}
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
