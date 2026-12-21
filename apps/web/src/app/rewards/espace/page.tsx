import Link from "next/link";
import { ArrowDown, ArrowRight, CheckCircle2, Coins, Gift, History, Settings, Users } from "lucide-react";
import { createAdminClient } from "@/lib/supabase/admin";
import { getCurrentUser } from "@/lib/server/session";
import { missionPoints, referralUrl } from "@/lib/server/rewards/core";
import { requireRewardsContext, memberName } from "@/lib/server/rewards/member";
import { listItems, type ShopItem } from "@/lib/server/rewards/queries";
import { CopyLink, LinkAccountButton, ProfileForm, RedeemForm } from "@/components/rewards/forms";
import { SignOut } from "@/components/rewards/sign-out";
import { ActionRow, BenefitCard, More, NoBenefits } from "@/components/rewards/simple-ui";
import { benefitAccess, nextBenefit, splitActions, splitBenefits } from "@/components/rewards/overview-rules";
import { formatDay, nf, pts } from "@/components/rewards/labels";

const REFERRAL_STATUS: Record<string, [string, string]> = { pending: ["En vérification", "wait"], credited: ["Confirmé", "ok"], rejected: ["Non retenu", "bad"] };
const REDEMPTION_STATUS: Record<string, [string, string]> = { reserved: ["Réservé", "wait"], fulfilled: ["Remis", "ok"], cancelled: ["Annulé et remboursé", "bad"] };
const FULFIL_NOTE: Record<string, string> = {
  launch: "Utilisable au lancement officiel, une fois ton compte SwayCall associé.",
  access: "Ton adresse a été ajoutée aux invitations de la bêta.",
  manual: "L’équipe te contacte par e-mail pour la remise.",
  shipping: "Envoi en préparation à l’adresse indiquée.",
  digital: "",
};

