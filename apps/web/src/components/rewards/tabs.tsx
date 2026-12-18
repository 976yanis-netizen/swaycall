"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Gift, History, LayoutDashboard, ListChecks, Trophy, UserPlus } from "lucide-react";

const TABS = [
  { href: "/rewards/espace", label: "Vue d'ensemble", icon: LayoutDashboard },
  { href: "/rewards/espace/missions", label: "Missions", icon: ListChecks },
  { href: "/rewards/espace/boutique", label: "Boutique", icon: Gift },
  { href: "/rewards/espace/parrainage", label: "Parrainage", icon: UserPlus },
  { href: "/rewards/espace/classement", label: "Classement", icon: Trophy },
  { href: "/rewards/espace/historique", label: "Historique", icon: History },
];

export function RewardsTabs({ todo }: { todo: number }) {
  const path = usePathname();
  return (
    <nav className="rw-tabs" aria-label="Espace Rewards">
      {TABS.map((tab) => (
        <Link key={tab.href} href={tab.href} aria-current={path === tab.href ? "page" : undefined}>
          <tab.icon className="size-4" />
          {tab.label}
          {tab.href.endsWith("missions") && todo > 0 && <span className="rw-tab-count">{todo}</span>}
        </Link>
      ))}
    </nav>
  );
}
