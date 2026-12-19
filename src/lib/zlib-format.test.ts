import { describe, expect, it } from 'vitest';
import * as fc from 'fast-check';
import { deflateSync, inflateSync } from 'node:zlib';
import { adler32, checkHeader, CMF, sameBytes, splitStream, storedSize, storedStream, toBigEndian } from './zlib-format';

const bytes = (text: string) => new TextEncoder().encode(text);

describe('adler32', () => {
  it('da los valores conocidos', () => {
    expect(adler32(new Uint8Array())).toBe(1);
    expect(adler32(bytes('Wikipedia'))).toBe(0x11e60398);
  });

  it('coincide con el checksum que escribe la zlib de Node', () => {
    fc.assert(
      fc.property(fc.uint8Array({ maxLength: 4096 }), (data) => {
        const trailer = deflateSync(data).subarray(-4);
        return sameBytes(new Uint8Array(trailer), toBigEndian(adler32(data)));
      }),
      { numRuns: 300, seed: 7 },
    );
  });
});

describe('checkHeader', () => {
  it('acepta los encabezados que escribe compress en Rattle', () => {
    for (const flg of [0x01, 0x5e, 0x9c, 0xda]) expect(checkHeader(CMF, flg).ok).toBe(true);
  });

  it('acepta el encabezado de la zlib de Node', () => {
    const [cmf, flg] = deflateSync(bytes('hola'));
    expect(checkHeader(cmf, flg).ok).toBe(true);
  });

  it('dice cuál de las cuatro condiciones falla', () => {
    expect(checkHeader(0x79, 0x01)).toMatchObject({ method: false, ok: false });
    expect(checkHeader(0x88, 0x1c)).toMatchObject({ method: true, window: false, ok: false });
    expect(checkHeader(0x78, 0x02)).toMatchObject({ check: false, ok: false });
    // 0x78 0x20: FDICT prendido, con FCHECK válido (0x7820 = 30752 = 31 × 992).
    expect(checkHeader(0x78, 0x20)).toMatchObject({ check: true, noDictionary: false, ok: false });
  });
});

describe('storedSize', () => {
  it('suma 6 bytes y 5 por cada bloque de hasta 65535', () => {
    expect(storedSize(0)).toBe(11);
    expect(storedSize(34)).toBe(45);
    expect(storedSize(65535)).toBe(65551);
  });
});

describe('storedStream', () => {
  it('el flujo vacío es el más corto posible', () => {
    expect([...storedStream(new Uint8Array())]).toEqual([0x78, 0x01, 0x01, 0x00, 0x00, 0xff, 0xff, 0, 0, 0, 1]);
  });

  // Las tres cláusulas del contrato de `compress`, acá apenas testeadas contra la zlib de Node.
  it('cumple decodes, short y window con entradas al azar', () => {
    fc.assert(
      fc.property(fc.uint8Array({ maxLength: 4096 }), (data) => {
        const stream = storedStream(data);
        const decodes = sameBytes(new Uint8Array(inflateSync(stream)), data);
        const short = stream.length <= storedSize(data.length);
        const window = stream[0] === 0x78;
        return decodes && short && window;
      }),
      { numRuns: 300, seed: 7 },
    );
  });

  it('parte los datos largos en varios bloques', () => {
    for (const length of [65535, 65536, 200_000]) {
      const data = Uint8Array.from({ length }, (_, i) => i % 251);
      const stream = storedStream(data);
      expect(sameBytes(new Uint8Array(inflateSync(stream)), data)).toBe(true);
      expect(stream.length).toBeLessThanOrEqual(storedSize(length));
    }
  });

  it('no comprime: el flujo es más largo que los datos', () => {
    const data = bytes('rattle rattle rattle rattle rattle');
    expect(storedStream(data).length).toBe(data.length + 11);
    expect(deflateSync(data).length).toBeLessThan(data.length);
  });
});

describe('splitStream', () => {
  it('separa encabezado, cuerpo y checksum', () => {
    const parts = splitStream(storedStream(bytes('hola')));
    expect(parts).toMatchObject({ cmf: 0x78, flg: 0x01 });
    expect(parts?.body.length).toBe(9);
    expect([...(parts?.trailer ?? [])]).toEqual([...toBigEndian(adler32(bytes('hola')))]);
  });

  it('no parte un flujo que no llega a tener las tres zonas', () => {
    expect(splitStream(Uint8Array.of(0x78, 0x01, 0x00))).toBeNull();
  });
});
