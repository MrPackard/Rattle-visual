import { describe, expect, it } from 'vitest';
import * as fc from 'fast-check';
import { root } from './raiz';

describe('raíz cuadrática en TypeScript', () => {
  it('el caso feliz pasa: x² - 5x + 6 tiene raíz 3', () => {
    expect(root(1, -5, 6)).toBe(3);
  });

  it('sin raíz real devuelve undefined', () => {
    expect(root(1, 0, 1)).toBeUndefined();
  });

  it('con a = 0 devuelve NaN, sin error', () => {
    expect(root(0, 2, 1)).toBeNaN();
  });

  it('con a = 0 puede devolver Infinity', () => {
    expect(root(0, -2, 1)).toBe(Infinity);
  });

  it('con números enormes devuelve NaN, porque ∞ - ∞ es NaN', () => {
    expect(root(1e200, 1e200, 1e200)).toBeNaN();
  });

  it('el contraejemplo de fast-check devuelve NaN: 4·a se va a -∞, y -∞ · 0 es NaN', () => {
    expect(root(-4.49423283715579e307, 0, 0)).toBeNaN();
  });

  // Los dos casos que siguen cumplen el requires de Rattle: a, b y c no pasan de 2^500 y a no es 0.
  it('con un a diminuto y un b grande devuelve Infinity, que no es NaN', () => {
    expect(root(1e-300, -1e150, 1)).toBe(Infinity);
  });

  it('con b enorme frente a a y c devuelve 0, que no es una raíz', () => {
    expect(root(1, 1e9, 1)).toBe(0);
  });

  // Un test por propiedades prueba cientos de entradas al azar. Acá le pedimos
  // "nunca devuelve NaN" y esperamos que encuentre un contraejemplo.
  it('un test por propiedades encuentra un contraejemplo', async () => {
    const finite = fc.double({ noNaN: true, noDefaultInfinity: true });
    const nuncaNaN = fc.property(finite, finite, finite, (a, b, c) => !Number.isNaN(root(a, b, c)));
    // Con esta semilla falla al quinto intento, en un valor extremo (fast-check los
    // prueba a propósito), y lo simplifica hasta [-4.49423283715579e307, 0, 0]:
    // 4·a se va a -∞, y -∞ · 0 es NaN.
    await expect(fc.assert(nuncaNaN, { seed: 42 })).rejects.toThrow(
      /failed after 5 tests[\s\S]*Counterexample: \[-4\.49423283715579e\+307,0,0\]/,
    );
  });
});
