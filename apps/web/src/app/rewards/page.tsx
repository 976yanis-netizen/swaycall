import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { ArrowRight, Gift, ListChecks, UserPlus } from "lucide-react";
import { REWARDS_REFERRAL_COOKIE, referralCodeSchema } from "@swaycall/shared/rewards";
import { getRewardsMember, getRewardsSettings, missionPoints } from "@/lib/server/rewards/core";
import { listItems, listMissions, type ShopItem } from "@/lib/server/rewards/queries";
import { logError } from "@/lib/server/log";
import { RewardsShell } from "@/components/rewards/shell";
import { JoinForm } from "@/components/rewards/forms";
import { BenefitCard, NoBenefits } from "@/components/rewards/simple-ui";
import { MissionGlyph } from "@/components/rewards/icons";
import { splitActions, splitBenefits } from "@/components/rewards/overview-rules";
import { FAQ } from "@/components/marketing/blocks";
import { pts } from "@/components/rewards/labels";

export const metadata: Metadata = {
  title: "Rewards",
  description: "Invite ton réseau et aide-nous à améliorer SwayCall. Gagne des points à échanger contre des avantages SwayCall, gratuitement.",
  alternates: { canonical: "/rewards" },
  robots: { index: true, follow: true },
  openGraph: { url: "/rewards", title: "SwayCall Rewards", siteName: "SwayCall", locale: "fr_FR", type: "website" },
};

