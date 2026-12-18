import type { Metadata } from "next";
import Link from "next/link";
import { createAdminClient } from "@/lib/supabase/admin";
import { formatDay } from "@/components/rewards/labels";

export const metadata: Metadata = { title: "Membres" };

export default async function MembersPage(props: PageProps<"/rewards/admin/membres">) {
  const { q } = await props.searchParams;
  const search = typeof q === "string" ? q.trim().slice(0, 100) : "";
  let query = createAdminClient()
    .from("rewards_members")
    .select("id, email, display_name, referral_code, status, verified_at, created_at, user_id")
    .order("created_at", { ascending: false })
    .limit(100);
  // Caractères spéciaux du filtre PostgREST retirés de la recherche.
  const safe = search.replace(/[%,()*\\]/g, "");
  if (safe) query = query.or(`email.ilike.%${safe}%,display_name.ilike.%${safe}%,referral_code.ilike.%${safe}%`);
  const { data: members } = await query;
  return (
    <>
      <div className="rw-page-head">
        <div>
          <h2>Membres</h2>
          <p>Les 100 plus récents, ou ceux qui correspondent à ta recherche.</p>
        </div>
        <form className="flex gap-2">
          <input name="q" defaultValue={search} placeholder="E-mail, pseudonyme ou code" className="h-10 w-64 rounded-md border border-input px-3 text-[14px]" />
          <button className="h-10 rounded-md bg-primary px-4 text-[14px] font-semibold text-primary-foreground">Rechercher</button>
        </form>
      </div>
      <div className="rw-card mt-6 !p-2">
        <table className="rw-table !mt-0">
          <thead>
            <tr>
              <th>Adresse</th>
              <th className="rw-hide-sm">Pseudonyme</th>
              <th className="rw-hide-sm">Inscription</th>
              <th>Statut</th>
            </tr>
          </thead>
          <tbody>
            {members?.map((m) => (
              <tr key={m.id}>
                <td>
                  <Link href={`/rewards/admin/membres/${m.id}`} className="font-semibold underline-offset-4 hover:underline">
                    {m.email}
                  </Link>
                </td>
                <td className="rw-hide-sm">{m.display_name ?? "—"}</td>
                <td className="rw-hide-sm">{formatDay(m.created_at)}</td>
                <td className="flex flex-wrap gap-1">
                  <span className="rw-badge" data-tone={m.status === "active" ? (m.verified_at ? "ok" : "wait") : "bad"}>
                    {m.status === "suspended" ? "Suspendu" : m.verified_at ? "Confirmé" : "Non confirmé"}
                  </span>
                  {m.user_id && <span className="rw-badge">Compte SwayCall</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {!members?.length && <p className="p-4 text-muted-foreground">Aucun membre.</p>}
      </div>
    </>
  );
}
