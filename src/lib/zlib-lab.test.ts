import { readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { decodeReport } from './zlib-decode';
import { checkClauses, decodeLines, flipBits, headerSums, stepStates, toggled, zoneOf } from './zlib-lab';
import { checkHeader, storedSize, storedStream } from './zlib-format';
import { deflate } from './zlib-streams';

const bytes = (text: string) => new TextEncoder().encode(text);

describe('zoneOf', () => {
  test('separa 2 bytes de encabezado, el cuerpo y 4 de checksum', () => {
    const zones = Array.from({ length: 9 }, (_, i) => zoneOf(i, 9));

    expect(zones).toEqual(['header', 'header', 'body', 'body', 'body', 'trailer', 'trailer', 'trailer', 'trailer']);
  });
});

describe('flipBits', () => {
  test('cambia un bit de los bytes elegidos y no toca el original', () => {
    const stream = Uint8Array.of(0x78, 0x9c, 0x00);

    const flipped = flipBits(stream, new Set([0, 2]));

    expect([...flipped]).toEqual([0x79, 0x9c, 0x01]);
    expect([...stream]).toEqual([0x78, 0x9c, 0x00]);
  });

  test('cambiar dos veces el mismo byte lo deja como estaba', () => {
    const stream = Uint8Array.of(0x78, 0x9c);

    const twice = flipBits(flipBits(stream, new Set([1])), new Set([1]));

    expect([...twice]).toEqual([...stream]);
  });
});

describe('headerSums', () => {
  test('da los números que compara is_header para el encabezado 78 9c', () => {
    expect(headerSums(0x78, 0x9c)).toEqual({ method: 8, window: 7, check: 0, dictionary: 0 });
  });

  test('coincide con checkHeader para todos los encabezados posibles', () => {
    for (let cmf = 0; cmf < 256; cmf++) {
      for (let flg = 0; flg < 256; flg++) {
        const sums = headerSums(cmf, flg);
        const expected = checkHeader(cmf, flg);

        expect(sums.method === 8).toBe(expected.method);
        expect(sums.window <= 7).toBe(expected.window);
        expect(sums.check === 0).toBe(expected.check);
        expect(sums.dictionary === 0).toBe(expected.noDictionary);
      }
    }
  });
});

describe('checkClauses', () => {
  test('un flujo que solo guarda cumple las tres cláusulas y usa justo el máximo', () => {
    const data = bytes('rattle rattle rattle');
    const stream = storedStream(data);

    const report = decodeReport(stream);
    const checks = checkClauses(data, stream, report.data);

    expect(checks).toEqual({ decodes: true, short: true, window: true, bound: storedSize(data.length) });
    expect(stream.length).toBe(checks.bound);
  });

  test('el flujo del zlib de la plataforma cumple las tres con un texto repetido', async () => {
    const data = bytes('rattle rattle rattle rattle');
    const stream = await deflate(data);

    const report = decodeReport(stream);
    const checks = checkClauses(data, stream, report.data);

    expect(checks.decodes).toBe(true);
    expect(checks.short).toBe(true);
    expect(checks.window).toBe(true);
    expect(stream.length).toBeLessThan(data.length);
  });

  test('si el flujo decodifica a otra cosa, decodes no se cumple', () => {
    const data = bytes('hola');

    const checks = checkClauses(data, storedStream(data), bytes('chau'));

    expect(checks.decodes).toBe(false);
  });

  test('si el flujo no decodifica, decodes no se cumple', () => {
    const data = bytes('hola');

    expect(checkClauses(data, storedStream(data), null).decodes).toBe(false);
  });

  test('un flujo más largo que stored_size no cumple short', () => {
    const data = bytes('hola');
    const padded = new Uint8Array(storedSize(data.length) + 1);

    expect(checkClauses(data, padded, null).short).toBe(false);
  });

  test('otro primer byte no cumple window', () => {
    const data = bytes('hola');
    const stream = flipBits(storedStream(data), new Set([0]));

    expect(checkClauses(data, stream, null).window).toBe(false);
  });
});

describe('stepStates', () => {
  test('sin falla, todos los pasos pasan', () => {
    expect(stepStates(null)).toEqual({ header: 'ok', body: 'ok', checksum: 'ok', result: 'ok' });
  });

  test('una falla en el encabezado deja sin alcanzar los otros dos', () => {
    expect(stepStates('header')).toEqual({ header: 'bad', body: 'skipped', checksum: 'skipped', result: 'bad' });
  });

  test('una falla en el cuerpo deja pasar el encabezado', () => {
    expect(stepStates('body')).toEqual({ header: 'ok', body: 'bad', checksum: 'skipped', result: 'bad' });
  });

  test('una falla en el checksum deja pasar los dos primeros', () => {
    expect(stepStates('checksum')).toEqual({ header: 'ok', body: 'ok', checksum: 'bad', result: 'bad' });
  });

  test('un flujo demasiado corto cuenta como falla del encabezado', () => {
    expect(stepStates('too-short')).toEqual({ header: 'bad', body: 'skipped', checksum: 'skipped', result: 'bad' });
  });

  test('romper cada zona de un flujo frena el paso de esa zona', () => {
    const stream = storedStream(bytes('rattle'));
    const failureAt = (index: number) => decodeReport(flipBits(stream, new Set([index]))).failedAt;

    expect(stepStates(failureAt(0)).header).toBe('bad');
    expect(stepStates(failureAt(3)).body).toBe('bad');
    expect(stepStates(failureAt(8)).checksum).toBe('bad');
    expect(stepStates(failureAt(stream.length - 1)).checksum).toBe('bad');
  });
});

describe('decodeLines', () => {
  const snippet = readFileSync(new URL('../../snippets/rattle/zlib-decode.rt', import.meta.url), 'utf8').split('\n');
  const lineOf = (text: string) => snippet.findIndex((line) => line.includes(text)) + 1;

  test('si decode llega a Some, se encienden todas las líneas de su cuerpo', () => {
    expect(decodeLines(null)).toEqual({ on: [4, 5, 6, 7, 8, 9], bad: null });
    expect(lineOf('let &[cmf, flg, ..] = stream')).toBe(4);
    expect(lineOf('Some(out)')).toBe(9);
  });

  test('la línea que frena es la del paso que falla, en el fragmento registrado', () => {
    expect(decodeLines('too-short')).toEqual({ on: [], bad: lineOf('let &[cmf, flg, ..] = stream') });
    expect(decodeLines('header')).toEqual({ on: [4], bad: lineOf('require(is_header(cmf, flg))?') });
    expect(decodeLines('body')).toEqual({ on: [4, 5, 6], bad: lineOf('inflate(&mut rest)?') });
    expect(decodeLines('checksum')).toEqual({ on: [4, 5, 6, 7], bad: lineOf('require(rest == adler32(&out)') });
  });
});

describe('toggled', () => {
  test('agrega la posición si no estaba y la saca si estaba, sin tocar el conjunto original', () => {
    const before = new Set([2, 5]);

    expect([...toggled(before, 7)]).toEqual([2, 5, 7]);
    expect([...toggled(before, 5)]).toEqual([2]);
    expect([...before]).toEqual([2, 5]);
  });
});
