// Las 12 metas de `root`: lo que el compilador de Rattle pide demostrar para esa
// función. Los nombres son los campos del registro `root` de proofs/Root.antt, y un
// test controla que coincidan con el fragmento registrado. A qué parte del código
// corresponde cada una sale de las reglas de nombres del compilador
// (compiler/proving/derivation/README.md) y de qué lema usa cada campo.
import type { Localized } from '../lib/locale';
import type { MarkSpec } from '../lib/marks';

/** Un dato que la demostración del repo usa para cerrar una meta. */
export type Fact =
  | 'moderate-a'
  | 'moderate-b'
  | 'moderate-c'
  | 'nonzero-a'
  | 'test-true'
  | 'test-false'
  | 'sqrt-ensures'
  | 'discriminant-is'
  | 'range-a';

export const FACT_LABELS: Record<Fact, Localized> = {
  'moderate-a': { es: 'a es moderado', en: 'a is moderate' },
  'moderate-b': { es: 'b es moderado', en: 'b is moderate' },
  'moderate-c': { es: 'c es moderado', en: 'c is moderate' },
  'nonzero-a': { es: 'a no es cero', en: 'a is not zero' },
  'test-true': { es: 'el if dio verdadero', en: 'the if was true' },
  'test-false': { es: 'el if dio falso', en: 'the if was false' },
  'sqrt-ensures': { es: 'lo que garantiza sqrt', en: 'what sqrt guarantees' },
  // Dos datos que anota el compilador sin que nadie los pida: el paso que calcula
  // discriminant (known.discriminant.is) y el rango del tipo de a (known.ranges.a.0).
  'discriminant-is': { es: 'cómo se calculó discriminant', en: 'how discriminant was computed' },
  'range-a': { es: 'a entra en un f64', en: 'a fits in an f64' },
};

/** Por qué existe la meta. */
export type GoalKind = 'float-op' | 'call-requires' | 'returns';

export interface Goal {
  /** El nombre oficial: un campo del registro `root` en proofs/Root.antt. */
  name: string;
  /** La parte del código que la genera (ver BODY_MARKS). */
  mark: string;
  kind: GoalKind;
  /** Cómo se la nombra en la lista: la parte del código, en pocas palabras. */
  short: Localized;
  /** Lo que hay que demostrar, en palabras. */
  claim: Localized;
  uses: readonly Fact[];
  /** Líneas del campo dentro del fragmento registrado `quadratic-proof-root`. */
  lines: readonly [number, number];
  /** El lema de proofs/NoNan.antt que usa el campo, con sus líneas en ese archivo. */
  lemma?: { name: string; lines: readonly [number, number] };
}

/** Las líneas 7 a 13 del fragmento `quadratic-root`: el cuerpo de la función. */
export const BODY_LINES = [7, 13] as const;

/** Las partes del cuerpo que generan metas. Las líneas cuentan dentro del cuerpo. */
export const BODY_MARKS: readonly MarkSpec[] = [
  { id: 'square', line: 2, text: 'b * b' },
  { id: 'difference', line: 2, text: '-' },
  { id: 'four-a', line: 2, text: '4.0 * a' },
  { id: 'four-a-c', line: 2, text: '* c' },
  { id: 'return-none', line: 4, text: 'return None' },
  { id: 'return-some', line: 6, text: 'Some' },
  { id: 'sqrt', line: 6, text: '.sqrt()' },
  { id: 'less-b', line: 6, text: '- b' },
  { id: 'quotient', line: 6, text: '/' },
  { id: 'two-a', line: 6, text: '2.0 * a' },
];

/** Un trozo de código, que se escribe igual en los dos idiomas. */
const sameText = (code: string): Localized => ({ es: code, en: code });

const ALL_MODERATE = ['moderate-a', 'moderate-b', 'moderate-c'] as const;

