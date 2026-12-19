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

  it('un flujo válido que no entra en el límite da "buffer chico"', () => {
    const stream = deflateSync(Buffer.alloc(10_000, 7));
    expect(() => inflateSync(stream, { maxOutputLength: 100 })).toThrow(
      expect.objectContaining({ code: 'ERR_BUFFER_TOO_LARGE' }),
    );
  });

  // Lo mismo que permite el contrato de Rattle: si el límite se llena antes de
  // llegar a la parte corrupta, Node también responde "buffer chico".
  it('un flujo corrupto con límite también da "buffer chico"', () => {
    const stream = deflateSync(Buffer.alloc(200_000, 7));
    const corrupt = Buffer.from(stream);
    corrupt[corrupt.length - 2] ^= 0xff; // rompe el checksum del final
    expect(() => inflateSync(corrupt)).toThrow(expect.objectContaining({ code: 'Z_DATA_ERROR' }));
    expect(() => inflateSync(corrupt, { maxOutputLength: 100 })).toThrow(
      expect.objectContaining({ code: 'ERR_BUFFER_TOO_LARGE' }),
    );
  });
});
