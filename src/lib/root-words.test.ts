import { describe, expect, it } from 'vitest';
import { checkRequires, traceRoot } from './root-trace';
import { ORIGIN_TEXT, operandsText, PLAIN_TEXT, rattleText, requiresFailure, testText, verdictSummary } from './root-words';

describe('ORIGIN_TEXT', () => {
  it('tiene una explicación para cada origen', () => {
    for (const text of Object.values(ORIGIN_TEXT)) {
      expect(text.es.length).toBeGreaterThan(10);
      expect(text.en.length).toBeGreaterThan(10);
    }
  });
});

describe('requiresFailure', () => {
  it('no dice nada si el requires se cumple', () => {
    expect(requiresFailure(checkRequires(1, -5, 6), 'es')).toBe('');
  });

  it('nombra el cero', () => {
    expect(requiresFailure(checkRequires(0, 2, 1), 'es')).toBe('a es 0');
  });

  it('nombra los que pasan de 2 a la 500, en singular o en plural', () => {
    expect(requiresFailure(checkRequires(1, 1e200, 1), 'es')).toBe('b pasa de 2⁵⁰⁰ sin contar el signo');
    expect(requiresFailure(checkRequires(1e200, 1e200, 1e200), 'es')).toBe('a, b y c pasan de 2⁵⁰⁰ sin contar el signo');
    expect(requiresFailure(checkRequires(1e200, 1, 1e200), 'es')).toBe('a y c pasan de 2⁵⁰⁰ sin contar el signo');
    // Un negativo enorme tampoco es moderado: la especificación compara el número sin su signo.
    expect(requiresFailure(checkRequires(-1e200, 1, 1), 'es')).toBe('a pasa de 2⁵⁰⁰ sin contar el signo');
  });

  it('junta las dos razones', () => {
    expect(requiresFailure(checkRequires(0, 1e200, 1), 'es')).toBe('a es 0, y b pasa de 2⁵⁰⁰ sin contar el signo');
  });
});

describe('los textos del paso a paso', () => {
  const rattle = (a: number, b: number, c: number) => rattleText(a, b, c, traceRoot(a, b, c), 'es');

  it('escribe cada cuenta con sus números', () => {
    const { steps } = traceRoot(1, -5, 6);

    expect(steps.map((step) => operandsText(step, 'es'))).toEqual(['-5 × -5', '4 × 1', '4 × 6', '25 − 24', '√ de 1', '1 − -5', '2 × 1', '6 ÷ 2']);
  });

  it('dice qué responde la pregunta por el discriminante', () => {
    expect(testText(traceRoot(1, -5, 6), 'es')).toBe('no → sigue');
    expect(testText(traceRoot(1, 0, 1), 'es')).toBe('sí → devuelve None');
    expect(testText(traceRoot(1e200, 1e200, 1e200), 'es')).toBe('no: preguntar si un NaN es menor que algo siempre da falso → sigue');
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
    expect(verdictSummary(1, -5, 6, traceRoot(1, -5, 6), 'es')).toBe('root devuelve 3. Estos números cumplen el requires de Rattle.');
    expect(verdictSummary(0, 1, 1, traceRoot(0, 1, 1), 'es')).toMatch(/^root devuelve .+\. Estos números no cumplen el requires de Rattle\.$/);
    expect(verdictSummary(1, 0, 1, traceRoot(1, 0, 1), 'es')).toBe('root devuelve None. Estos números cumplen el requires de Rattle.');
  });
});

describe('los textos del paso a paso en inglés', () => {
  const rattle = (a: number, b: number, c: number) => rattleText(a, b, c, traceRoot(a, b, c), 'en');

  it('nombra lo que no cumple el requires, en singular o en plural', () => {
    expect(requiresFailure(checkRequires(1, -5, 6), 'en')).toBe('');
    expect(requiresFailure(checkRequires(0, 1e200, 1), 'en')).toBe('a is 0, and b is over 2⁵⁰⁰, ignoring the sign');
    expect(requiresFailure(checkRequires(1e200, 1e200, 1e200), 'en')).toBe('a, b and c are over 2⁵⁰⁰, ignoring the sign');
  });

  it('escribe la raíz y la pregunta por el discriminante', () => {
    expect(operandsText(traceRoot(1, -5, 6).steps[4], 'en')).toBe('√ of 1');
    expect(testText(traceRoot(1, 0, 1), 'en')).toBe('yes → returns None');
    expect(testText(traceRoot(1, -5, 6), 'en')).toBe('no → goes on');
    expect(testText(traceRoot(1e200, 1e200, 1e200), 'en')).toMatch(/^no: asking whether a NaN/);
  });

  it('distingue los mismos casos que en español', () => {
    expect(rattle(0, 1, 1)).toMatch(/^They don't meet it: a is 0\. This call can't exist/);
    expect(rattle(1e-300, -1e150, 1)).toMatch(/the result is infinity/);
    expect(rattle(1, 0, 1)).toMatch(/None is what the specification says/);
    expect(rattle(1, 1e9, 1)).toMatch(/0 isn't a root/);
    expect(rattle(1, -5, 6)).toMatch(/^They meet it\. For every input that does/);
  });

  it('resume el resultado en una frase', () => {
    expect(verdictSummary(1, -5, 6, traceRoot(1, -5, 6), 'en')).toBe("root returns 3. These numbers meet Rattle's requires.");
    expect(verdictSummary(0, 1, 1, traceRoot(0, 1, 1), 'en')).toMatch(/These numbers don't meet Rattle's requires\.$/);
  });
});
