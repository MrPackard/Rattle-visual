// Texto con palabras del glosario marcadas: "{{id|palabra}}" es una palabra que se puede
// tocar. Sirve para los textos que viven en listas de datos y no en el HTML de un
// componente (ver src/components/Rich.astro).

export interface RichPiece {
  text: string;
  /** El id del glosario, si el trozo es una palabra que se puede tocar. */
  term?: string;
}

const MARK = /\{\{([a-z0-9-]+)\|([^{}]+)\}\}/g;
const LOOSE_BRACES = /\{\{|\}\}/;

/** Parte un texto en trozos comunes y palabras del glosario. Unidos, los trozos dan el texto sin las marcas. */
export function splitTerms(text: string): RichPiece[] {
  const pieces: RichPiece[] = [];
  let cursor = 0;
  for (const match of text.matchAll(MARK)) {
    if (match.index > cursor) pieces.push({ text: text.slice(cursor, match.index) });
    pieces.push({ text: match[2], term: match[1] });
    cursor = match.index + match[0].length;
  }
  if (cursor < text.length) pieces.push({ text: text.slice(cursor) });
  if (pieces.some((piece) => !piece.term && LOOSE_BRACES.test(piece.text))) {
    throw new Error(`Marca de glosario mal escrita en: ${text}`);
  }
  return pieces;
}

/** El texto sin las marcas, para un atributo o para buscar en él. */
export function plainText(text: string): string {
  return splitTerms(text)
    .map((piece) => piece.text)
    .join('');
}
