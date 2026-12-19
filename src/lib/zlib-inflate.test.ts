import { constants, deflateRawSync, inflateRawSync } from 'node:zlib';
import * as fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { inflate } from './zlib-inflate';

const bytes = (text: string) => new TextEncoder().encode(text);
const sample = bytes('rattle rattle rattle rattle, y un poco de texto que no se repite: 0123456789');
/** Bytes repetidos y bytes al azar, para que aparezcan coincidencias largas y bloques con códigos propios. */
const mixed = Uint8Array.from({ length: 1500 }, (_, i) => (i % 97 < 60 ? 65 + (i % 7) : (i * 2654435761) >>> 24));

/** Lo que devuelve la zlib de Node, o null si rechaza el cuerpo. */
function nodeInflate(body: Uint8Array): Uint8Array | null {
  try {
    return new Uint8Array(inflateRawSync(body));
  } catch {
    return null;
  }
}

describe('inflate con cuerpos válidos', () => {
  test.each([
    ['sin comprimir (nivel 0)', { level: 0 }],
    ['con los códigos fijos', { strategy: constants.Z_FIXED }],
    ['con códigos propios (nivel 9)', { level: 9 }],
    ['solo con Huffman, sin coincidencias', { strategy: constants.Z_HUFFMAN_ONLY }],
  ])('descomprime lo que escribe la zlib de Node %s', (_, options) => {
    for (const data of [sample, mixed, new Uint8Array()]) {
      const body = new Uint8Array(deflateRawSync(data, options));

      const result = inflate(body);

      expect(result).not.toBeNull();
      expect([...result!.data]).toEqual([...data]);
      expect(result!.next).toBe(body.length);
    }
  });

  test('empieza donde se le pide y avisa hasta dónde leyó', () => {
    const body = new Uint8Array(deflateRawSync(sample));
    const padded = Uint8Array.of(0xaa, 0xbb, ...body, 0x01, 0x02, 0x03);

    const result = inflate(padded, 2);

    expect([...result!.data]).toEqual([...sample]);
    expect(result!.next).toBe(2 + body.length);
  });

  test('una coincidencia puede copiarse a sí misma', () => {
    // Bloque final con códigos fijos: la letra "a" y después "copiá 5 bytes desde 1 atrás".
    const body = new Uint8Array(deflateRawSync(bytes('aaaaaa'), { strategy: constants.Z_FIXED }));

    expect(new TextDecoder().decode(inflate(body)!.data)).toBe('aaaaaa');
  });
});

describe('inflate con cuerpos rotos', () => {
  test('sin bytes no hay ni un bloque', () => {
    expect(inflate(new Uint8Array())).toBeNull();
  });

  test('rechaza el tipo de bloque 3', () => {
    // 0b111: bloque final, tipo 3.
    expect(inflate(Uint8Array.of(0b111))).toBeNull();
  });

  test('rechaza un bloque guardado cuyo largo y su complemento no cierran', () => {
    const good = Uint8Array.of(0x01, 0x02, 0x00, 0xfd, 0xff, 0x41, 0x42);
    const bad = Uint8Array.of(0x01, 0x02, 0x00, 0xfd, 0xfe, 0x41, 0x42);

    expect([...inflate(good)!.data]).toEqual([0x41, 0x42]);
    expect(inflate(bad)).toBeNull();
  });

  test('rechaza un bloque guardado al que le faltan datos', () => {
    expect(inflate(Uint8Array.of(0x01, 0x02, 0x00, 0xfd, 0xff, 0x41))).toBeNull();
  });

  test('rechaza una coincidencia que apunta antes del principio', () => {
    // Códigos fijos: bloque final (1), tipo 1 (10), el símbolo 257 (0000001: largo 3)
    // y la distancia 0 (00000: 1 atrás), sin ningún byte escrito antes.
    expect(inflate(Uint8Array.of(0b00000011, 0b00000010, 0x00))).toBeNull();
  });

  test('rechaza un cuerpo cortado por la mitad', () => {
    const body = new Uint8Array(deflateRawSync(sample));

    expect(inflate(body.subarray(0, body.length - 3))).toBeNull();
  });

  test('coincide con la zlib de Node al romper bits de cuerpos válidos', () => {
    const data = fc.oneof(fc.uint8Array({ maxLength: 120 }), fc.string({ maxLength: 60 }).map(bytes), fc.constant(mixed.subarray(0, 300)));
    const options = fc.constantFrom({ level: 0 }, { level: 1 }, { level: 9 }, { strategy: constants.Z_FIXED });
    const flips = fc.array(fc.nat(), { minLength: 1, maxLength: 3 });

    fc.assert(
      fc.property(data, options, flips, (input, how, positions) => {
        const body = new Uint8Array(deflateRawSync(input, how));
        const broken = body.slice();
        for (const position of positions) broken[Math.floor(position / 8) % body.length] ^= 1 << (position % 8);

        const ours = inflate(broken);
        const theirs = nodeInflate(broken);

        expect(ours === null).toBe(theirs === null);
        if (ours && theirs) expect([...ours.data]).toEqual([...theirs]);
      }),
      { numRuns: 1500, seed: 1951 },
    );
  });
});
