"use client";

import { useActionState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FormAlert, SubmitButton } from "@/components/forms/form-bits";
import type { ActionResult } from "@/lib/server/action-result";

type Action = (state: ActionResult | null, formData: FormData) => Promise<ActionResult>;

/** Formulaire d'administration : action serveur + message de retour. */
export function AdminForm({
  action,
  children,
  submit = "Enregistrer",
  className = "grid gap-4",
  variant,
  size,
}: {
  action: Action;
  children?: React.ReactNode;
  submit?: React.ReactNode;
  className?: string;
  variant?: "default" | "outline" | "destructive" | "ghost" | "secondary";
  size?: "default" | "sm";
}) {
  const [state, formAction] = useActionState(action, null);
  return (
    <form action={formAction} className={className}>
      {children}
      {state && (
        <FormAlert tone={state.ok ? "success" : "error"}>
          {state.ok ? state.message : state.error}
          {!state.ok && state.fieldErrors && (
            <ul className="mt-1 list-disc pl-4">
              {Object.entries(state.fieldErrors).map(([k, v]) => (
                <li key={k}>
                  {k} : {v}
                </li>
              ))}
            </ul>
          )}
        </FormAlert>
      )}
      <SubmitButton variant={variant} size={size} className="justify-self-start" pendingLabel="…">
        {submit}
      </SubmitButton>
    </form>
  );
}

const TABS = [
  ["/rewards/admin", "Statistiques"],
  ["/rewards/admin/validations", "Validations"],
  ["/rewards/admin/membres", "Membres"],
  ["/rewards/admin/missions", "Missions"],
  ["/rewards/admin/recompenses", "Récompenses"],
  ["/rewards/admin/echanges", "Échanges"],
  ["/rewards/admin/parrainages", "Parrainages"],
  ["/rewards/admin/evenements", "Événements"],
  ["/rewards/admin/reglages", "Réglages"],
] as const;

export function AdminTabs({ counts }: { counts: Record<string, number> }) {
  const path = usePathname();
  return (
    <nav className="rw-tabs" aria-label="Administration Rewards">
      {TABS.map(([href, label]) => {
        const active = href === "/rewards/admin" ? path === href : path.startsWith(href);
        return (
          <Link key={href} href={href} aria-current={active ? "page" : undefined}>
            {label}
            {counts[href] ? <span className="rw-tab-count">{counts[href]}</span> : null}
          </Link>
        );
      })}
    </nav>
  );
}
