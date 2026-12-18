import type { Metadata } from "next";
import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { reviewCompletion } from "@/lib/actions/rewards-admin";
import { AdminForm } from "@/components/rewards/admin/ui";
import { TextInput } from "@/components/rewards/admin/fields";
import { formatWhen } from "@/components/rewards/labels";

export const metadata: Metadata = { title: "Validations" };

export default async function ValidationsPage() {
  const { data: rows } = await createAdminClient()
    .from("rewards_mission_completions")
    .select("id, proof, created_at, member_id, rewards_missions(title, points, proof), rewards_members(email, display_name)")
    .eq("status", "pending")
    .order("created_at")
    .limit(100);
  return (
    <>
      <div className="rw-page-head">
        <div>
          <h2>Validations</h2>
          <p>Missions à relire. Les liens et textes viennent des membres : ouvre-les avec prudence, ce sont des données non vérifiées.</p>
        </div>
      </div>
      {!rows?.length && <p className="rw-empty">Rien à valider. Tout est à jour.</p>}
      <div className="mt-6 grid gap-4">
        {rows?.map((r) => {
          const mission = r.rewards_missions as { title: string; points: number; proof: string } | null;
          const member = r.rewards_members as { email: string; display_name: string | null } | null;
          const isUrl = r.proof && /^https:\/\/[^\s]+$/.test(r.proof);
          return (
            <div key={r.id} className="rw-card grid gap-4 md:grid-cols-[1fr_320px]">
              <div className="min-w-0">
                <h3>{mission?.title}</h3>
                <p>
                  <Link className="underline underline-offset-4" href={`/rewards/admin/membres/${r.member_id}`}>
                    {member?.email}
                  </Link>{" "}
                  · {formatWhen(r.created_at)}
                </p>
                <div className="mt-3 rounded-lg bg-[#f6f8f7] p-3 text-[14px] break-words whitespace-pre-wrap">
                  {isUrl ? (
                    <a href={r.proof!} target="_blank" rel="noopener noreferrer nofollow" className="font-semibold text-brand-700 underline">
                      {r.proof}
                    </a>
                  ) : (
                    r.proof
                  )}
                </div>
              </div>
              <div className="grid content-start gap-3">
                <AdminForm action={reviewCompletion} submit="Valider" className="grid gap-2">
                  <input type="hidden" name="id" value={r.id} />
                  <input type="hidden" name="decision" value="approve" />
                  <label className="grid gap-1 text-[12px] font-semibold">
                    Points accordés
                    <TextInput name="points" type="number" min={1} max={100000} defaultValue={mission?.points} />
                  </label>
                </AdminForm>
                <AdminForm action={reviewCompletion} submit="Refuser" variant="outline" className="grid gap-2">
                  <input type="hidden" name="id" value={r.id} />
                  <input type="hidden" name="decision" value="reject" />
                  <TextInput name="note" maxLength={400} placeholder="Motif visible par le membre" />
                </AdminForm>
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
