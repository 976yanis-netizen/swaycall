import Link from "next/link";
import { cn } from "@/lib/utils";

export function CopilotTabs({ active }: { active: "profils" | "activite" }) {
  const tabs = [
    { key: "profils", href: "/copilote", label: "Profils de copilote" },
    { key: "activite", href: "/copilote/activite", label: "Mon activité" },
  ] as const;
  return (
    <div className="mb-8 inline-flex rounded-xl border bg-secondary/60 p-1">
      {tabs.map((t) => (
        <Link
          key={t.key}
          href={t.href}
          aria-current={active === t.key ? "page" : undefined}
          className={cn(
            "rounded-lg px-3.5 py-1.5 text-[13.5px] font-semibold transition-colors",
            active === t.key ? "bg-card text-foreground shadow-xs" : "text-muted-foreground hover:text-foreground",
          )}
        >
          {t.label}
        </Link>
      ))}
    </div>
  );
}
