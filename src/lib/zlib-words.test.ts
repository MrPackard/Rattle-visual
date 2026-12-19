import { describe, expect, test } from 'vitest';
import { decodeReport } from './zlib-decode';
import { concat, storedStream } from './zlib-format';
import { checkClauses, flipBits, stepStates } from './zlib-lab';
import { bodyText, checksumText, clauseDetails, decodedText, resultText, sizesText, summaryText } from './zlib-words';

const bytes = (text: string) => new TextEncoder().encode(text);
const data = bytes('hola');
const stream = storedStream(data);
/** Los textos de los pasos para el flujo con esos bytes cambiados. */
function wordsFor(flipped: number[]) {
  const report = decodeReport(flipBits(stream, new Set(flipped)));
  const states = stepStates(report.failedAt);
  const isYours = report.data !== null && checkClauses(data, stream, report.data).decodes;
  return { body: bodyText(states.body, report.data, isYours), checksum: checksumText(states.checksum, report.checksum) };
}

describe('los textos de los pasos', () => {
  test('con el flujo sano cuentan cuántos bytes salen y que el checksum coincide', () => {
    expect(wordsFor([])).toEqual({
      body: 'Se descomprime bien: salen 4 bytes.',
      checksum: 'Adler-32 de lo que salió: 04 2a 01 a5. Lo que queda del flujo: 04 2a 01 a5. Coinciden.',
    });
  });

  test('con el encabezado roto, los otros dos pasos no se alcanzan', () => {
    const words = wordsFor([0]);

    expect(words.body).toBe('No se llega: un paso anterior ya devolvió None.');
    expect(words.checksum).toBe(words.body);
  });

  test('con el largo del bloque roto, el cuerpo no se puede descomprimir', () => {
    expect(wordsFor([3])).toEqual({
      body: 'No se puede descomprimir: lo que sigue al encabezado no es un cuerpo DEFLATE válido.',
      checksum: 'No se llega: un paso anterior ya devolvió None.',
    });
  });

  test('con un byte de datos roto, el cuerpo no se da cuenta y el checksum sí', () => {
    const words = wordsFor([7]);

    expect(words.body).toBe('Se descomprime sin error, pero lo que sale ya no es tu texto. Este paso no se da cuenta.');
    expect(words.checksum).toMatch(/^Adler-32 de lo que salió: .+\. Lo que queda del flujo: 04 2a 01 a5\. No coinciden\.$/);
  });

  test('si después del cuerpo no quedan justo 4 bytes, lo dice', () => {
    const withExtra = decodeReport(concat([stream, Uint8Array.of(0)]));
    const cutShort = decodeReport(stream.subarray(0, stream.length - 4));

    expect(checksumText('bad', withExtra.checksum)).toContain('Después del cuerpo quedan 5 bytes, y tendrían que quedar justo esos 4. No coinciden.');
    expect(checksumText('bad', cutShort.checksum)).toContain('Después del cuerpo no queda ningún byte, y tendrían que quedar justo esos 4. No coinciden.');
  });

  test('un solo byte se cuenta en singular', () => {
    expect(bodyText('ok', bytes('a'), true)).toBe('Se descomprime bien: sale 1 byte.');
  });
});

describe('el texto del resultado', () => {
  test('distingue None, tu texto, tu texto con cambios y otros datos', () => {
    expect(resultText(false, false, true)).toBe('Para la especificación, este flujo no es válido.');
    expect(resultText(true, true, false)).toBe('El flujo es válido y adentro están estos datos:');
    expect(resultText(true, true, true)).toContain('aun así decodifica a tu texto');
    expect(resultText(true, false, true)).toBe('El flujo es válido, pero adentro hay otros datos:');
  });

  test('cuatro bytes cambiados pueden dar otros datos con el mismo Adler-32', () => {
    // "baab": sumar 1, restar 1, restar 1 y sumar 1 deja igual las dos sumas del Adler-32.
    const text = bytes('baab');
    const original = storedStream(text);

    const report = decodeReport(flipBits(original, new Set([7, 8, 9, 10])));

    expect(report.failedAt).toBeNull();
    expect(new TextDecoder().decode(report.data!)).toBe('c``c');
    expect(decodedText(report.data!, false)).toBe('c``c · en hexadecimal: 63 60 60 63');
  });

  test('los datos vacíos se nombran, y los propios se muestran tal cual', () => {
    expect(decodedText(new Uint8Array(), true)).toBe('(nada: cero bytes)');
    expect(decodedText(bytes('hola'), true)).toBe('hola');
  });

  test('el resumen nombra el paso que falla', () => {
    expect(summaryText(null, 0)).toBe('Sin cambios, decode devuelve Some: pasan los tres pasos.');
    expect(summaryText('header', 1)).toBe('Con 1 byte cambiado, decode devuelve None: falla el paso 1, el encabezado.');
    expect(summaryText('body', 2)).toBe('Con 2 bytes cambiados, decode devuelve None: falla el paso 2, el cuerpo.');
    expect(summaryText('checksum', 3)).toBe('Con 3 bytes cambiados, decode devuelve None: falla el paso 3, el checksum.');
    expect(summaryText('too-short', 0)).toContain('no llega a tener los 2 bytes');
  });
});

describe('los textos del contrato', () => {
  test('muestran los números que se comparan', () => {
    const checks = checkClauses(data, stream, data);

    expect(clauseDetails(checks, stream)).toEqual({ decodes: 'Se cumple.', short: '15 ≤ 15: se cumple.', window: 'Es 0x78: se cumple.' });
    expect(sizesText(4, 15, 15)).toBe('Tu texto ocupa 4 bytes, el flujo 15 bytes y el máximo que permite el contrato es 15 bytes.');
  });

  test('dicen cuál no se cumple', () => {
    const longer = concat([stream, Uint8Array.of(0)]);
    const checks = checkClauses(data, flipBits(longer, new Set([0])), null);

    expect(clauseDetails(checks, flipBits(longer, new Set([0])))).toEqual({
      decodes: 'No se cumple.',
      short: '16 ≤ 15: no se cumple.',
      window: 'Es 0x79: no se cumple.',
    });
  });
});
