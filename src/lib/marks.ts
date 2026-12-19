// Marca partes de un fragmento de código sin tocar su texto: cada marca nombra
// una línea y un trozo de esa línea. Si el trozo no está, falla al compilar el
// sitio, así una marca nunca apunta a código que cambió.

export interface MarkSpec {
  id: string;
  /** Línea del fragmento, contando desde 1. */
  line: number;
  text: string;
  /** Cuál de las apariciones del texto en la línea, contando desde 1. */
  occurrence?: number;
}

export interface Segment {
  text: string;
  mark?: string;
}

interface Range {
  id: string;
  start: number;
  end: number;
}

function findOccurrence(line: string, text: string, occurrence: number): number {
  let at = -1;
  for (let i = 0; i < occurrence; i++) {
    at = line.indexOf(text, at + 1);
    if (at < 0) return -1;
  }
  return at;
}

function toRange(line: string, lineNumber: number, mark: MarkSpec): Range {
  if (mark.text === '') throw new Error(`La marca "${mark.id}" no tiene texto`);
  const start = findOccurrence(line, mark.text, mark.occurrence ?? 1);
  if (start < 0) throw new Error(`La marca "${mark.id}" no encuentra "${mark.text}" en la línea ${lineNumber}`);
  return { id: mark.id, start, end: start + mark.text.length };
}

function segmentLine(line: string, lineNumber: number, marks: readonly MarkSpec[]): Segment[] {
  const ranges = marks.map((mark) => toRange(line, lineNumber, mark)).sort((x, y) => x.start - y.start);
  const segments: Segment[] = [];
  let cursor = 0;
  for (const range of ranges) {
    if (range.start < cursor) throw new Error(`La marca "${range.id}" se pisa con otra en la línea ${lineNumber}`);
    if (range.start > cursor) segments.push({ text: line.slice(cursor, range.start) });
    segments.push({ text: line.slice(range.start, range.end), mark: range.id });
    cursor = range.end;
  }
  if (cursor < line.length || segments.length === 0) segments.push({ text: line.slice(cursor) });
  return segments;
}

/** Las líneas de un fragmento, sin el salto final. Un checkout de Windows puede traerlas con \r\n. */
function toLines(code: string): string[] {
  return code.replace(/\r\n/g, '\n').replace(/\n$/, '').split('\n');
}

/** Parte cada línea del código en trozos con y sin marca. Unidos, los trozos dan el texto original. */
export function segmentLines(code: string, marks: readonly MarkSpec[]): Segment[][] {
  const lines = toLines(code);
  const outOfRange = marks.find((mark) => mark.line < 1 || mark.line > lines.length);
  if (outOfRange) throw new Error(`La marca "${outOfRange.id}" apunta a la línea ${outOfRange.line}, que no existe`);
  return lines.map((line, index) =>
    segmentLine(
      line,
      index + 1,
      marks.filter((mark) => mark.line === index + 1),
    ),
  );
}

/** Las líneas `from` a `to` de un fragmento, contando desde 1, sin tocar su texto. */
export function sliceLines(code: string, from: number, to: number): string {
  const lines = toLines(code);
  if (from < 1 || to > lines.length || from > to) {
    throw new Error(`No hay líneas ${from} a ${to} en un fragmento de ${lines.length}`);
  }
  return lines.slice(from - 1, to).join('\n');
}
