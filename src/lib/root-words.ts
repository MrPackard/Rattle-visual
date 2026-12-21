// Las explicaciones que comparten el mapa de entradas y el paso a paso, en los dos idiomas.
import { formatFloat } from './floats';
import { translator, type Locale, type Localized } from './locale';
import { checkRequires, outcomeKind, type Origin, type OutcomeKind, type RequiresCheck, type RootTrace, type Step } from './root-trace';

/** Por qué una cuenta dio infinito o NaN. */
export const ORIGIN_TEXT: Record<Origin, Localized> = {
  'zero-over-zero': {
    es: 'Divide 0 por 0. Esa cuenta no tiene respuesta: da NaN.',
    en: 'It divides 0 by 0. That has no answer, so it gives NaN.',
  },
  'infinity-over-infinity': {
    es: 'Divide infinito por infinito. Esa cuenta no tiene respuesta: da NaN.',
    en: 'It divides infinity by infinity. That has no answer, so it gives NaN.',
  },
  'infinity-minus-infinity': {
    es: 'Resta infinito menos infinito. Esa cuenta no tiene respuesta: da NaN.',
    en: 'It subtracts infinity from infinity. That has no answer, so it gives NaN.',
  },
  'infinity-times-zero': {
    es: 'Multiplica infinito por cero. Esa cuenta no tiene respuesta: da NaN.',
    en: 'It multiplies infinity by zero. That has no answer, so it gives NaN.',
  },
  'sqrt-of-negative': {
    es: 'Pide la raíz cuadrada de un número negativo: da NaN.',
    en: 'It takes the square root of a negative number, which gives NaN.',
  },
  'inherits-nan': {
    es: 'Usa un NaN de un paso anterior, y el NaN se contagia.',
    en: 'It uses a NaN from an earlier step, and NaN spreads.',
  },
  overflow: {
    es: 'El resultado se pasa del número más grande que entra en un f64 y queda en infinito.',
    en: 'The result is larger than the largest number an f64 can hold, so it becomes infinity.',
  },
  'division-by-zero': {
    es: 'Divide por cero algo que no es cero: da infinito.',
    en: 'It divides something other than zero by zero, which gives infinity.',
  },
  'inherits-infinity': {
    es: 'Usa un infinito de un paso anterior.',
    en: 'It uses an infinity from an earlier step.',
  },
};

function joinNames(names: readonly string[], locale: Locale): string {
  if (names.length <= 1) return names.join('');
  return `${names.slice(0, -1).join(', ')} ${translator(locale)('y', 'and')} ${names[names.length - 1]}`;
}

/** Qué parte del `requires` de root no se cumple, en palabras. Cadena vacía si se cumple todo. */
export function requiresFailure(check: RequiresCheck, locale: Locale): string {
  const t = translator(locale);
  const tooBig = [
    ...(check.moderateA ? [] : ['a']),
    ...(check.moderateB ? [] : ['b']),
    ...(check.moderateC ? [] : ['c']),
  ];
  const names = joinNames(tooBig, locale);
  const isOne = tooBig.length === 1;
  const tooBigText = t(
    `${names} ${isOne ? 'pasa' : 'pasan'} de 2⁵⁰⁰ sin contar el signo`,
    `${names} ${isOne ? 'is' : 'are'} over 2⁵⁰⁰, ignoring the sign`,
  );
  const reasons = [...(check.nonzeroA ? [] : [t('a es 0', 'a is 0')]), ...(tooBig.length === 0 ? [] : [tooBigText])];
  return reasons.join(t(', y ', ', and '));
}

const SYMBOL = { mul: '×', sub: '−', div: '÷', sqrt: '√' } as const;
/** El paso que calcula el discriminante, el que mira la pregunta "¿es negativo?". */
const DISCRIMINANT_STEP = 3;

/** La cuenta de un paso con sus números: "25 − 24" o "√ de 1". */
export function operandsText(step: Step, locale: Locale): string {
  const [x, y] = step.operands.map(formatFloat);
  return step.operation === 'sqrt' ? `√ ${translator(locale)('de', 'of')} ${x}` : `${x} ${SYMBOL[step.operation]} ${y}`;
}

