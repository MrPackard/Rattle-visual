// Las explicaciones en castellano que comparten el mapa de entradas y el paso a paso.
import { formatFloat } from './floats';
import { checkRequires, outcomeKind, type Origin, type OutcomeKind, type RequiresCheck, type RootTrace, type Step } from './root-trace';

/** Por qué una cuenta dio infinito o NaN. */
export const ORIGIN_TEXT: Record<Origin, string> = {
  'zero-over-zero': 'Divide 0 por 0. Esa cuenta no tiene respuesta: da NaN.',
  'infinity-over-infinity': 'Divide infinito por infinito. Esa cuenta no tiene respuesta: da NaN.',
  'infinity-minus-infinity': 'Resta infinito menos infinito. Esa cuenta no tiene respuesta: da NaN.',
  'infinity-times-zero': 'Multiplica infinito por cero. Esa cuenta no tiene respuesta: da NaN.',
  'sqrt-of-negative': 'Pide la raíz cuadrada de un número negativo: da NaN.',
  'inherits-nan': 'Usa un NaN de un paso anterior, y el NaN se contagia.',
  overflow: 'El resultado se pasa del número más grande que entra en un f64 y queda en infinito.',
  'division-by-zero': 'Divide por cero algo que no es cero: da infinito.',
  'inherits-infinity': 'Usa un infinito de un paso anterior.',
};

function joinNames(names: readonly string[]): string {
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} y ${names[names.length - 1]}`;
}

/** Qué parte del `requires` de root no se cumple, en palabras. Cadena vacía si se cumple todo. */
export function requiresFailure(check: RequiresCheck): string {
  const tooBig = [
    ...(check.moderateA ? [] : ['a']),
    ...(check.moderateB ? [] : ['b']),
    ...(check.moderateC ? [] : ['c']),
  ];
  const reasons = [
    ...(check.nonzeroA ? [] : ['a es 0']),
    ...(tooBig.length === 0 ? [] : [`${joinNames(tooBig)} ${tooBig.length === 1 ? 'pasa' : 'pasan'} de 2⁵⁰⁰ sin contar el signo`]),
  ];
  return reasons.join(', y ');
}

const SYMBOL = { mul: '×', sub: '−', div: '÷', sqrt: '√' } as const;
/** El paso que calcula el discriminante, el que mira la pregunta "¿es negativo?". */
const DISCRIMINANT_STEP = 3;

/** La cuenta de un paso con sus números: "25 − 24" o "√ de 1". */
export function operandsText(step: Step): string {
  const [x, y] = step.operands.map(formatFloat);
  return step.operation === 'sqrt' ? `√ de ${x}` : `${x} ${SYMBOL[step.operation]} ${y}`;
}

/** Qué responde la pregunta "¿el discriminante es negativo?". */
export function testText(trace: RootTrace): string {
  if (trace.isNegative) return 'sí → devuelve None';
  const isNan = Number.isNaN(trace.steps[DISCRIMINANT_STEP].value);
  return isNan ? 'no: preguntar si un NaN es menor que algo siempre da falso → sigue' : 'no → sigue';
}

/** Qué devuelven TypeScript y Rust, en palabras. */
export const PLAIN_TEXT: Record<OutcomeKind, string> = {
  number: 'TypeScript y Rust devuelven ese mismo número.',
  none: 'El discriminante es negativo, así que no hay raíz real. En Rust es None y en TypeScript, undefined.',
  infinite: 'TypeScript devuelve infinito y Rust Some(infinito), sin error ni advertencia.',
  nan: 'TypeScript devuelve NaN y Rust Some(NaN), sin error ni advertencia.',
};

/** Qué dice el contrato de Rattle de esta llamada. No corre Rattle: sale de leer el requires y el ensures de root. */
export function rattleText(a: number, b: number, c: number, trace: RootTrace): string {
  const check = checkRequires(a, b, c);
  if (!check.holds) {
    return `No lo cumple: ${requiresFailure(check)}. En un programa verificado esta llamada no puede existir, porque quien llama tiene que demostrar el requires.`;
  }
  const kind = outcomeKind(trace.result);
  if (kind === 'infinite') return 'Lo cumple, y el resultado es infinito. El contrato se cumple igual: prohíbe NaN, no infinito.';
  if (kind === 'none') return 'Lo cumple. None es lo que dice la especificación cuando el discriminante es negativo.';
  if (trace.result.kind === 'some' && trace.result.value === 0 && c !== 0) {
    return 'Lo cumple, pero 0 no es una raíz: con x = 0 la ecuación da c. El contrato promete la fórmula con cada paso redondeado, no la raíz exacta.';
  }
  return 'Lo cumple. Para todas las entradas que lo cumplen está demostrado que el resultado no es NaN.';
}

/** El resultado en una frase, para anunciarlo a un lector de pantalla. */
export function verdictSummary(a: number, b: number, c: number, trace: RootTrace): string {
  const result = trace.result.kind === 'some' ? formatFloat(trace.result.value) : 'None';
  const requires = checkRequires(a, b, c).holds ? 'Estos números cumplen' : 'Estos números no cumplen';
  return `root devuelve ${result}. ${requires} el requires de Rattle.`;
}