export const GOALS: readonly Goal[] = [
  {
    name: 'not_nan_mul-discriminant',
    mark: 'square',
    kind: 'float-op',
    short: sameText('b * b'),
    claim: { es: 'b * b no da NaN.', en: "b * b doesn't give NaN." },
    uses: ['moderate-b'],
    lines: [3, 3],
    lemma: { name: 'square', lines: [115, 116] },
  },
  {
    name: 'not_nan_mul-discriminant-2',
    mark: 'four-a',
    kind: 'float-op',
    short: sameText('4.0 * a'),
    claim: { es: '4.0 * a no da NaN.', en: "4.0 * a doesn't give NaN." },
    uses: ['moderate-a'],
    lines: [4, 4],
    lemma: { name: 'four_a', lines: [122, 123] },
  },
  {
    name: 'not_nan_mul-discriminant-3',
    mark: 'four-a-c',
    kind: 'float-op',
    short: sameText('* c'),
    claim: { es: 'Multiplicar ese resultado por c no da NaN.', en: "Multiplying that result by c doesn't give NaN." },
    uses: ['moderate-a', 'moderate-c'],
    lines: [5, 5],
    lemma: { name: 'four_a_c', lines: [129, 130] },
  },
  {
    name: 'not_nan_sub-discriminant',
    mark: 'difference',
    kind: 'float-op',
    short: { es: 'la resta', en: 'the subtraction' },
    claim: { es: 'La resta que arma el discriminante no da NaN.', en: "The subtraction that forms the discriminant doesn't give NaN." },
    uses: ALL_MODERATE,
    lines: [6, 6],
    lemma: { name: 'difference', lines: [132, 135] },
  },
  {
    name: 'returns-then-discriminant-lt0',
    mark: 'return-none',
    kind: 'returns',
    short: { es: 'return None, cláusula value', en: 'return None, value clause' },
    claim: { es: 'Devolver None cumple la cláusula value: con el discriminante negativo, la especificación también da none.', en: 'Returning None meets the value clause: with a negative discriminant, the specification gives none too.' },
    uses: ['test-true', 'discriminant-is'],
    lines: [7, 9],
  },
  {
    name: 'returns-then-discriminant-lt0-clause-not_nan',
    mark: 'return-none',
    kind: 'returns',
    short: { es: 'return None, cláusula not_nan', en: 'return None, not_nan clause' },
    claim: { es: 'Devolver None cumple la cláusula not_nan: con none no hay nada que probar.', en: 'Returning None meets the not_nan clause: with none, there is nothing to prove.' },
    uses: [],
    lines: [10, 10],
  },
  {
    name: 'sqrt-requires',
    mark: 'sqrt',
    kind: 'call-requires',
    short: sameText('.sqrt()'),
    claim: { es: 'Se cumple el requires de sqrt: la raíz del discriminante no da NaN.', en: "sqrt's requires holds: the square root of the discriminant doesn't give NaN." },
    uses: [...ALL_MODERATE, 'test-false', 'discriminant-is'],
    lines: [11, 13],
    lemma: { name: 'square_root', lines: [156, 160] },
  },
  {
    name: 'not_nan_sub-result',
    mark: 'less-b',
    kind: 'float-op',
    short: sameText('- b'),
    claim: { es: 'Restarle b a la raíz no da NaN.', en: "Subtracting b from the square root doesn't give NaN." },
    uses: [...ALL_MODERATE, 'test-false', 'sqrt-ensures', 'discriminant-is'],
    lines: [14, 16],
    lemma: { name: 'less_b', lines: [162, 165] },
  },
  {
    name: 'not_nan_mul-result',
    mark: 'two-a',
    kind: 'float-op',
    short: sameText('2.0 * a'),
    claim: { es: '2.0 * a no da NaN.', en: "2.0 * a doesn't give NaN." },
    uses: ['moderate-a'],
    lines: [17, 17],
    lemma: { name: 'two_a', lines: [141, 142] },
  },
  {
    name: 'not_nan_div-result',
    mark: 'quotient',
    kind: 'float-op',
    short: { es: 'la división', en: 'the division' },
    claim: { es: 'La división no da NaN.', en: "The division doesn't give NaN." },
    uses: [...ALL_MODERATE, 'nonzero-a', 'test-false', 'sqrt-ensures', 'discriminant-is', 'range-a'],
    lines: [18, 21],
    lemma: { name: 'quotient', lines: [167, 170] },
  },
  {
    name: 'returns',
    mark: 'return-some',
    kind: 'returns',
    short: { es: 'Some(…), cláusula value', en: 'Some(…), value clause' },
    claim: { es: 'Devolver Some(…) cumple la cláusula value: lo calculado es la fórmula de la especificación.', en: 'Returning Some(…) meets the value clause: what was computed is the formula from the specification.' },
    uses: ['test-false', 'sqrt-ensures', 'discriminant-is'],
    lines: [22, 25],
  },
  {
    name: 'returns-clause-not_nan',
    mark: 'return-some',
    kind: 'returns',
    short: { es: 'Some(…), cláusula not_nan', en: 'Some(…), not_nan clause' },
    claim: { es: 'Devolver Some(…) cumple la cláusula not_nan: el cociente no es NaN.', en: "Returning Some(…) meets the not_nan clause: the quotient isn't NaN." },
    uses: [...ALL_MODERATE, 'nonzero-a', 'test-false', 'sqrt-ensures', 'discriminant-is', 'range-a'],
    lines: [26, 29],
    lemma: { name: 'quotient', lines: [167, 170] },
  },
];

/** Los números (desde 1) de las metas que usan un dato. */
export function goalsUsing(fact: Fact): number[] {
  return GOALS.flatMap((goal, index) => (goal.uses.includes(fact) ? [index + 1] : []));
}