/** Qué responde la pregunta "¿el discriminante es negativo?". */
export function testText(trace: RootTrace, locale: Locale): string {
  const t = translator(locale);
  if (trace.isNegative) return t('sí → devuelve None', 'yes → returns None');
  const isNan = Number.isNaN(trace.steps[DISCRIMINANT_STEP].value);
  if (!isNan) return t('no → sigue', 'no → goes on');
  return t(
    'no: preguntar si un NaN es menor que algo siempre da falso → sigue',
    'no: asking whether a NaN is less than anything is always false → goes on',
  );
}

/** Qué devuelven TypeScript y Rust, en palabras. */
export const PLAIN_TEXT: Record<OutcomeKind, Localized> = {
  number: { es: 'TypeScript y Rust devuelven ese mismo número.', en: 'TypeScript and Rust both return that number.' },
  none: {
    es: 'El discriminante es negativo, así que no hay raíz real. En Rust es None y en TypeScript, undefined.',
    en: 'The discriminant is negative, so there is no real root. That is None in Rust and undefined in TypeScript.',
  },
  infinite: {
    es: 'TypeScript devuelve infinito y Rust Some(infinito), sin error ni advertencia.',
    en: 'TypeScript returns infinity and Rust returns Some(infinity), with no error or warning.',
  },
  nan: {
    es: 'TypeScript devuelve NaN y Rust Some(NaN), sin error ni advertencia.',
    en: 'TypeScript returns NaN and Rust returns Some(NaN), with no error or warning.',
  },
};

/** Qué dice el contrato de Rattle de esta llamada. No corre Rattle: sale de leer el requires y el ensures de root. */
export function rattleText(a: number, b: number, c: number, trace: RootTrace, locale: Locale): string {
  const t = translator(locale);
  const check = checkRequires(a, b, c);
  if (!check.holds) {
    const reason = requiresFailure(check, locale);
    return t(
      `No lo cumple: ${reason}. En un programa verificado esta llamada no puede existir, porque quien llama tiene que demostrar el requires.`,
      `They don't meet it: ${reason}. This call can't exist in a verified program, because the caller has to prove the requires.`,
    );
  }
  const kind = outcomeKind(trace.result);
  if (kind === 'infinite') {
    return t(
      'Lo cumple, y el resultado es infinito. El contrato se cumple igual: prohíbe NaN, no infinito.',
      'They meet it, and the result is infinity. The contract still holds: it rules out NaN, not infinity.',
    );
  }
  if (kind === 'none') {
    return t(
      'Lo cumple. None es lo que dice la especificación cuando el discriminante es negativo.',
      'They meet it. None is what the specification says when the discriminant is negative.',
    );
  }
  if (trace.result.kind === 'some' && trace.result.value === 0 && c !== 0) {
    return t(
      'Lo cumple, pero 0 no es una raíz: con x = 0 la ecuación da c. El contrato promete la fórmula con cada paso redondeado, no la raíz exacta.',
      "They meet it, but 0 isn't a root: with x = 0 the equation gives c. The contract promises the formula with each step rounded, not the exact root.",
    );
  }
  return t(
    'Lo cumple. Para todas las entradas que lo cumplen está demostrado que el resultado no es NaN.',
    "They meet it. For every input that does, it is proven that the result isn't NaN.",
  );
}

/** El resultado en una frase, para anunciarlo a un lector de pantalla. */
export function verdictSummary(a: number, b: number, c: number, trace: RootTrace, locale: Locale): string {
  const t = translator(locale);
  const result = trace.result.kind === 'some' ? formatFloat(trace.result.value) : 'None';
  const holds = checkRequires(a, b, c).holds;
  return t(
    `root devuelve ${result}. Estos números ${holds ? 'cumplen' : 'no cumplen'} el requires de Rattle.`,
    `root returns ${result}. These numbers ${holds ? 'meet' : "don't meet"} Rattle's requires.`,
  );
}
