import { describe, expect, it } from 'vitest';
import { checkRequires, traceRoot } from './root-trace';
import { ORIGIN_TEXT, operandsText, PLAIN_TEXT, rattleText, requiresFailure, testText, verdictSummary } from './root-words';

describe('ORIGIN_TEXT', () => {
  it('tiene una explicación para cada origen', () => {
    for (const text of Object.values(ORIGIN_TEXT)) expect(text.length).toBeGreaterThan(10);
  });
});

describe('requiresFailure', () => {
  it('no dice nada si el requires se cumple', () => {
    expect(requiresFailure(checkRequires(1, -5, 6))).toBe('');
  });

  it('nombra el cero', () => {
    expect(requiresFailure(checkRequires(0, 2, 1))).toBe('a es 0');
  });

  it('nombra los que pasan de 2 a la 500, en singular o en plural', () => {
    expect(requiresFailure(checkRequires(1, 1e200, 1))).toBe('b pasa de 2⁵⁰⁰ sin contar el signo');
    expect(requiresFailure(checkRequires(1e200, 1e200, 1e200))).toBe('a, b y c pasan de 2⁵⁰⁰ sin contar el signo');
    expect(requiresFailure(checkRequires(1e200, 1, 1e200))).toBe('a y c pasan de 2⁵⁰⁰ sin contar el signo');
    // Un negativo enorme tampoco es moderado: la especificación compara el número sin su signo.
    expect(requiresFailure(checkRequires(-1e200, 1, 1))).toBe('a pasa de 2⁵⁰⁰ sin contar el signo');
  });

  it('junta las dos razones', () => {
    expect(requiresFailure(checkRequires(0, 1e200, 1))).toBe('a es 0, y b pasa de 2⁵⁰⁰ sin contar el signo');
  });
});

describe('los textos del paso a paso', () => {
  const rattle = (a: number, b: number, c: number) => rattleText(a, b, c, traceRoot(a, b, c));

  it('escribe cada cuenta con sus números', () => {
    const { steps } = traceRoot(1, -5, 6);

    expect(steps.map(operandsText)).toEqual(['-5 × -5', '4 × 1', '4 × 6', '25 − 24', '√ de 1', '1 − -5', '2 × 1', '6 ÷ 2']);
  });

  it('dice qué responde la pregunta por el discriminante', () => {
    expect(testText(traceRoot(1, -5, 6))).toBe('no → sigue');
    expect(testText(traceRoot(1, 0, 1))).toBe('sí → devuelve None');
    expect(testText(traceRoot(1e200, 1e200, 1e200))).toBe('no: preguntar si un NaN es menor que algo siempre da falso → sigue');
  });

  it('tiene una frase para cada tipo de resultado', () => {
    expect(Object.keys(PLAIN_TEXT).sort()).toEqual(['infinite', 'nan', 'none', 'number']);
  });

  it('si el requires no se cumple, dice por qué', () => {
    expect(rattle(0, 1, 1)).toMatch(/^No lo cumple: a es 0\. En un programa verificado esta llamada no puede existir/);
    expect(rattle(1e200, 1e200, 1e200)).toMatch(/^No lo cumple: a, b y c pasan de 2⁵⁰⁰ sin contar el signo\./);
  });

  it('si se cumple, distingue infinito, None, el cero que no es raíz y el caso común', () => {
    expect(rattle(1e-300, -1e150, 1)).toMatch(/^Lo cumple, y el resultado es infinito\./);
    expect(rattle(1, 0, 1)).toMatch(/^Lo cumple\. None es lo que dice la especificación/);
    expect(rattle(1, 1e9, 1)).toMatch(/^Lo cumple, pero 0 no es una raíz/);
    expect(rattle(1, 0, 0)).toMatch(/^Lo cumple\. Para todas las entradas que lo cumplen/);
    expect(rattle(1, -5, 6)).toMatch(/^Lo cumple\. Para todas las entradas que lo cumplen/);
  });

  it('resume el resultado en una frase', () => {
    expect(verdictSummary(1, -5, 6, traceRoot(1, -5, 6))).toBe('root devuelve 3. Estos números cumplen el requires de Rattle.');
    expect(verdictSummary(0, 1, 1, traceRoot(0, 1, 1))).toMatch(/^root devuelve .+\. Estos números no cumplen el requires de Rattle\.$/);
    expect(verdictSummary(1, 0, 1, traceRoot(1, 0, 1))).toBe('root devuelve None. Estos números cumplen el requires de Rattle.');
  });
});
