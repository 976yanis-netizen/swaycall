import type { PortraitKey } from "../landing/scene-bits";
import type { MarketingPath } from "@swaycall/shared/marketing";

export type Story = {
  path: MarketingPath;
  portrait: PortraitKey;
  title: string;
  person: string;
  context: string;
  goal: string;
  need: string;
  emphasis: string;
  opening: string;
  question: string;
  objection: string;
  reply: string;
  why: string;
  outcome: string;
  summary: string;
  tip: string;
};
export const stories: Story[] = [
  {
    path: "/exemples/objection-prix",
    portrait: "provider",
    title: "« C’est trop cher. »",
    person: "Clara Martin · Atelier Nord",
    context: "Tu es freelance. Clara dirige un studio de design et compare deux devis pour la refonte de son site.",
    need: "Gérer le site en autonomie",
    emphasis: "les deux ateliers",
    goal: "Comprendre ce qui explique l’écart de prix avant de revoir ton devis.",
    opening: "Je veux pouvoir modifier le site moi-même après la livraison.",
    question: "On a prévu deux ateliers pour vous apprendre à publier vos projets. Comment trouvez-vous la proposition ?",
    objection: "C’est trop cher. L’autre devis est à 800 € de moins.",
    reply: "Est-ce que l’autre devis inclut aussi les deux ateliers pour que vous puissiez gérer le site seule ?",
    why: "Clara a parlé d’autonomie. Tu relies l’écart de prix à un besoin qu’elle a elle-même exprimé.",
    outcome: "Non, je crois qu’ils facturent les modifications à part. Je vais vérifier.",
    summary: "Clara va vérifier le coût des modifications après livraison. Le budget reste ouvert.",
    tip: "Envoie le détail des ateliers et propose de comparer le coût total sur six mois.",
  },
  {
    path: "/exemples/decouverte",
    portrait: "founder",
    title: "Derrière la demande de devis",
    person: "Hugo · Studio Silex",
    context: "Tu diriges une agence marketing. Le fondateur d’un studio veut lancer de la publicité avant un salon.",
    need: "Obtenir des rendez-vous avant le salon",
    emphasis: "combien de rendez-vous",
    goal: "Vérifier si la priorité est d’attirer du trafic ou de convertir les visiteurs.",
    opening: "Notre site attire du monde, mais on a peu de demandes.",
    question: "Vous avez une idée du nombre de demandes reçues le mois dernier ?",
    objection: "Je n’ai pas les chiffres. Vous pouvez juste me chiffrer une campagne ?",
    reply: "Oui. Pour dimensionner la campagne, combien de rendez-vous aimeriez-vous obtenir avant le salon ?",
    why: "Tu acceptes la demande et tu cherches une cible concrète pour construire le devis.",
    outcome: "Dix rendez-vous qualifiés. Je peux vous envoyer nos statistiques demain.",
    summary: "Hugo vise dix rendez-vous avant le salon. Les chiffres du site sont attendus demain.",
    tip: "Demande aussi le nombre de formulaires commencés et terminés. Un abandon élevé changerait ta recommandation.",
  },
  {
    path: "/exemples/negociation",
    portrait: "consultant",
    title: "Un devis moins cher, à quel périmètre ?",
    person: "Léo · Éditions Rivage",
    context:
      "Tu négocies une mission de conseil. Le directeur commercial veut que son équipe adopte un nouveau processus de qualification.",
    need: "Faire adopter la méthode",
    emphasis: "Qui accompagnerait",
    goal: "Distinguer le diagnostic de l’accompagnement terrain.",
    opening: "J’ai besoin que les commerciaux s’approprient la méthode.",
    question: "Après le diagnostic, je prévois trois séances sur leurs dossiers en cours.",
    objection: "J’ai reçu un devis moins cher pour le même diagnostic.",
    reply: "On peut isoler le diagnostic. Qui accompagnerait ensuite vos commerciaux sur leurs premiers dossiers ?",
    why: "Tu identifies le travail qui restera à faire, sans dévaloriser l’autre proposition.",
    outcome: "Notre responsable peut prendre le relais après la première séance.",
    summary: "Un relais interne est possible. Le devis peut évoluer vers un diagnostic et une séance.",
    tip: "Chiffre les deux options et confirme qui animera les séances restantes.",
  },
  {
    path: "/exemples/presentation-offre",
    portrait: "trainer",
    title: "Présenter un accompagnement sans tout détailler",
    person: "Manon · Ligne Claire",
    context: "Tu es coach. Manon vient de prendre la tête d’une équipe et veut mieux déléguer.",
    need: "Déléguer sans bloquer une journée",
    emphasis: "votre réunion du lundi",
    goal: "Vérifier si le format proposé tient dans son emploi du temps.",
    opening: "Je relis chaque livrable le soir. Ça devient intenable.",
    question: "On pourrait travailler ensemble sur la délégation pendant six semaines.",
    objection: "Ce n’est pas le bon moment. Je n’ai pas une journée à libérer.",
    reply: "On peut partir de votre réunion du lundi. Quel dossier aimeriez-vous confier à quelqu’un dès cette semaine ?",
    why: "En partant d’une réunion existante, tu vérifies si une première action est réaliste.",
    outcome: "Le reporting du vendredi. J’y passe encore deux heures.",
    summary: "Le reporting sera le premier cas pratique. La disponibilité de Manon reste à confirmer.",
    tip: "Propose un déroulé de première séance avec le temps de préparation exact.",
  },
  {
    path: "/exemples/closing",
    portrait: "freelance",
    title: "Quand la décision se prend à deux",
    person: "Louise · Tandem",
    context: "Tu es closer. Louise souhaite rejoindre une formation à la vente avec son associé, absent de l’appel.",
    need: "Trouver un créneau commun",
    emphasis: "le calendrier des sessions",
    goal: "Donner une place au second décideur et convenir de la suite.",
    opening: "Le module sur les relances nous serait utile.",
    question: "Qu’est-ce qu’il vous reste à valider avant de choisir une session ?",
    objection: "Je dois en parler à mon associé.",
    reply: "Sur quoi voudra-t-il se prononcer en priorité, le calendrier des sessions ou le contenu des ateliers ?",
    why: "Tu évites de prendre l’accord de Louise pour une décision définitive.",
    outcome: "Le calendrier. Le mardi, on est tous les deux chez nos clients.",
    summary: "Le créneau commun est le dernier point bloquant. Les deux associés doivent vérifier leurs agendas.",
    tip: "Envoie les dates disponibles et propose un point à trois avant la clôture des inscriptions.",
  },
  {
    path: "/exemples/analyse-appel",
    portrait: "provider",
    title: "Ce qu’un « je vais réfléchir » peut cacher",
    person: "Camille · Maison Lune",
    context: "Tu proposes une migration e-commerce. Camille s’inquiète des commandes en cours pendant la bascule.",
    need: "Préserver les ventes de décembre",
    emphasis: "vérifier",
    goal: "Repérer le risque qui freine la décision et convenir d’une vérification.",
    opening: "En décembre, chaque jour de vente compte.",
    question: "Le devis couvre la migration et un test complet du panier.",
    objection: "Je vais y réfléchir.",
    reply: "Bien sûr. Qu’est-ce que vous aimeriez vérifier avant de fixer la date de migration ?",
    why: "Ta question laisse Camille nommer sa réserve sans lui suggérer qu’il s’agit du prix.",
    outcome: "Je veux voir comment on récupère une commande passée pendant la bascule.",
    summary: "La continuité des commandes conditionne la décision. Le devis seul ne permettait pas de la vérifier.",
    tip: "Prépare une commande test et demande à Camille de valider le scénario de reprise avec toi.",
  },
];
export const objections = stories.filter((s) => s.path !== "/exemples/decouverte");
