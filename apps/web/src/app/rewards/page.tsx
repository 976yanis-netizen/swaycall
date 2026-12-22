import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { ArrowRight } from "lucide-react";
import { REWARDS_REFERRAL_COOKIE, referralCodeSchema } from "@swaycall/shared/rewards";
import { getRewardsMember, getRewardsSettings, missionPoints } from "@/lib/server/rewards/core";
import { listItems, listMissions, type ShopItem } from "@/lib/server/rewards/queries";
import { logError } from "@/lib/server/log";
import { RewardsShell } from "@/components/rewards/shell";
import { JoinForm } from "@/components/rewards/forms";
import { BenefitCard, NoBenefits, StepPanels } from "@/components/rewards/simple-ui";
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
  const shownBenefits = (benefits.length ? benefits : items.filter((item) => item.state === "available" || item.state === "upcoming")).slice(0, 3);
  const firstAction = actions[0];
  const cheapest = [...shownBenefits].sort((a, b) => a.cost - b.cost)[0];

  return (
    <RewardsShell
      measure
      heroClassName="mk-hero-tall rx-hero"
      crumbs={[{ href: "/", label: "Accueil" }, { href: "/rewards", label: "Rewards" }]}
      hero={
        <div className="rw-hero-body">
          <h1>Invite ton réseau.<br />Gagne des avantages.</h1>
          <p>Gratuit, sans abonnement. Ton adresse e-mail suffit.</p>
          {member ? (
            <Link href="/rewards/espace" className="rw-hero-cta">Ouvrir mon espace<ArrowRight className="size-4" /></Link>
          ) : (
            <>
              {referral && (settings?.referee_bonus ?? 0) > 0 && <p className="rw-invited">Un membre t’a invité : {pts(settings!.referee_bonus)} de bienvenue t’attendent, sous réserve de vérification.</p>}
              <JoinForm referral={referral} id="rejoindre" />
              <p className="rw-hero-note">{signupMission ? `+${pts(points[signupMission.id] ?? signupMission.points)} dès que tu confirmes ton e-mail. ` : ""}<Link href="/rewards/connexion" className="underline underline-offset-4">Déjà membre ?</Link></p>
            </>
          )}
        </div>
      }
    >
      <div className="rx">
        <div className="rx-frame">
          <StepPanels steps={[
            { title: "Invite", portrait: "consultant", tone: "mint", label: "Par ami inscrit", value: referralMission ? `+${pts(points[referralMission.id] ?? referralMission.points)}` : "Ton lien perso" },
            { title: "Contribue", portrait: "trainer", tone: "deep", label: firstAction ? firstAction.title : "Tes retours", value: firstAction ? `+${pts(points[firstAction.id] ?? firstAction.points)}` : "Des points en plus" },
            { title: "Profite", portrait: "provider", tone: "sand", label: cheapest ? cheapest.title : "Tes avantages", value: cheapest ? pts(cheapest.cost) : "Bientôt" },
          ]} />
        </div>

        <section className="rx-section" aria-labelledby="rx-benefits">
          <div className="rx-head"><h2 id="rx-benefits">Ce que tu peux débloquer.</h2><p>Les avantages liés à l’abonnement s’utilisent au lancement officiel de SwayCall.</p></div>
          {shownBenefits.length ? <div className="rx-benefits">{shownBenefits.map((item) => <BenefitCard key={item.id} item={item} />)}</div> : catalogLoaded ? <NoBenefits /> : <p className="rx-subtle">Les avantages ne peuvent pas être affichés pour le moment.</p>}
          <Link href={member ? "/rewards/espace" : "#rejoindre"} className="rx-cta">{member ? "Voir mes points" : "Rejoindre Rewards"}<ArrowRight size={17} aria-hidden="true" /></Link>
        </section>

        <FAQ items={[
          ["Faut-il un abonnement SwayCall ?", "Non. Le programme est gratuit et ton adresse e-mail suffit."],
          ["Je suis déjà sur la liste d’attente.", "Ton compte Rewards existe déjà : demande un lien de connexion avec la même adresse."],
          ["Quand mon parrainage est-il validé ?", `Quand ton invité a confirmé son adresse et que la période de vérification${settings ? ` de ${settings.referral_hold_hours} h` : ""} est passée.`],
          ["Quand utiliser mes avantages ?", "Les avantages liés à l’abonnement s’utilisent au lancement officiel, une fois tes comptes associés. Aucune date n’est garantie. Les points n’ont aucune valeur monétaire."],
        ]} />
        <p className="rx-rules"><Link href="/rewards/reglement">Règlement du programme</Link></p>
      </div>
    </RewardsShell>
  );
}