export default async function RewardsOverview({ searchParams }: PageProps<"/rewards/espace">) {
  const { member, totals, settings, missions, statuses } = await requireRewardsContext();
  const admin = createAdminClient();
  const [params, items, user, referrals, confirmed, pendingReferrals, ledger, redemptions, pendingMissions, effectivePoints] = await Promise.all([
    searchParams,
    listItems(),
    getCurrentUser(),
    admin.from("rewards_referrals").select("id, status, created_at, flags, rewards_members!rewards_referrals_referee_id_fkey(display_name, referral_code)").eq("referrer_id", member.id).order("created_at", { ascending: false }).limit(100),
    admin.from("rewards_referrals").select("id", { count: "exact", head: true }).eq("referrer_id", member.id).eq("status", "credited"),
    admin.from("rewards_referrals").select("id", { count: "exact", head: true }).eq("referrer_id", member.id).eq("status", "pending"),
    admin.from("rewards_ledger").select("id, amount, label, created_at").eq("member_id", member.id).order("created_at", { ascending: false }).limit(200),
    admin.from("rewards_redemptions").select("id, item_id, status, cost, created_at, rewards_items(title, fulfillment, digital_content)").eq("member_id", member.id).order("created_at", { ascending: false }),
    admin.from("rewards_mission_completions").select("id, mission_id, created_at, rewards_missions(title)").eq("member_id", member.id).eq("status", "pending").order("created_at", { ascending: false }),
    Promise.all(missions.map(async (mission) => [mission.id, await missionPoints(mission)] as const)),
  ]);
  // Ne jamais afficher un solde d'échanges ou un suivi des filleuls trompeur en cas d'erreur.
  for (const result of [referrals, confirmed, pendingReferrals, ledger, redemptions, pendingMissions]) {
    if (result.error) throw result.error;
  }
  const points = Object.fromEntries(effectivePoints);
  const counts = new Map<string, number>();
  for (const redemption of redemptions.data ?? []) {
    if (redemption.status !== "cancelled") counts.set(redemption.item_id, (counts.get(redemption.item_id) ?? 0) + 1);
  }
  const actions = splitActions(missions, statuses);
  const benefits = splitBenefits(items, counts);
  const goal = nextBenefit(benefits.primary, totals.balance, counts) ?? nextBenefit(items, totals.balance, counts);
  const goalIsSecondary = Boolean(goal && !benefits.primary.some((item) => item.id === goal.id));
  const referral = missions.find((mission) => mission.auto_rule === "referral");
  const url = referralUrl(member.referral_code);
  const sharedText = encodeURIComponent("Découvre SwayCall, le copilote commercial pour tes rendez-vous en visio :");
  const owned = (redemptions.data ?? []).filter((r) => r.status !== "cancelled");
  const hiddenPending = (pendingMissions.data ?? []).filter((m) => statuses[m.mission_id]?.state !== "pending");
  const referralLimitReached = referral && statuses[referral.id]?.state === "done";
  const renderAction = (mission: (typeof missions)[number]) => <ActionRow key={mission.id} mission={mission} points={points[mission.id] ?? mission.points} status={statuses[mission.id] ?? { state: "todo", count: 0, note: null }} />;
  const renderBenefit = (item: ShopItem) => {
    const access = benefitAccess(item, totals.balance, counts);
    const label = access === "redeem" ? "Échanger mes points" : access === "short" ? `Il manque ${pts(item.cost - totals.balance)}` : access === "limit" ? "Déjà obtenu" : access === "upcoming" ? "Bientôt disponible" : "Indisponible";
    return <BenefitCard key={item.id} item={item}><RedeemForm key={`${item.id}:${counts.get(item.id) ?? 0}`} itemId={item.id} shipping={item.fulfillment === "shipping"} disabled={access !== "redeem"} label={label} cost={item.cost} /></BenefitCard>;
  };

  return (
    <>
      <div className="rw-overview-grid">
        <section className="rw-simple-card rw-wallet" aria-labelledby="rw-wallet-title">
          <div className="rw-wallet-title"><Coins size={19} aria-hidden="true" /><h2 id="rw-wallet-title">Tes points disponibles</h2></div>
          <div className="rw-wallet-value">{nf.format(totals.balance)} <span>points</span></div>
          {goal ? (
            <div className="rw-wallet-goal">
              <div className="rw-goal-heading"><span>{totals.balance >= goal.cost ? "Avantage disponible" : "Prochain avantage"}</span><strong>{goal.title}</strong></div>
              <div className="rw-goal-progress" role="progressbar" aria-label={`Points pour ${goal.title}`} aria-valuemin={0} aria-valuemax={goal.cost} aria-valuenow={Math.max(0, Math.min(totals.balance, goal.cost))}>
                <span style={{ width: `${Math.min(100, Math.max(0, totals.balance / goal.cost * 100))}%` }} />
              </div>
              <div className="rw-goal-bottom"><span>{totals.balance >= goal.cost ? "Tu as assez de points." : `Encore ${pts(goal.cost - totals.balance)}`}</span><a href="#avantages" className="rw-inline-link">Voir les avantages<ArrowRight size={14} /></a></div>
            </div>
          ) : <p className="rw-wallet-note">Tes points restent sur ton compte jusqu’à ton prochain échange.</p>}
        </section>
        <section className="rw-simple-card rw-invite" id="parrainage" aria-labelledby="rw-invite-title">
          <div className="rw-invite-heading"><span className="rw-simple-icon"><Users size={20} aria-hidden="true" /></span><div><h2 id="rw-invite-title">Invite ton réseau</h2><p>{referralLimitReached ? "Limite de parrainages récompensés atteinte" : referral ? `+${pts(points[referral.id] ?? referral.points)} par parrainage validé` : "Partage SwayCall avec ton réseau."}</p></div></div>
          {referral && settings.referee_bonus > 0 && <p className="rw-subtle">Tes invités reçoivent aussi {pts(settings.referee_bonus)} de bienvenue, sous réserve de vérification.</p>}
          <CopyLink url={url} />
          <div className="rw-share-inline"><a href={`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer">LinkedIn</a><a href={`https://wa.me/?text=${sharedText}%20${encodeURIComponent(url)}`} target="_blank" rel="noopener noreferrer">WhatsApp</a><a href={`mailto:?subject=${encodeURIComponent("Découvre SwayCall")}&body=${sharedText}%20${encodeURIComponent(url)}`}>E-mail</a></div>
          <div className="rw-referral-counts"><span><b>{nf.format(confirmed.count ?? 0)}</b> confirmé{confirmed.count === 1 ? "" : "s"}</span><span><b>{nf.format(pendingReferrals.count ?? 0)}</b> en vérification</span></div>
          <More title="Suivre mes parrainages">
            {referrals.data?.length ? <ul className="rw-mini-list">{referrals.data.map((r) => {
              const person = r.rewards_members as { display_name: string | null; referral_code: string } | null;
              const [label, tone] = r.status === "pending" && r.flags.length ? ["Vérification manuelle", "wait"] : REFERRAL_STATUS[r.status] ?? [r.status, ""];
              return <li key={r.id}><div><strong>{person ? memberName(person) : "Membre"}</strong><small>{formatDay(r.created_at)}</small></div><span className="rw-badge" data-tone={tone}>{label}</span></li>;
            })}</ul> : <p className="rw-subtle">Tu n’as pas encore de filleul confirmé par e-mail.</p>}
            <p className="rw-subtle">Les parrainages sont vérifiés après {settings.referral_hold_hours} h et crédités dans la limite de {settings.referral_weekly_cap} par semaine. Les doublons et auto-parrainages ne comptent pas.</p>
          </More>
        </section>
      </div>

      <section id="missions" className="rw-simple-section" aria-labelledby="rw-actions-title">
        <div className="rw-simple-section-head"><h2 id="rw-actions-title">Gagner des points</h2><p>Contribue à améliorer SwayCall.</p></div>
        {actions.primary.length ? <div className="rw-action-list">{actions.primary.map(renderAction)}</div> : actions.secondary.length === 0 ? <div className="rw-empty-simple"><CheckCircle2 size={21} /><div><strong>Rien de plus à faire pour le moment.</strong><p>Tu peux toujours inviter ton réseau.</p></div></div> : null}
        {actions.secondary.length > 0 && <More title={`Autres actions (${actions.secondary.length})`} open={actions.primary.length === 0}><div className="rw-action-list">{actions.secondary.map(renderAction)}</div></More>}
        {hiddenPending.length > 0 && <p className="rw-subtle">{hiddenPending.length} autre{hiddenPending.length > 1 ? "s" : ""} contribution{hiddenPending.length > 1 ? "s" : ""} en vérification dans ton historique.</p>}
      </section>

      <section id="avantages" className="rw-simple-section" aria-labelledby="rw-benefits-title">
        <div className="rw-simple-section-head"><h2 id="rw-benefits-title">Mes avantages</h2><p>Échange tes points contre des avantages utiles.</p></div>
        {benefits.primary.length ? <div className="rw-benefit-grid">{benefits.primary.map(renderBenefit)}</div> : items.length === 0 ? <NoBenefits /> : null}
        {benefits.secondary.length > 0 && <More title={`Autres avantages (${benefits.secondary.length})`} open={benefits.primary.length === 0 || goalIsSecondary}><div className="rw-benefit-grid">{benefits.secondary.map(renderBenefit)}</div></More>}
        {owned.length > 0 && <Link href="/rewards/espace?historique=1#historique" className="rw-inline-link rw-owned-link">Voir mes {owned.length} avantage{owned.length > 1 ? "s" : ""} obtenu{owned.length > 1 ? "s" : ""}<ArrowDown size={15} /></Link>}
      </section>

      <section className="rw-simple-section rw-secondary-section" aria-label="Historique et compte">
        <More title="Historique de mes points et avantages" id="historique" open={params.historique === "1"}>
          {(redemptions.data?.length ?? 0) > 0 && <><h3><Gift size={16} />Avantages obtenus</h3><ul className="rw-mini-list">{redemptions.data!.map((r) => {
            const item = r.rewards_items as {title: string; fulfillment: string; digital_content: string | null} | null;
            const [label, tone] = REDEMPTION_STATUS[r.status] ?? [r.status, ""];
            const content = r.status !== "cancelled" && item?.fulfillment === "digital" ? item.digital_content : null;
            return <li key={r.id}><div><strong>{item?.title ?? "Avantage"}</strong><small>{formatDay(r.created_at)} · {pts(r.cost)}</small>{r.status !== "cancelled" && item && FULFIL_NOTE[item.fulfillment] && <small>{FULFIL_NOTE[item.fulfillment]}</small>}{content && (/^https:\/\//.test(content) ? <a href={content} target="_blank" rel="noopener noreferrer" className="rw-inline-link">Ouvrir mon avantage<ArrowRight size={14} /></a> : <code className="rw-reward-code">{content}</code>)}</div><span className="rw-badge" data-tone={tone}>{label}</span></li>;
          })}</ul></>}
          {(pendingMissions.data?.length ?? 0) > 0 && <><h3>Contributions en vérification</h3><ul className="rw-mini-list">{pendingMissions.data!.map((m) => <li key={m.id}><div><strong>{(m.rewards_missions as {title: string} | null)?.title ?? "Contribution"}</strong><small>{formatDay(m.created_at)}</small></div><span className="rw-badge" data-tone="wait">En vérification</span></li>)}</ul></>}
          <h3><History size={16} />Mouvements de points</h3>
          {ledger.data?.length ? <ul className="rw-mini-list">{ledger.data.map((l) => <li key={l.id}><div><strong>{l.label}</strong><small>{formatDay(l.created_at)}</small></div><span className="rw-amount" data-sign={l.amount > 0 ? "+" : "-"}>{l.amount > 0 ? "+" : "−"}{pts(Math.abs(l.amount))}</span></li>)}</ul> : <p className="rw-subtle">Aucun mouvement pour l’instant.</p>}
        </More>
        <More title="Mon compte" id="compte">
          <h3><Settings size={16} />Compte Rewards</h3><p className="rw-subtle rw-email">Connecté avec <strong>{member.email}</strong>.</p>
          {member.user_id ? <p className="rw-subtle">Ton compte Rewards est associé à ton compte SwayCall.</p> : user ? <><p className="rw-subtle">Associe ton compte SwayCall ({user.email}) pour retrouver tes avantages au lancement.</p><LinkAccountButton /></> : <p className="rw-subtle">Au lancement, connecte-toi à SwayCall avec la même adresse puis reviens ici pour associer tes comptes. Tes points restent acquis en attendant.</p>}
          <ProfileForm displayName={member.display_name} hidden={member.hide_from_leaderboard} />
          <SignOut />
        </More>
        <Link href="/rewards/reglement" className="rw-rules-link !mt-0">Règlement du programme</Link>
      </section>
    </>
  );
}
