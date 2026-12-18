import { plans } from "./config";
import { marketingPages, type MarketingPath } from "@swaycall/shared/marketing";
import { features } from "./product";
import { stories } from "./stories";
import { audiences } from "./audiences";
import { guides } from "./guides";
import { tools } from "./tools";

const pages: Partial<Record<MarketingPath, [string, string]>> = {
  "/fonctionnalites": [
    "De la première question à la prochaine vente.",
    "Prépare ton offre, trouve une réponse pendant Google Meet et reprends le fil de la discussion après l’appel.",
  ],
  "/exemples": [
    "Et toi, tu répondrais quoi ?",
    "Six rendez-vous à parcourir étape par étape. Découvre ce qui se cache derrière une objection et comment décider de la suite avec ton prospect.",
  ],
  "/demo": [
    "Prends la main sur le rendez-vous.",
    "Choisis un scénario et avance à ton rythme. Découvre ce que le prompteur te suggère et pourquoi. La démo fonctionne sans compte, sans micro et sans caméra.",
  ],
  "/solutions": [
    "À chaque métier, ses rendez-vous.",
    "Un devis de refonte, une mission de conseil ou une formation ne se défendent pas de la même façon. Retrouve une situation proche de la tienne.",
  ],
  "/outils": [
    "Prépare ta prochaine vente.",
    "Dix outils gratuits, dont sept avec l’IA, pour construire ton argumentaire, répéter une réponse ou faire le point sur tes résultats. Sans inscription.",
  ],
  "/outils/simulateur-vente": [
    "Entraîne-toi à répondre en rendez-vous.",
    "Choisis ta réponse face à un prospect et compare les pistes. Un exercice guidé pour répéter tes réponses avant le vrai rendez-vous.",
  ],
  "/guides": [
    "Des techniques à essayer dès ton prochain appel.",
    "Des guides pratiques pour poser les bonnes questions, défendre un devis et conclure ton échange par une décision claire.",
  ],
  "/bibliotheque-objections": [
    "Cinq objections, cinq façons de relancer la discussion.",
    "Sélectionne la phrase que tu viens d’entendre. Découvre une question à poser, son intention et l’échange complet.",
  ],
  "/integrations": [
    "Où utiliser SwayCall ?",
    "Pour le direct, ouvre ton rendez-vous Google Meet dans Chrome sur ordinateur. Pour la préparation et le suivi, retrouve ton espace sur le web.",
  ],
  "/tarifs": [
    "Accède à la bêta privée.",
    "SwayCall ouvre progressivement les accès. Inscris-toi pour être prévenu quand tu pourras essayer le copilote sur tes appels.",
  ],
  "/rewards": [
    "Fais grandir SwayCall, gagne des récompenses.",
    "Rejoins le programme, réalise des missions, invite tes contacts et échange tes points contre des mois offerts, des accès anticipés et des ressources commerciales.",
  ],
  "/roadmap": [
    "Ce que l’on construit pour tes appels.",
    "Retrouve les fonctions de la bêta et les pistes que l’on explore. Les priorités peuvent évoluer avec les retours des utilisateurs.",
  ],
  "/nouveautes": [
    "Les nouveautés de SwayCall.",
    "Suis les évolutions du copilote dans Google Meet et du suivi commercial dans ton espace web.",
  ],
  "/contact": [
    "Parlons de tes rendez-vous.",
    "Une question sur l’accès, une difficulté pendant un appel ou une idée pour le copilote ? Écris directement à l’équipe SwayCall.",
  ],
  "/securite": [
    "Garde la main sur l’écoute.",
    "Avant de démarrer SwayCall, explique son rôle et obtiens l’accord des participants. Voici ce qui se passe pendant et après le rendez-vous.",
  ],
  "/a-propos": [
    "Pourquoi on construit SwayCall.",
    "Tu connais ton métier. Mais quand un prospect compare ton devis à une offre moins chère, la bonne question te vient parfois après avoir raccroché.",
  ],
};
export function describe(path: MarketingPath) {
  if (path === "/tarifs" && plans.length)
    return {
      title: "Choisis ton offre SwayCall.",
      intro: "Compare les usages inclus dans chaque offre pour trouver celle qui correspond à tes rendez-vous.",
    };
  const article = features[path] ?? audiences[path] ?? guides[path];
  if (article) return { title: article.title, intro: article.intro };
  const story = stories.find((s) => s.path === path);
  if (story) return { title: story.title, intro: story.context };
  const tool = tools[path];
  if (tool) return { title: marketingPages[path], intro: tool.intro };
  const [title, intro] = pages[path]!;
  return { title, intro };
}
