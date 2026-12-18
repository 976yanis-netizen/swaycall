import type { Metadata } from "next";
import { createAdminClient } from "@/lib/supabase/admin";
import { referralUrl } from "@/lib/server/rewards/core";
import { requireRewardsContext, memberName } from "@/lib/server/rewards/member";
import { CopyLink } from "@/components/rewards/forms";
import { formatDay, pts } from "@/components/rewards/labels";

export const metadata: Metadata = { title: "Parrainage" };

const STATUS: Record<string, [string, string]> = {
  pending: ["En vérification", "wait"],
  credited: ["Confirmé", "ok"],
  rejected: ["Non retenu", "bad"],
};

export default async function ReferralPage() {
  const { member, missions, settings } = await requireRewardsContext();
  const url = referralUrl(member.referral_code);
  const mission = missions.find((m) => m.auto_rule === "referral");
  const { data: referrals } = await createAdminClient()
    .from("rewards_referrals")
    .select("id, status, created_at, credited_at, flags, rewards_members!rewards_referrals_referee_id_fkey(display_name, referral_code)")
    .eq("referrer_id", member.id)
    .order("created_at", { ascending: false })
    .limit(100);
  const message = encodeURIComponent("Je teste SwayCall, le copilote commercial pour tes rendez-vous en visio. Rejoins le programme Rewards avec mon lien :");
  const share = [
    { label: "LinkedIn", href: `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}` },
    { label: "X", href: `https://x.com/intent/post?text=${message}&url=${encodeURIComponent(url)}` },
    { label: "WhatsApp", href: `https://wa.me/?text=${message}%20${encodeURIComponent(url)}` },
    { label: "E-mail", href: `mailto:?subject=${encodeURIComponent("Rejoins SwayCall Rewards")}&body=${message}%20${encodeURIComponent(url)}` },
  ];
  return (
    <>
      <div className="rw-page-head">
        <div>
          <h2>Parrainage</h2>
          <p>
            {mission ? `Tu gagnes ${pts(mission.points)} pour chaque personne qui confirme son adresse` : "Tu gagnes des points pour chaque personne qui confirme son adresse"}
            {settings.referee_bonus > 0 ? `, et elle reçoit ${pts(settings.referee_bonus)} de bienvenue.` : "."} Les parrainages sont crédités après{" "}
            {settings.referral_hold_hours} h de vérification.
          </p>
        </div>
      </div>
      <div className="rw-card mt-6">
        <h3 className="mb-3">Ton lien unique</h3>
        <CopyLink url={url} />
        <div className="rw-share">
          {share.map((s) => (
            <a key={s.label} href={s.href} target="_blank" rel="noopener noreferrer">
              Partager sur {s.label}
            </a>
          ))}
        </div>
      </div>
      <h3 className="rw-section-title">
        Tes filleuls <small>{referrals?.length ? `${referrals.length} au total` : ""}</small>
      </h3>
      {referrals?.length ? (
        <div className="rw-card !p-2">
          <table className="rw-table !mt-0">
            <thead>
              <tr>
                <th>Filleul</th>
                <th className="rw-hide-sm">Inscription</th>
                <th>Statut</th>
              </tr>
            </thead>
            <tbody>
              {referrals.map((r) => {
                const referee = r.rewards_members as { display_name: string | null; referral_code: string } | null;
                const [label, tone] = r.status === "pending" && r.flags.length ? ["Vérification manuelle", "wait"] : STATUS[r.status]!;
                return (
                  <tr key={r.id}>
                    <td>{referee ? memberName(referee) : "Membre"}</td>
                    <td className="rw-hide-sm">{formatDay(r.created_at)}</td>
                    <td>
                      <span className="rw-badge" data-tone={tone}>
                        {label}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="rw-empty">Personne pour l&apos;instant. Partage ton lien à un ami qui vend ses prestations en rendez-vous.</p>
      )}
      <p className="mt-6 text-[13px] text-muted-foreground">
        Les auto-parrainages, adresses jetables et comptes en double ne rapportent aucun point. Au-delà de {settings.referral_weekly_cap} parrainages
        par semaine, les suivants sont crédités la semaine d&apos;après.
      </p>
    </>
  );
}
