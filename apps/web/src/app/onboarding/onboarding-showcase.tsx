import { Check } from "lucide-react";
import { ACTIVITY_TYPES, MAIN_GOALS } from "@swaycall/shared";
import { CopilotOrb } from "@/components/brand/copilot-orb";
import { cn } from "@/lib/utils";

export type ShowcaseValues = {
  first_name: string;
  company_name: string;
  activity_type: string | null;
  activity_other: string;
  offer_summary: string;
  main_goal: string | null;
  main_goal_other: string;
};

type Row = {
  key: "company" | "activity" | "offer" | "goal";
  label: string;
  value: string;
};

/**
 * Panneau sombre (écran large) : la fiche du copilote se remplit au fil des réponses.
 * N'affiche que ce que l'utilisateur a saisi, rien d'inventé.
 */
export function OnboardingShowcase({
  values,
  current,
}: {
  values: ShowcaseValues;
  current: string;
}) {
  const activity =
    values.activity_type === "other"
      ? values.activity_other.trim()
      : (ACTIVITY_TYPES.find((a) => a.value === values.activity_type)?.label ??
        "");
  const goal =
    values.main_goal === "other"
      ? values.main_goal_other.trim()
      : (MAIN_GOALS.find((g) => g.value === values.main_goal)?.label ?? "");

  const rows: Row[] = [
    { key: "company", label: "Activité", value: values.company_name.trim() },
    { key: "activity", label: "Domaine", value: activity },
    {
      key: "offer",
      label: "Ce que tu vends",
      value: values.offer_summary.trim(),
    },
    { key: "goal", label: "Objectif", value: goal },
  ];
  const filled =
    rows.filter((r) => r.value).length + (values.first_name.trim() ? 1 : 0);
  const name = values.first_name.trim();
  const ready = current === "extension";

  return (
    <aside
      className="relative hidden overflow-hidden rounded-[22px] bg-[#0d1512] text-white lg:flex lg:flex-col"
      aria-label="Aperçu de ta fiche copilote"
    >
      {/* Même lueur verte et même trame que les pages de connexion */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(90%_60%_at_80%_0%,rgb(31_174_122/0.34),transparent_65%),radial-gradient(70%_50%_at_0%_100%,rgb(95_227_201/0.10),transparent_70%)]" />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,rgb(255_255_255/0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.035)_1px,transparent_1px)] bg-[size:44px_44px] [mask-image:radial-gradient(ellipse_at_60%_30%,black_10%,transparent_70%)]" />

      <div className="relative flex flex-1 flex-col items-center justify-center px-10 py-12">
        <div className="w-full max-w-[380px]">
          <p className="text-center text-[11px] font-bold tracking-[0.14em] text-brand-300/80 uppercase">
            Ce que ton copilote saura de toi
          </p>

          <div className="mt-6 overflow-hidden rounded-[20px] bg-white/[0.05] shadow-[inset_0_1px_0_rgb(255_255_255/0.08),0_30px_60px_rgb(0_0_0/0.4)] ring-1 ring-white/10 backdrop-blur">
            <div className="flex items-center gap-3.5 border-b border-white/[0.08] px-5 py-4">
              <CopilotOrb size={40} state={ready ? "live" : "ready"} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-bold tracking-[-0.01em]">
                  {name ? `Copilote de ${name}` : "Ton copilote"}
                </p>
                <p className="text-[12px] text-white/50">
                  {ready
                    ? "Prêt pour ton prochain rendez-vous"
                    : "Se configure avec tes réponses"}
                </p>
              </div>
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-[11px] font-bold tabular-nums",
                  ready
                    ? "bg-brand-400/15 text-brand-300"
                    : "bg-white/[0.07] text-white/60",
                )}
              >
                {filled}/5
              </span>
            </div>

            <ul className="divide-y divide-white/[0.06]">
              {rows.map((r) => {
                const active = r.key === current;
                return (
                  <li
                    key={r.key}
                    className={cn(
                      "relative flex gap-3 px-5 py-3.5 transition-colors duration-300",
                      active && "bg-brand-400/[0.07]",
                    )}
                  >
                    {active && (
                      <span className="absolute inset-y-2 left-0 w-0.5 rounded-full bg-brand-400" />
                    )}
                    <span
                      className={cn(
                        "mt-0.5 grid size-[18px] shrink-0 place-items-center rounded-full transition-colors duration-300",
                        r.value
                          ? "bg-brand-400 text-[#0d1512]"
                          : "ring-1 ring-white/20",
                      )}
                    >
                      {r.value && <Check className="size-3" strokeWidth={3} />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[11.5px] font-semibold text-white/45">
                        {r.label}
                      </p>
                      {r.value ? (
                        <p className="mt-0.5 line-clamp-2 text-[13.5px] leading-snug font-semibold text-white/90">
                          {r.value}
                        </p>
                      ) : (
                        <span
                          className={cn(
                            "mt-1.5 block h-2 rounded-full bg-white/[0.08]",
                            r.key === "offer" ? "w-4/5" : "w-2/5",
                          )}
                        />
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </div>

          <p className="mt-6 text-center text-[13px] leading-relaxed text-balance text-white/50">
            Plus il en sait, plus ses suggestions collent à ta façon de vendre.
            Tu pourras tout modifier dans « Mon copilote ».
          </p>
        </div>
      </div>
    </aside>
  );
}
