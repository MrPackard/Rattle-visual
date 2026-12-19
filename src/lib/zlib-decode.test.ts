import { constants, deflateSync, inflateSync } from 'node:zlib';
import * as fc from 'fast-check';
import { describe, expect, test } from 'vitest';
import { decode, decodeReport } from './zlib-decode';
import { concat, storedStream } from './zlib-format';

const bytes = (text: string) => new TextEncoder().encode(text);
const sample = bytes('rattle rattle rattle rattle rattle');
/** El mismo flujo con un byte cambiado. */
const corrupt = (stream: Uint8Array, at: number) => stream.map((byte, i) => (i === at ? byte ^ 0xff : byte));

/** Lo que devuelve la zlib de Node, o null si rechaza el flujo. */
function nodeDecode(stream: Uint8Array): Uint8Array | null {
  try {
    return new Uint8Array(inflateSync(stream));
  } catch {
    return null;
  }
}

describe('decode', () => {
  test('devuelve los datos de un flujo válido, comprimido o solo guardado', () => {
    for (const stream of [new Uint8Array(deflateSync(sample)), storedStream(sample), storedStream(new Uint8Array())]) {
      expect(decode(stream)).toEqual(nodeDecode(stream));
    }
    expect(new TextDecoder().decode(decode(new Uint8Array(deflateSync(sample)))!)).toBe('rattle rattle rattle rattle rattle');
  });

  test('rechaza bytes de más después del flujo, cosa que zlib deja pasar', () => {
    const withExtra = concat([new Uint8Array(deflateSync(sample)), Uint8Array.of(0)]);

    expect(decode(withExtra)).toBeNull();
    expect(nodeDecode(withExtra)).not.toBeNull();
  });

  // Romper bits no agrega bytes, así que acá las dos tienen que coincidir. Con bytes de más no
  // coinciden: la referencia los rechaza y zlib los deja pasar (es el test de arriba).
  test('coincide con la zlib de Node al romper bits de flujos válidos', () => {
    const data = fc.oneof(fc.uint8Array({ maxLength: 120 }), fc.string({ maxLength: 60 }).map(bytes));
    const options = fc.constantFrom({ level: 0 }, { level: 6 }, { level: 9 }, { strategy: constants.Z_FIXED });
    const flips = fc.array(fc.nat(), { minLength: 1, maxLength: 3 });

    fc.assert(
      fc.property(data, options, flips, (input, how, positions) => {
        const stream = new Uint8Array(deflateSync(input, how));
        const broken = stream.slice();
        for (const position of positions) broken[Math.floor(position / 8) % stream.length] ^= 1 << (position % 8);

        expect(decode(broken)).toEqual(nodeDecode(broken));
      }),
      { numRuns: 1500, seed: 1950 },
    );
  });
});

describe('decodeReport', () => {
  test('en un flujo válido pasan los tres pasos y lo que queda es el checksum', () => {
    const report = decodeReport(storedStream(sample));

    expect(report.failedAt).toBeNull();
    expect(report.header?.ok).toBe(true);
    expect([...report.data!]).toEqual([...sample]);
    expect(report.checksum).toMatchObject({ ok: true });
    expect(report.checksum!.rest).toEqual(report.checksum!.computed);
  });

  test('con menos de 2 bytes no hay encabezado', () => {
    expect(decodeReport(new Uint8Array()).failedAt).toBe('too-short');
    expect(decodeReport(Uint8Array.of(0x78)).failedAt).toBe('too-short');
  });

  test('con el primer byte roto se frena en el encabezado', () => {
    const report = decodeReport(corrupt(storedStream(sample), 0));

    expect(report.failedAt).toBe('header');
    expect(report.data).toBeNull();
  });

  test('con un encabezado válido y nada más se frena en el cuerpo', () => {
    expect(decodeReport(Uint8Array.of(0x78, 0x01)).failedAt).toBe('body');
  });

  test('con el largo del bloque roto se frena en el cuerpo', () => {
    expect(decodeReport(corrupt(storedStream(sample), 3)).failedAt).toBe('body');
  });

  test('con un byte de datos cambiado descomprime otra cosa y se frena en el checksum', () => {
    const report = decodeReport(corrupt(storedStream(sample), 10));

    expect(report.failedAt).toBe('checksum');
    expect(report.data).not.toBeNull();
    expect([...report.data!]).not.toEqual([...sample]);
    expect(report.checksum).toMatchObject({ ok: false });
  });

  test('con un byte final cambiado se frena en el checksum', () => {
    const stream = storedStream(sample);

    expect(decodeReport(corrupt(stream, stream.length - 1)).failedAt).toBe('checksum');
  });

  test('si el cuerpo termina antes, lo que queda no es el checksum y se frena ahí', () => {
    // Dos bloques guardados. Al marcar el primero como final, el cuerpo termina antes.
    const first = Uint8Array.of(0x00, 0x01, 0x00, 0xfe, 0xff, 0x41);
    const second = Uint8Array.of(0x01, 0x01, 0x00, 0xfe, 0xff, 0x42);
    const whole = concat([Uint8Array.of(0x78, 0x01), first, second, Uint8Array.of(0x00, 0xc6, 0x00, 0x84)]);
    const endsEarly = whole.map((byte, i) => (i === 2 ? 0x01 : byte));

    expect(decodeReport(whole).failedAt).toBeNull();
    const report = decodeReport(endsEarly);
    expect(report.failedAt).toBe('checksum');
    expect([...report.data!]).toEqual([0x41]);
    expect(report.checksum!.rest.length).toBe(second.length + 4);
  });
});
