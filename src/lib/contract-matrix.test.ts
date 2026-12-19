import { describe, expect, it } from 'vitest';
import { allows, ANSWERS, REALITIES } from './contract-matrix';

describe('el contrato de decompress', () => {
  it('permite exactamente estas respuestas en cada situación', () => {
    const table = REALITIES.map((reality) => ANSWERS.map((answer) => allows(reality, answer)));
    expect(table).toEqual([
      // Ok n, Invalid, TooSmall
      [true, false, false], // el flujo es válido y entra en el buffer
      [false, false, true], // el flujo es válido y no entra
      [false, true, true], // el flujo está malformado: TooSmall también vale
    ]);
  });

  it('cada situación tiene al menos una respuesta permitida', () => {
    for (const reality of REALITIES) expect(ANSWERS.some((answer) => allows(reality, answer))).toBe(true);
  });
});
