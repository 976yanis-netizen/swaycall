import type { Metadata } from "next";
import { RewardsShell } from "@/components/rewards/shell";
import { LEGAL } from "@/components/legal/legal-page";

export const metadata: Metadata = {
  title: "Règlement du programme Rewards",
  description: "Conditions de participation au programme SwayCall Rewards : points, missions, parrainage, avantages et lutte contre la fraude.",
  alternates: { canonical: "/rewards/reglement" },
};

const SECTIONS: [string, string[]][] = [
  [
    "Participation",
    [
      "Le programme SwayCall Rewards est gratuit et ouvert à toute personne majeure disposant d'une adresse e-mail valide, sans abonnement SwayCall.",
      "Un seul compte par personne. L'inscription au programme vaut inscription à la liste d'attente de SwayCall, avec la même adresse.",
    ],
  ],
  [
    "Points",
    [
      "Les points récompensent les missions réalisées. Ils n'ont aucune valeur monétaire, ne sont ni remboursables, ni cessibles, ni convertibles en argent.",
      "Les points d'inscription sont crédités à la confirmation de l'adresse e-mail. Les missions vérifiées par l'équipe sont créditées après validation ; une mission peut être refusée si la preuve est absente ou ne correspond pas.",
      "Le nombre de points de chaque mission et récompense peut évoluer. Les points déjà crédités restent acquis, sauf fraude.",
    ],
  ],
  [
    "Parrainage",
    [
      "Chaque membre dispose d'un lien de parrainage unique. Le parrain est crédité lorsque la personne invitée confirme son adresse, après une période de vérification.",
      "Les auto-parrainages, comptes multiples, adresses jetables ou inscriptions automatisées ne donnent droit à aucun point. Le nombre de parrainages crédités par semaine est plafonné.",
    ],
  ],
  [
    "Avantages",
    [
      "Les récompenses sont échangées dans la limite des stocks et des dates affichés. Un échange confirmé débite immédiatement les points.",
      "Les avantages liés à l'abonnement (mois offerts, réductions, heures de copilote, offres fondatrices) sont réservés sur le compte Rewards et utilisables au lancement officiel de SwayCall, une fois le compte Rewards associé au compte SwayCall. Aucune date de lancement n'est garantie.",
      "Pour les produits physiques, l'adresse de livraison sert uniquement à l'envoi.",
    ],
  ],
  [
    "Fraude et suspension",
    [
      "SwayCall peut annuler des points, refuser un parrainage, annuler un échange ou suspendre un compte en cas d'abus ou de non-respect du présent règlement.",
    ],
  ],
  [
    "Données personnelles",
    [
      "Le programme utilise ton adresse e-mail, ton pseudonyme éventuel, ton activité dans le programme et des empreintes techniques non réversibles (réseau, appareil) pour prévenir la fraude. Détails dans la politique de confidentialité.",
    ],
  ],
  [
    "Évolution du programme",
    [
      "Le programme et ce règlement peuvent évoluer ou prendre fin. Les membres sont prévenus par e-mail en cas de changement important.",
    ],
  ],
];

export default function RulesPage() {
  return (
    <RewardsShell
      crumbs={[
        { href: "/", label: "Accueil" },
        { href: "/rewards", label: "Rewards" },
        { href: "/rewards/reglement", label: "Règlement" },
      ]}
      hero={
        <>
          <h1>Règlement du programme Rewards.</h1>
          <p>Les règles simples qui permettent à chacun de gagner ses points de façon équitable.</p>
        </>
      }
    >
      <article className="mk-panel mk-article">
        {SECTIONS.map(([title, paragraphs]) => (
          <section key={title}>
            <h2>{title}</h2>
            {paragraphs.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </section>
        ))}
        <section>
          <h2>Contact</h2>
          <p>
            Une question sur le programme ? Écris-nous à <a href={`mailto:${LEGAL.email}`}>{LEGAL.email}</a>.
          </p>
        </section>
      </article>
    </RewardsShell>
  );
}