export default async function RewardsPage(props: PageProps<"/rewards">) {
  const params = await props.searchParams;
  const fromLink = referralCodeSchema.safeParse(typeof params.ref === "string" ? params.ref : "");
  const fromCookie = referralCodeSchema.safeParse((await cookies()).get(REWARDS_REFERRAL_COOKIE)?.value ?? "");
  const referral = fromLink.success ? fromLink.data : fromCookie.success ? fromCookie.data : null;

  const member = await getRewardsMember();
  let missions: Awaited<ReturnType<typeof listMissions>> = [];
  let items: ShopItem[] = [];
  let settings: Awaited<ReturnType<typeof getRewardsSettings>> | null = null;
  let points: Record<string, number> = {};
  let catalogLoaded = true;
  try {
    [missions, items, settings] = await Promise.all([listMissions(), listItems(), getRewardsSettings()]);
    points = Object.fromEntries(await Promise.all(missions.map(async (mission) => [mission.id, await missionPoints(mission)] as const)));
  } catch (e) {
    catalogLoaded = false;
    logError("rewards-page", e);
  }
  const signupMission = missions.find((m) => m.auto_rule === "signup");
  const referralMission = missions.find((m) => m.auto_rule === "referral");
  const { primary: actions } = splitActions(missions);
  const { primary: benefits } = splitBenefits(items);
  const shownBenefits = benefits.length ? benefits : items.filter((item) => item.state === "available" || item.state === "upcoming").slice(0, 4);

  return (
    <RewardsShell
      measure
      crumbs={[{ href: "/", label: "Accueil" }, { href: "/rewards", label: "Rewards" }]}
      hero={
        <div className="rw-hero-body">
          <h1>Invite ton réseau.<br />Gagne des avantages.</h1>
          <p>Avec SwayCall Rewards, tes invitations et tes contributions te rapportent des points à échanger contre des avantages. Gratuit, sans abonnement.</p>
          {member ? (
            <Link href="/rewards/espace" className="rw-hero-cta">Ouvrir mon espace Rewards<ArrowRight className="size-4" /></Link>
          ) : (
            <>
              {referral && (settings?.referee_bonus ?? 0) > 0 && <p className="rw-invited">Tu as été invité par un membre : un bonus de bienvenue de {pts(settings!.referee_bonus)} t’attend sous réserve de vérification.</p>}
              <JoinForm referral={referral} id="rejoindre" />
              <p className="rw-hero-note">{signupMission ? `+${pts(points[signupMission.id] ?? signupMission.points)} en confirmant ton e-mail. ` : ""}<Link href="/rewards/connexion" className="underline underline-offset-4">Déjà membre ? Connecte-toi.</Link></p>
            </>
          )}
        </div>
      }
    >
      <div className="rw-simple rw-public-simple">
        <section className="rw-simple-card rw-public-steps" aria-label="Comment ça marche">
          {[
            { icon: UserPlus, title: "Invite une personne", text: referralMission ? `Partage ton lien et gagne ${pts(points[referralMission.id] ?? referralMission.points)} par parrainage validé.` : "Rejoins Rewards et partage ton lien avec ton réseau." },
            { icon: ListChecks, title: "Contribue à SwayCall", text: "Réponds aux questions et partage tes retours pour nous aider à améliorer le produit." },
            { icon: Gift, title: "Utilise tes points", text: "Échange tes points contre les avantages disponibles dans ton espace." },
          ].map((step) => <div key={step.title}><span className="rw-simple-icon"><step.icon size={21} aria-hidden="true" /></span><h2>{step.title}</h2><p>{step.text}</p></div>)}
        </section>

        <section className="rw-simple-section" aria-labelledby="rw-public-benefits">
          <div className="rw-simple-section-head"><h2 id="rw-public-benefits">Des avantages concrets</h2><p>Les avantages liés à ton abonnement sont utilisables au lancement officiel de SwayCall.</p></div>
          {shownBenefits.length ? <div className="rw-benefit-grid">{shownBenefits.map((item) => <BenefitCard key={item.id} item={item} />)}</div> : catalogLoaded ? <NoBenefits /> : <p className="rw-subtle">Les avantages ne peuvent pas être affichés pour le moment.</p>}
        </section>

        {actions.length > 0 && <section className="rw-simple-section" aria-labelledby="rw-public-actions">
          <div className="rw-simple-section-head"><h2 id="rw-public-actions">D’autres façons de gagner des points</h2></div>
          <div className="rw-action-list">{actions.map((mission) => <div className="rw-action-row" key={mission.id}><span className="rw-simple-icon"><MissionGlyph name={mission.icon} className="size-5" /></span><span className="rw-action-copy"><strong>{mission.title}</strong><span>{mission.description}</span></span><strong className="rw-simple-points">+{pts(points[mission.id] ?? mission.points)}</strong></div>)}</div>
        </section>}
        <section className="rw-public-cta rw-simple-card">
          <div><h2>{member ? "Tes points t’attendent." : "Prêt à commencer ?"}</h2><p>{member ? "Retrouve tes invitations et tes avantages au même endroit." : "Ton adresse e-mail suffit pour rejoindre Rewards. Aucun mot de passe ni abonnement nécessaire."}</p></div>
          <Link href={member ? "/rewards/espace" : "#rejoindre"} className="mk-button !mt-0">{member ? "Mon espace Rewards" : "Rejoindre Rewards"}<ArrowRight size={17} /></Link>
        </section>
        <FAQ items={[
          ["Faut-il un abonnement SwayCall ?", "Non. Le programme est gratuit. Ton adresse e-mail suffit pour commencer."],
          ["Je suis déjà sur la liste d’attente.", "Tu peux activer ton compte Rewards avec la même adresse e-mail en demandant un lien de connexion."],
          ["Quand mon parrainage est-il validé ?", `Lorsque ton invité a confirmé son adresse et que la période de vérification${settings ? ` de ${settings.referral_hold_hours} h` : ""} est passée, dans la limite des règles du programme.`],
          ["Quand pourrai-je utiliser mes avantages ?", "Les avantages liés à l’abonnement sont réservés sur ton compte et utilisables au lancement officiel, une fois tes deux comptes associés. Aucune date n’est garantie."],
          ["Les points ont-ils une valeur monétaire ?", "Non. Ils servent exclusivement à échanger les avantages disponibles dans Rewards."]
        ]} />
        <p className="rw-rules-link"><Link href="/rewards/reglement">Lire le règlement du programme</Link></p>
      </div>
    </RewardsShell>
  );
}
