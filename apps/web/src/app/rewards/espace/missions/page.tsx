import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, ExternalLink } from "lucide-react";
import { requireRewardsContext } from "@/lib/server/rewards/member";
import { missionPoints, type RewardsMission } from "@/lib/server/rewards/core";
import { MissionCard } from "@/components/rewards/mission-card";
import { MissionForm } from "@/components/rewards/forms";

export const metadata: Metadata = { title: "Missions" };

function Action({ mission, state }: { mission: RewardsMission; state: string }) {
  if (mission.auto_rule === "referral") {
    return (
      <Link href="/rewards/espace/parrainage" className="mk-text !mt-0 self-start">
        Partager mon lien
        <ArrowRight className="size-4" />
      </Link>
    );
  }
  if (mission.validation === "auto" || state === "done" || state === "pending") return null;
  return (
    <details className="rw-mission-details" open={state === "rejected"}>
      <summary className="mk-text !mt-0 !justify-start cursor-pointer">
        {mission.validation === "form" ? "Répondre" : "Valider la mission"}
        <ArrowRight className="size-4" />
      </summary>
      {mission.action_url && (
        <a href={mission.action_url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-2 text-[14px] font-semibold text-brand-700 underline-offset-4 hover:underline">
          {mission.action_label || "Ouvrir"}
          <ExternalLink className="size-3.5" />
        </a>
      )}
      <MissionForm
        missionId={mission.id}
        validation={mission.validation}
        proof={mission.proof}
        questions={(mission.questions as { label: string; options: string[] }[]) ?? []}
      />
    </details>
  );
}

export default async function MissionsPage() {
  const { missions, statuses } = await requireRewardsContext();
  const points = Object.fromEntries(await Promise.all(missions.map(async (m) => [m.id, await missionPoints(m)] as const)));
  const groups = [
    { title: "Missions permanentes", list: missions.filter((m) => m.cadence !== "weekly" && !m.event_id) },
    { title: "Chaque semaine", note: "Elles reviennent tous les lundis.", list: missions.filter((m) => m.cadence === "weekly" && !m.event_id) },
    { title: "Événements", note: "Disponibles pour une durée limitée.", list: missions.filter((m) => m.event_id) },
  ].filter((g) => g.list.length);
  return (
    <>
      <div className="rw-page-head">
        <div>
          <h2>Missions</h2>
          <p>Chaque mission rapporte des points. Celles qui demandent une preuve sont vérifiées par l&apos;équipe sous 48 h.</p>
        </div>
      </div>
      {groups.length === 0 && <p className="rw-empty">Aucune mission disponible pour le moment. Reviens bientôt !</p>}
      {groups.map((g) => (
        <section key={g.title}>
          <h3 className="rw-section-title">
            {g.title} {g.note && <small>{g.note}</small>}
          </h3>
          <div className="rw-cards">
            {g.list.map((m) => (
              <div key={m.id} id={m.slug} className="grid scroll-mt-28">
                <MissionCard mission={m} status={statuses[m.id]} points={points[m.id]}>
                  <Action mission={m} state={statuses[m.id]?.state ?? "todo"} />
                </MissionCard>
              </div>
            ))}
          </div>
        </section>
      ))}
    </>
  );
}
