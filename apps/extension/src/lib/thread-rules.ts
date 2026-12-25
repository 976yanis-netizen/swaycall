/**
 * Règles de fil de conversation : fonctions pures, testées, utilisées par le service worker.
 * Elles évitent qu'une suggestion parte d'un mot de remplissage, répète la précédente ou tombe à côté.
 */
export const words = (text: string): string[] =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .split(/\s+/)
    .filter(Boolean);

const set = (list: string) => new Set(list.split(" "));
/** Mots qui ne disent rien à eux seuls : « Hop. », « Euh, tac. », « Alors attends… » */
const FILLER = set("ah alors attends bah ben bon bref c ca ce celui d donc du e en et est eh euh h hein hm hmm hop l la le mm mmh mhm n oh ok okay on pardon puis qu que quoi s super tac tiens tu vois voila voyons allez merci accord parfait nickel cool");
/** Acquiescements : ils ne comptent que s'ils répondent à une question du vendeur. */
const ACK = set("oui ouais non si exact exactement absolument voila bien sur carrement");

/** true si la phrase ne justifie pas à elle seule une nouvelle suggestion. */
export function isFiller(text: string, previousUserText?: string): boolean {
  const w = words(text);
  if (w.length === 0) return true;
  if (w.every((x) => FILLER.has(x))) return true;
  if (w.every((x) => FILLER.has(x) || ACK.has(x))) return !previousUserText?.includes("?");
  // Phrase coupée net par la transcription (« Que- », « Faites- ») : la suite arrive.
  return w.length <= 3 && /[-–—]\s*$/.test(text);
}

/** La phrase finale est-elle assez proche de celle anticipée pour réutiliser la suggestion ? */
export function closeEnough(anticipated: string, final: string): boolean {
  const a = words(anticipated);
  const f = words(final);
  if (a.length === 0 || f.length - a.length > 4 || a.length - f.length > 2) return false;
  let common = 0;
  while (common < a.length && common < f.length && a[common] === f[common]) common++;
  return common >= Math.floor(a.length * 0.7);
}

const STOP = set("a ai as au aux avec c ca ce ces cet cette d dans de des du elle en es est et il ils j je l la le les leur lui m ma me mes moi mon n ne nous on ou par pas pour qu que qui s sa se ses si son sur t ta te tes toi ton tu un une vous y plus quoi quel quelle vas quand veux peux comment concretement");
const keywords = (text: string) => new Set(words(text).filter((w) => !STOP.has(w)));

/** Part des mots porteurs de `a` présents dans `b` (0 à 1). */
function coverage(a: Set<string>, b: Set<string>): number {
  if (a.size === 0) return 0;
  let common = 0;
  for (const w of a) if (b.has(w)) common++;
  return common / a.size;
}

/** Deux répliques qui reviennent à dire la même chose. */
export function sameLine(a: string, b: string): boolean {
  const ka = keywords(a);
  const kb = keywords(b);
  if (ka.size === 0 || kb.size === 0) return words(a).join(" ") === words(b).join(" ");
  return coverage(ka, kb) >= 0.7 && coverage(kb, ka) >= 0.7;
}

/** Le vendeur a-t-il repris la réplique proposée dans ce qu'il a dit ensuite ? */
export function wasSaid(say: string, userTexts: string[]): boolean {
  const k = keywords(say);
  return k.size >= 2 && coverage(k, keywords(userTexts.join(" "))) >= 0.6;
}
