import Link from "next/link";
import { ArrowRight, Link2 } from "lucide-react";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentUser } from "@/lib/server/session";
import { requireRewardsContext } from "@/lib/server/rewards/member";
import { listItems } from "@/lib/server/rewards/queries";
import { MissionCard } from "@/components/rewards/mission-card";
import { ItemCard } from "@/components/rewards/item-card";
import { LinkAccountButton, ProfileForm } from "@/components/rewards/forms";
import { SignOut } from "@/components/rewards/sign-out";
import { nf, ordinal, pts } from "@/components/rewards/labels";

/** Début de la fenêtre « nouveau » : 7 jours. */
function freshSince() {
  return new Date().getTime() - 7 * 24 * 3600 * 1000;
}

export default async function RewardsOverview() {
  const { member, totals, missions, statuses } = await requireRewardsContext();
  const admin = createAdminClient();
  const [items, { data: rank }, { count: referrals }, user] = await Promise.all([
    listItems(),
    admin.rpc("rewards_member_rank", { p_member: member.id, p_month: true }),
    admin.from("rewards_referrals").select("id", { count: "exact", head: true }).eq("referrer_id", member.id).eq("status", "credited"),
    getCurrentUser(),
  ]);

  const todo = missions.filter((m) => m.validation !== "auto" && ["todo", "rejected"].includes(statuses[m.id]?.state ?? "todo")).slice(0, 3);
  const available = items.filter((i) => i.state === "available");
  // Prochaine récompense : la moins chère encore hors de portée, sinon la plus chère accessible.
  const goal = available.filter((i) => i.cost > totals.balance).sort((a, b) => a.cost - b.cost)[0] ?? available.sort((a, b) => b.cost - a.cost)[0];
  const weekAgo = freshSince();
  const fresh = items.filter((i) => i.state === "upcoming" || new Date(i.created_at).getTime() > weekAgo || (i.starts_at && new Date(i.starts_at).getTime() > weekAgo)).slice(0, 3);

  return (
    <>
      <div className="rw-cards">
        <div className="rw-card rw-stat">
          <small>Gagnés ce mois-ci</small>
          <b>{nf.format(totals.earnedMonth)}</b>
          <span>points</span>
        </div>
        <div className="rw-card rw-stat">
          <small>Classement du mois</small>
          <b>{rank ? ordinal(rank) : "—"}</b>
          <span>{rank ? "parmi les membres actifs" : "Gagne des points pour entrer au classement"}</span>
        </div>
        <div className="rw-card rw-stat">
          <small>Filleuls confirmés</small>
          <b>{nf.format(referrals ?? 0)}</b>
          <Link href="/rewards/espace/parrainage" className="font-semibold text-brand-700 underline-offset-4 hover:underline">
            Inviter quelqu&apos;un
          </Link>
        </div>
      </div>

      {goal && (
        <div className="rw-card mt-6 flex flex-wrap items-center gap-5">
          <div className="min-w-[240px] flex-1">
            <small className="text-[13px] font-semibold text-muted-foreground">Prochaine récompense</small>
            <h3 className="mt-1 text-[18px] font-extrabold tracking-tight">{goal.title}</h3>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#eef3f0]">
              <span className="block h-full rounded-full bg-brand-500" style={{ width: `${Math.min(100, (totals.balance / goal.cost) * 100)}%` }} />
            </div>
            <p className="mt-2 text-[13.5px] text-muted-foreground">
              {totals.balance >= goal.cost ? "Tu as assez de points pour l'échanger." : `Encore ${pts(goal.cost - totals.balance)} sur ${pts(goal.cost)}.`}
            </p>
          </div>
          <Link href="/rewards/espace/boutique" className="mk-button !mt-0">
            Voir la boutique
            <ArrowRight className="size-4" />
          </Link>
        </div>
      )}

      <h2 className="rw-section-title">
        Missions conseillées <small>{todo.length ? "" : "Tout est fait pour le moment, bravo !"}</small>
      </h2>
      {todo.length > 0 && (
        <div className="rw-cards">
          {todo.map((m) => (
            <MissionCard key={m.id} mission={m} status={statuses[m.id]}>
              <Link href={`/rewards/espace/missions#${m.slug}`} className="mk-text !mt-0 self-start">
                Faire la mission
                <ArrowRight className="size-4" />
              </Link>
            </MissionCard>
          ))}
        </div>
      )}

      {fresh.length > 0 && (
        <>
          <h2 className="rw-section-title">Nouveau dans la boutique</h2>
          <div className="rw-item-grid !mt-4">
            {fresh.map((item) => (
              <ItemCard key={item.id} item={item} />
            ))}
          </div>
        </>
      )}

      <div className="rw-cards !grid-cols-1 md:!grid-cols-2 mt-10">
        <div className="rw-card">
          <h3>Ton profil</h3>
          <p className="mb-4">Connecté avec {member.email}.</p>
          <ProfileForm displayName={member.display_name} hidden={member.hide_from_leaderboard} />
        </div>
        <div className="rw-card">
          <h3 className="flex items-center gap-2">
            <Link2 className="size-4 text-brand-700" />
            Compte SwayCall
          </h3>
          {member.user_id ? (
            <p>Ton compte Rewards est associé à ton compte SwayCall. Tes avantages te suivront au lancement.</p>
          ) : user ? (
            <>
              <p className="mb-4">Tu es connecté à SwayCall avec {user.email}. Associe les deux comptes pour retrouver tes avantages au lancement.</p>
              <LinkAccountButton />
            </>
          ) : (
            <p>
              À l&apos;ouverture de SwayCall, connecte-toi à ton compte avec la même adresse puis reviens ici pour associer les deux. Tes points et
              avantages restent sur ton compte Rewards en attendant.
            </p>
          )}
        </div>
      </div>
      <SignOut />
    </>
  );
}
