import type { Metadata } from "next";
import Link from "next/link";
import { Plus } from "lucide-react";
import { createAdminClient } from "@/lib/supabase/admin";
import { STATUS_LABEL } from "@/components/rewards/admin/fields";
import { MissionGlyph } from "@/components/rewards/icons";
import { CADENCE, VALIDATION, nf } from "@/components/rewards/labels";

export const metadata: Metadata = { title: "Missions" };

export default async function AdminMissionsPage() {
  const db = createAdminClient();
  const [{ data: missions }, { data: done }] = await Promise.all([
    db.from("rewards_missions").select("*").order("status").order("sort"),
    db.from("rewards_mission_completions").select("mission_id").eq("status", "approved"),
  ]);
  const counts = new Map<string, number>();
  for (const d of done ?? []) counts.set(d.mission_id, (counts.get(d.mission_id) ?? 0) + 1);
  return (
    <>
      <div className="rw-page-head">
        <div>
          <h2>Missions</h2>
          <p>Seules les missions publiées et dans leurs dates apparaissent aux membres.</p>
        </div>
        <Link href="/rewards/admin/missions/nouvelle" className="mk-button !mt-0">
          <Plus className="size-4" />
          Nouvelle mission
        </Link>
      </div>
      <div className="rw-card mt-6 !p-2">
        <table className="rw-table !mt-0">
          <thead>
            <tr>
              <th>Mission</th>
              <th>Points</th>
              <th className="rw-hide-sm">Rythme</th>
              <th className="rw-hide-sm">Validation</th>
              <th className="rw-hide-sm">Validées</th>
              <th>Statut</th>
            </tr>
          </thead>
          <tbody>
            {missions?.map((m) => (
              <tr key={m.id}>
                <td>
                  <Link href={`/rewards/admin/missions/${m.id}`} className="inline-flex items-center gap-2 font-semibold hover:underline">
                    <MissionGlyph name={m.icon} className="size-4 text-brand-700" />
                    {m.title}
                  </Link>
                </td>
                <td className="rw-amount">{nf.format(m.points)}</td>
                <td className="rw-hide-sm">{CADENCE[m.cadence]}</td>
                <td className="rw-hide-sm">{VALIDATION[m.validation]?.split(" sous")[0]}</td>
                <td className="rw-hide-sm">{nf.format(counts.get(m.id) ?? 0)}</td>
                <td>
                  <span className="rw-badge" data-tone={STATUS_LABEL[m.status]?.[1]}>
                    {STATUS_LABEL[m.status]?.[0]}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
