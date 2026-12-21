import { describe, expect, it } from 'vitest';
import { AXIS, dotLabel, gridTarget, mapCells, summarize } from './input-map';

const cells = mapCells();
const coarse = cells.filter((c) => c.coarse);

describe('el mapa de entradas', () => {
  it('tiene 19 valores por eje, simétricos alrededor del cero', () => {
    expect(AXIS).toHaveLength(19);
    expect(AXIS[0].value).toBe(-1e308);
    expect(AXIS[9].value).toBe(0);
    expect(AXIS[18].value).toBe(1e308);
    expect(AXIS.every((v, i) => v.value === -AXIS[18 - i].value || v.value === 0)).toBe(true);
  });

  it('arma 361 casillas, y 121 en la grilla reducida', () => {
    expect(cells).toHaveLength(361);
    expect(coarse).toHaveLength(121);
  });

  // Lo que la página afirma al pasar a "Demostración".
  it('ninguna casilla que cumple el requires da NaN', () => {
    expect(summarize(cells).nanInContract).toBe(0);
    expect(summarize(coarse).nanInContract).toBe(0);
  });

  it('todas las casillas con NaN quedan fuera del requires', () => {
    expect(cells.filter((c) => c.outcome === 'nan').every((c) => !c.inContract)).toBe(true);
  });

  it('dentro del requires hay casillas que dan infinito', () => {
    expect(summarize(cells).infiniteInContract).toBeGreaterThan(0);
    expect(summarize(coarse).infiniteInContract).toBeGreaterThan(0);
  });

  it('el requires deja afuera entradas que no fallan', () => {
    expect(summarize(cells).fineOutsideContract).toBeGreaterThan(0);
    expect(summarize(coarse).fineOutsideContract).toBeGreaterThan(0);
  });

  // Los números que cita el texto de la página.
  it('los totales coinciden con los que muestra la página', () => {
    expect(summarize(cells)).toEqual({
      total: 361,
      nan: 29,
      inContract: 210,
      nanInContract: 0,
      infiniteInContract: 6,
      fineOutsideContract: 45,
    });
    expect(summarize(coarse)).toEqual({
      total: 121,
      nan: 17,
      inContract: 72,
      nanInContract: 0,
      infiniteInContract: 2,
      fineOutsideContract: 9,
    });
  });

  it('la columna de a = -10^308 da NaN con cualquier b', () => {
    expect(cells.filter((c) => c.a === -1e308).every((c) => c.outcome === 'nan')).toBe(true);
  });

  it('con a = 0 nunca sale un número: es NaN o infinito', () => {
    const column = cells.filter((c) => c.a === 0);
    expect(column.every((c) => c.outcome === 'nan' || c.outcome === 'infinite')).toBe(true);
    expect(column.some((c) => c.outcome === 'nan')).toBe(true);
    expect(column.some((c) => c.outcome === 'infinite')).toBe(true);
  });
});

describe('dotLabel', () => {
  const nanOutside = cells.find((c) => c.outcome === 'nan' && !c.inContract)!;
  const infiniteInside = cells.find((c) => c.outcome === 'infinite' && c.inContract)!;
  const plain = { a: 1, b: 0, outcome: 'none', inContract: true } as const;

  it('un punto sin probar no adelanta qué devuelve', () => {
    expect(dotLabel(nanOutside, 'untested', 'es')).toMatch(/^a = .+, b = .+: sin probar$/);
    expect(dotLabel(nanOutside, 'untested', 'es')).not.toContain('NaN');
  });

  it('un punto probado dice qué devuelve', () => {
    expect(dotLabel(nanOutside, 'tested', 'es')).toMatch(/: probado, devuelve NaN$/);
    expect(dotLabel(plain, 'tested', 'es')).toBe('a = 1, b = 0: probado, devuelve None: no hay raíz real');
  });

  it('en la vista de la demostración dice si está dentro del contrato y lo que el color distingue', () => {
    expect(dotLabel(plain, 'proof', 'es')).toBe('a = 1, b = 0: dentro del contrato');
    expect(dotLabel(infiniteInside, 'proof', 'es')).toMatch(/: dentro del contrato, devuelve infinito$/);
    expect(dotLabel(nanOutside, 'proof', 'es')).toMatch(/: fuera del contrato, devuelve NaN$/);
  });
});

describe('gridTarget', () => {
  it('las flechas mueven de a una casilla o de a una fila', () => {
    expect(gridTarget('ArrowRight', 5, 11)).toBe(6);
    expect(gridTarget('ArrowLeft', 5, 11)).toBe(4);
    expect(gridTarget('ArrowDown', 5, 11)).toBe(16);
    expect(gridTarget('ArrowUp', 5, 11)).toBe(-6);
  });

  it('Inicio y Fin van a las puntas de la fila', () => {
    expect(gridTarget('Home', 27, 11)).toBe(22);
    expect(gridTarget('End', 27, 11)).toBe(32);
    expect(gridTarget('Home', 22, 11)).toBe(22);
  });

  it('las demás teclas no mueven', () => {
    expect(gridTarget('Enter', 5, 11)).toBeNull();
    expect(gridTarget('toString', 5, 11)).toBeNull();
  });
});

describe('dotLabel en inglés', () => {
  it('dice lo mismo que en español', () => {
    const cell = { a: 1, b: 0, outcome: 'none', inContract: true } as const;

    expect(dotLabel(cell, 'untested', 'en')).toBe('a = 1, b = 0: not tested');
    expect(dotLabel(cell, 'tested', 'en')).toBe('a = 1, b = 0: tested, returns None: no real root');
    expect(dotLabel(cell, 'proof', 'en')).toBe('a = 1, b = 0: inside the contract');
  });
});
