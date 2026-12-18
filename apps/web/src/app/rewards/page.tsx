import type { Metadata } from "next";
import Link from "next/link";
import { cookies } from "next/headers";
import { ArrowRight, Gift, ListChecks, Rocket, UserPlus } from "lucide-react";
import { REWARDS_REFERRAL_COOKIE, referralCodeSchema } from "@swaycall/shared/rewards";
import { getRewardsMember, getRewardsSettings } from "@/lib/server/rewards/core";
import { listItems, listMissions, type ShopItem } from "@/lib/server/rewards/queries";
import { logError } from "@/lib/server/log";
import { RewardsShell } from "@/components/rewards/shell";
import { JoinForm } from "@/components/rewards/forms";
import { MissionCard } from "@/components/rewards/mission-card";
import { ItemCard } from "@/components/rewards/item-card";
import { FAQ } from "@/components/marketing/blocks";
import { pts } from "@/components/rewards/labels";

export const metadata: Metadata = {
  title: "Rewards",
  description:
    "Rejoins le programme SwayCall Rewards : réalise des missions, invite ton réseau et échange tes points contre des mois offerts, un accès anticipé et des ressources commerciales.",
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
  try {
    [missions, items, settings] = await Promise.all([listMissions(), listItems(), getRewardsSettings()]);
  } catch (e) {
    logError("rewards-page", e);
  }
  const referralMission = missions.find((m) => m.auto_rule === "referral");
  const signupMission = missions.find((m) => m.auto_rule === "signup");

  return (
    <RewardsShell
      measure
      crumbs={[
        { href: "/", label: "Accueil" },
        { href: "/rewards", label: "Rewards" },
      ]}
      hero={
        <div className="rw-hero-body">
          <span className="rw-pill">
            <span>Rewards</span>
            Gratuit, sans abonnement
          </span>
          <h1>Fais grandir SwayCall. Gagne des récompenses.</h1>
          <p>Réalise des missions, invite ton réseau et échange tes points contre des mois offerts, un accès anticipé ou des ressources pour mieux vendre.</p>
          {member ? (
            <Link href="/rewards/espace" className="rw-hero-cta">
              Ouvrir mon espace Rewards
              <ArrowRight className="size-4" />
            </Link>
          ) : (
            <>
              {referral && <p className="rw-invited">Tu as été invité par un membre : un bonus de bienvenue t&apos;attend.</p>}
              <JoinForm referral={referral} id="rejoindre" />
              <p className="rw-hero-note">
                {signupMission ? `${pts(signupMission.points)} dès que tu confirmes ton adresse. ` : ""}Pas de mot de passe : un lien de connexion
                t&apos;arrive par e-mail.{" "}
                <Link href="/rewards/connexion" className="underline underline-offset-4">
                  Déjà membre ?
                </Link>
              </p>
            </>
          )}
        </div>
      }
    >
      <section className="rw-steps mk-panel" aria-label="Comment ça marche">
        {[
          { icon: UserPlus, title: "Rejoins le programme", text: "Ton adresse e-mail suffit. Tu reçois tes premiers points et ton lien de parrainage." },
          { icon: ListChecks, title: "Réalise des missions", text: "Questionnaire, retours produit, partages, invitations : chaque mission rapporte des points." },
          { icon: Gift, title: "Échange tes points", text: "Choisis tes récompenses dans la boutique : avantages SwayCall, ressources, coaching, éditions limitées." },
        ].map((s, i) => (
          <div key={s.title} className="rw-step">
            <span className="rw-step-icon">
              <s.icon className="size-5" />
            </span>
            <small>Étape {i + 1}</small>
            <h2>{s.title}</h2>
            <p>{s.text}</p>
          </div>
        ))}
      </section>

      <section className="mk-block" aria-labelledby="rw-missions">
        <span className="mk-kicker">Missions</span>
        <h2 id="rw-missions" className="mk-title">
          Gagne des points à chaque mission.
        </h2>
        <p className="rw-lead">Des missions permanentes, d&apos;autres qui reviennent chaque semaine, et des événements ponctuels. Validation automatique dès que c&apos;est possible.</p>
        {missions.length ? (
          <div className="rw-mission-grid">
            {missions.map((m) => (
              <MissionCard key={m.id} mission={m} />
            ))}
          </div>
        ) : (
          <p className="rw-empty">Les premières missions arrivent très bientôt.</p>
        )}
      </section>

      <section className="mk-block" aria-labelledby="rw-shop">
        <span className="mk-kicker">Boutique</span>
        <h2 id="rw-shop" className="mk-title">
          Échange tes points contre de vraies récompenses.
        </h2>
        <p className="rw-lead">Avantages sur ton abonnement, accès anticipé, ressources commerciales et éditions limitées. Certaines pièces sortent en drops, en quantité limitée.</p>
        {items.length ? (
          <div className="rw-item-grid">
            {items.map((item) => (
              <ItemCard key={item.id} item={item} />
            ))}
          </div>
        ) : (
          <div className="rw-empty-panel">
            <Gift className="size-6 text-brand-700" />
            <div>
              <h3>La boutique ouvre bientôt.</h3>
              <p>Rejoins le programme dès maintenant : les points que tu gagnes d&apos;ici là restent sur ton compte.</p>
            </div>
          </div>
        )}
      </section>

      <section className="mk-block rw-duo">
        <div className="mk-panel">
          <span className="mk-kicker">Parrainage</span>
          <h2 className="mk-title mk-small">Invite ton réseau, gagnez tous les deux.</h2>
          <p>
            Chaque membre reçoit un lien unique.
            {referralMission ? ` Tu gagnes ${pts(referralMission.points)} pour chaque personne qui confirme son adresse` : " Tu gagnes des points pour chaque personne qui confirme son adresse"}
            {settings && settings.referee_bonus > 0 ? `, et elle reçoit ${pts(settings.referee_bonus)} de bienvenue.` : "."}
          </p>
          <p className="rw-small">Les parrainages sont vérifiés avant d&apos;être crédités : les comptes en double et les auto-parrainages ne rapportent rien.</p>
        </div>
        <div className="mk-panel">
          <span className="mk-kicker">Paliers</span>
          <h2 className="mk-title mk-small">Monte en grade à chaque mission.</h2>
          <ol className="rw-tier-list">
            {(settings?.tiers ?? []).map((t, i) => (
              <li key={t.name}>
                <span className="rw-tier-dot" data-level={i + 1} />
                <b>{t.name}</b>
                <span>{t.min === 0 ? "Dès l'inscription" : `À partir de ${pts(t.min)} gagnés`}</span>
              </li>
            ))}
          </ol>
          <p className="rw-small">Les paliers se calculent sur les points gagnés : échanger tes points ne te fait jamais redescendre.</p>
        </div>
      </section>

      <section className="mk-block">
        <div className="rw-launch">
          <Rocket className="size-6" />
          <div>
            <h2>Tes avantages t&apos;attendent au lancement.</h2>
            <p>
              Pendant la bêta, tes points s&apos;accumulent indépendamment de l&apos;application. À l&apos;ouverture officielle, tu associes ton compte
              Rewards à ton compte SwayCall et tu utilises les mois offerts, réductions et heures que tu as débloqués. Le programme reste ouvert
              après le lancement.
            </p>
          </div>
        </div>
      </section>

      <FAQ
        items={[
          ["Faut-il un abonnement SwayCall ?", "Non. Le programme est ouvert à tous et gratuit. Ton adresse e-mail suffit pour commencer."],
          [
            "Comment me connecter ?",
            "Sans mot de passe : tu demandes un lien de connexion, valable 15 minutes, envoyé à ton adresse. Tu restes connecté 30 jours sur ton navigateur.",
          ],
          [
            "Je suis déjà sur la liste d'attente.",
            "Ton compte Rewards existe déjà avec la même adresse. Demande un lien de connexion pour l'activer et récupérer tes premiers points.",
          ],
          ["Les points ont-ils une valeur ?", "Non, ils ne sont ni remboursables ni convertibles en argent. Ils servent uniquement à obtenir les récompenses de la boutique."],
          [
            "Quand pourrai-je utiliser les mois offerts et réductions ?",
            "Au lancement officiel de SwayCall, une fois ton compte Rewards associé à ton compte SwayCall. Aucune date n'est encore annoncée.",
          ],
        ]}
      />
      <p className="rw-rules-link">
        <Link href="/rewards/reglement">Lire le règlement du programme</Link>
      </p>
    </RewardsShell>
  );
}
