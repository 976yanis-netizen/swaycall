export type TourSceneKey = "welcome" | "prepare" | "live" | "after";

export interface TourStep {
  key: TourSceneKey;
  /** Nom court, lu par les indicateurs de progression. */
  label: string;
  /** Moment du parcours commercial, affiché au-dessus du titre. */
  moment: string | null;
  title: string;
  description: string;
  action: string;
}

/** Les quatre écrans de la visite. Sans prénom connu, le titre reste naturel. */
export function tourSteps(firstName: string | null): TourStep[] {
  const name = firstName?.trim();
  return [
    {
      key: "welcome",
      label: "Bienvenue",
      moment: null,
      title: name ? `Bienvenue, ${name}.` : "Bienvenue.",
      description: "Ton nouvel espace pour préparer, réussir et améliorer tes rendez-vous commerciaux.",
      action: "Découvrir SwayCall",
    },
    {
      key: "prepare",
      label: "Avant ton appel",
      moment: "Avant ton appel",
      title: "Prépare-toi à faire la différence.",
      description: "Centralise tes offres, tes connaissances et les informations de tes prospects avant chaque rendez-vous.",
      action: "Continuer",
    },
    {
      key: "live",
      label: "Pendant ton appel",
      moment: "Pendant ton appel",
      title: "Les bons mots, au bon moment.",
      description: "Ton copilote t'accompagne pendant tes rendez-vous Google Meet et te propose des réponses adaptées au contexte.",
      action: "Continuer",
    },
    {
      key: "after",
      label: "Après ton appel",
      moment: "Après ton appel",
      title: "Chaque rendez-vous te fait avancer.",
      description: "Retrouve tes conversations, suis tes résultats commerciaux et apprends de tes rendez-vous.",
      action: "C'est parti",
    },
  ];
}

/** Étape demandée, ramenée dans les bornes de la visite. */
export const clampStep = (index: number, total: number) => Math.min(Math.max(index, 0), total - 1);

/** Suite proposée sur le dernier écran, selon l'état réel de l'extension (`null` = état inconnu). */
export function nextAction(extension: boolean | null): { href: string; label: string } | null {
  if (extension === null) return null;
  return extension ? { href: "/preparation/nouvelle", label: "Préparer un rendez-vous" } : { href: "/extension", label: "Connecter l'extension" };
}
