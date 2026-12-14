/**
 * Mise en avant des mots importants dans une suggestion : **mot** devient du gras.
 * On découpe en morceaux de texte brut (jamais de HTML) pour un rendu sûr côté interface.
 */
export interface EmphasisPart {
  text: string;
  bold: boolean;
}

export function emphasisParts(text: string): EmphasisPart[] {
  const parts: EmphasisPart[] = [];
  const re = /\*\*([^*\n]{1,80})\*\*/g;
  let last = 0;
  for (const m of text.matchAll(re)) {
    if (m.index > last) parts.push({ text: text.slice(last, m.index), bold: false });
    parts.push({ text: m[1]!, bold: true });
    last = m.index + m[0].length;
  }
  if (last < text.length) parts.push({ text: text.slice(last), bold: false });
  return parts;
}

/** Texte sans marqueurs, pour les aperçus et l'accessibilité. */
export const stripEmphasis = (text: string) => text.replace(/\*\*([^*\n]{1,80})\*\*/g, "$1");
