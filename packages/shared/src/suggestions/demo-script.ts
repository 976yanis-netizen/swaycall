import type { AudioSource } from "../transcription/types";

/**
 * Conversation simulée pour le mode démonstration (sans capture audio réelle).
 * Chaque réplique est jouée après `delayMs` depuis la précédente.
 */
export interface DemoLine {
  source: AudioSource;
  text: string;
  delayMs: number;
}

export const DEMO_SCRIPT: DemoLine[] = [
  { source: "user", text: "Merci d'avoir pris le temps aujourd'hui. Pour commencer, qu'est-ce qui t'a amené à nous contacter ?", delayMs: 1500 },
  { source: "prospect", text: "On a un vrai problème de génération de leads, on perd beaucoup d'opportunités en ce moment.", delayMs: 5000 },
  { source: "user", text: "Je comprends. Et concrètement, quel est l'objectif pour les mois à venir ?", delayMs: 4500 },
  { source: "prospect", text: "Notre objectif, c'est de doubler notre acquisition dans les six prochains mois.", delayMs: 5000 },
  { source: "user", text: "Très clair. Je te propose de te présenter comment on accompagne nos clients sur ce sujet.", delayMs: 5000 },
  { source: "prospect", text: "Ok, et comment se passe l'accompagnement après la signature ?", delayMs: 7000 },
  { source: "user", text: "On démarre par un atelier de cadrage, puis on met en place le plan d'action ensemble.", delayMs: 5000 },
  { source: "prospect", text: "C'est intéressant, mais votre prestation est trop chère pour nous.", delayMs: 6000 },
  { source: "user", text: "Je comprends que ce soit un investissement important.", delayMs: 4500 },
  { source: "prospect", text: "Je préfère réfléchir avant de prendre une décision, et en parler à mon associé.", delayMs: 6000 },
];
