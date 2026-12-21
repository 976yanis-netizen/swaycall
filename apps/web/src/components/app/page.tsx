import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export function PageContainer({ children, className, width = "default" }: { children: React.ReactNode; className?: string; width?: "default" | "narrow" | "wide" }) {
  return (
    <main
      id="contenu"
      className={cn(
        "mx-auto w-full px-[clamp(16px,3.4cqi,34px)] pt-[34px] pb-20",
        width === "narrow" && "max-w-3xl",
        width === "default" && "max-w-[1240px]",
        width === "wide" && "max-w-7xl",
        className,
      )}
    >
      {children}
    </main>
  );
}

export function PageHeader({
  title,
  description,
  actions,
  eyebrow,
}: {
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  eyebrow?: React.ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        {eyebrow && <div className="mb-2">{eyebrow}</div>}
        <h1 className="text-[clamp(30px,3.5cqi,40px)] leading-[1.08] font-extrabold tracking-[-0.045em] text-balance">{title}</h1>
        {description && <p className="mt-2.5 max-w-2xl text-[16px] leading-relaxed text-pretty text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
    </div>
  );
}

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon: LucideIcon;
  title: string;
  description: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center rounded-2xl border border-dashed bg-card/60 px-6 py-14 text-center", className)}>
      <div className="grid size-12 place-items-center rounded-xl border bg-card shadow-xs">
        <Icon className="size-5 text-brand-600" />
      </div>
      <h3 className="mt-4 text-[16px] font-bold">{title}</h3>
      <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted-foreground">{description}</p>
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}

export function SoonBadge({ className, children = "Bientôt disponible" }: { className?: string; children?: React.ReactNode }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-dashed border-brand-300 bg-brand-50/60 px-2 py-0.5 text-[12px] font-bold text-brand-700",
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Section({
  title,
  description,
  actions,
  children,
  className,
}: {
  title?: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("rounded-2xl border bg-card p-6 shadow-xs", className)}>
      {(title || actions) && (
        <div className="mb-5 flex items-start justify-between gap-4">
          <div>
            {title && <h2 className="text-[18px] font-bold tracking-[-0.02em]">{title}</h2>}
            {description && <p className="mt-1 text-[14px] leading-relaxed text-muted-foreground">{description}</p>}
          </div>
          {actions}
        </div>
      )}
      {children}
    </section>
  );
}
