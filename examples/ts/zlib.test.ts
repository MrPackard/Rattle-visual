import { describe, expect, it } from 'vitest';
import * as fc from 'fast-check';
import { deflateSync, inflateSync } from 'node:zlib';

// Ida y vuelta con la zlib de Node. Un test por propiedades prueba muchas
// entradas al azar; ninguna cantidad de casos equivale a "todas las entradas".
describe('zlib en TypeScript (node:zlib)', () => {
  it('mil entradas al azar vuelven iguales', async () => {
    const idaYVuelta = fc.property(fc.uint8Array({ maxLength: 4096 }), (data) => {
      const back = inflateSync(deflateSync(data));
      return Buffer.compare(back, Buffer.from(data)) === 0;
    });
    await fc.assert(idaYVuelta, { numRuns: 1000, seed: 42 });
  });

  it('la basura se rechaza como dato inválido', () => {
    expect(() => inflateSync(Buffer.from('esto no es zlib'))).toThrow(
      expect.objectContaining({ code: 'Z_DATA_ERROR' }),
    );
  });

  it('un flujo válido que no entra en el límite da otro error, distinto', () => {
    const stream = deflateSync(Buffer.alloc(10_000, 7));
    expect(() => inflateSync(stream, { maxOutputLength: 100 })).toThrow(
      expect.objectContaining({ code: 'ERR_BUFFER_TOO_LARGE' }),
    );
  });
});
