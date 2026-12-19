import { describe, expect, it } from 'vitest';
import * as fc from 'fast-check';
import { root } from '../../examples/ts/raiz';
import { checkRequires, firstBreak, HUGE, outcomeKind, traceRoot } from './root-trace';

const resultOf = (a: number, b: number, c: number) => {
  const { result } = traceRoot(a, b, c);
  return result.kind === 'none' ? undefined : result.value;
};

describe('traceRoot', () => {
  it('da siempre lo mismo que root, también con valores extremos', () => {
    const anyFloat = fc.double();
    fc.assert(
      fc.property(anyFloat, anyFloat, anyFloat, (a, b, c) => Object.is(resultOf(a, b, c), root(a, b, c))),
      { numRuns: 2000, seed: 7 },
    );
  });

  it('el caso feliz no tiene ningún paso roto', () => {
    const trace = traceRoot(1, -5, 6);
    expect(trace.steps.map((s) => s.value)).toEqual([25, 4, 24, 1, 1, 6, 2, 3]);
    expect(trace.steps.every((s) => s.origin === null)).toBe(true);
    expect(trace.result).toEqual({ kind: 'some', value: 3 });
  });

  it('con discriminante negativo corta antes de la raíz', () => {
    const trace = traceRoot(1, 0, 1);
    expect(trace.isNegative).toBe(true);
    expect(trace.steps.map((s) => s.id)).toEqual(['square', 'fourA', 'fourAC', 'discriminant']);
    expect(trace.result).toEqual({ kind: 'none' });
  });

  it('con a = 0 el NaN nace en la división: 0 sobre 0', () => {
    const born = firstBreak(traceRoot(0, 2, 1), 'nan');
    expect(born?.id).toBe('quotient');
    expect(born?.origin).toBe('zero-over-zero');
  });

  it('con a = 0 y b negativo da infinito por dividir por cero', () => {
    const trace = traceRoot(0, -2, 1);
    expect(firstBreak(trace, 'nan')).toBeUndefined();
    expect(firstBreak(trace, 'infinite')?.origin).toBe('division-by-zero');
    expect(outcomeKind(trace.result)).toBe('infinite');
  });

  it('con números enormes el NaN nace en la resta: infinito menos infinito', () => {
    const trace = traceRoot(1e200, 1e200, 1e200);
    expect(firstBreak(trace, 'infinite')?.id).toBe('square');
    expect(firstBreak(trace, 'infinite')?.origin).toBe('overflow');
    expect(firstBreak(trace, 'nan')?.id).toBe('discriminant');
    expect(firstBreak(trace, 'nan')?.origin).toBe('infinity-minus-infinity');
    // NaN < 0 es falso: el test no lo frena y los pasos siguientes lo arrastran.
    expect(trace.isNegative).toBe(false);
    expect(trace.steps.at(-1)?.origin).toBe('inherits-nan');
  });

  it('el contraejemplo de fast-check da NaN por infinito por cero', () => {
    const born = firstBreak(traceRoot(-4.49423283715579e307, 0, 0), 'nan');
    expect(born?.id).toBe('fourAC');
    expect(born?.origin).toBe('infinity-times-zero');
  });

  it('infinito sobre infinito también da NaN', () => {
    const born = firstBreak(traceRoot(-1e308, 0, 1), 'nan');
    expect(born?.id).toBe('quotient');
    expect(born?.origin).toBe('infinity-over-infinity');
  });
});

describe('checkRequires', () => {
  it('acepta coeficientes moderados con a distinto de cero', () => {
    expect(checkRequires(1, -5, 6).holds).toBe(true);
    expect(checkRequires(HUGE, -HUGE, HUGE).holds).toBe(true);
  });

  it('rechaza a = 0, también el cero negativo', () => {
    expect(checkRequires(0, 2, 1)).toMatchObject({ nonzeroA: false, holds: false });
    expect(checkRequires(-0, 2, 1).holds).toBe(false);
  });

  it('rechaza lo que pasa de 2 a la 500', () => {
    expect(HUGE).toBe(3.273390607896142e150);
    expect(checkRequires(1e200, 1, 1)).toMatchObject({ moderateA: false, holds: false });
    expect(checkRequires(1, 1e200, 1)).toMatchObject({ moderateB: false, holds: false });
    expect(checkRequires(1, 1, -1e200)).toMatchObject({ moderateC: false, holds: false });
  });

  // Lo que el contrato demuestra para todas las entradas, acá apenas testeado:
  // si se cumple el requires, el resultado no es NaN.
  it('con el requires cumplido, mil entradas al azar no dan NaN', () => {
    const moderate = fc.double({ min: -HUGE, max: HUGE, noNaN: true });
    fc.assert(
      fc.property(moderate, moderate, moderate, (a, b, c) => {
        fc.pre(checkRequires(a, b, c).holds);
        return outcomeKind(traceRoot(a, b, c).result) !== 'nan';
      }),
      { numRuns: 1000, seed: 7 },
    );
  });

  it('dentro del contrato puede salir infinito: no lo prohíbe', () => {
    expect(checkRequires(1e-300, -1e150, 1).holds).toBe(true);
    expect(resultOf(1e-300, -1e150, 1)).toBe(Infinity);
  });

  it('dentro del contrato puede salir un número lejos de la raíz real', () => {
    expect(checkRequires(1, 1e9, 1).holds).toBe(true);
    expect(resultOf(1, 1e9, 1)).toBe(0);
  });
});
