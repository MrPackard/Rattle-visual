import { inflateSync } from 'node:zlib';
import { describe, expect, test } from 'vitest';
import { decode } from './zlib-decode';
import { sameBytes, storedSize } from './zlib-format';
import { canCompress, deflate } from './zlib-streams';

const bytes = (text: string) => new TextEncoder().encode(text);
const sample = bytes('rattle rattle rattle rattle rattle');

describe('el zlib de la plataforma', () => {
  test('está disponible', () => {
    expect(canCompress()).toBe(true);
  });

  test('deflate escribe un flujo que la zlib de Node decodifica', async () => {
    const stream = await deflate(sample);

    expect(sameBytes(new Uint8Array(inflateSync(stream)), sample)).toBe(true);
    expect(stream[0]).toBe(0x78);
    expect(stream.length).toBeLessThan(storedSize(sample.length));
  });

  test('lo que escribe deflate, el decodificador traducido lo devuelve igual', async () => {
    for (const text of ['', 'hola', 'rattle rattle rattle rattle', 'El veloz murciélago hindú']) {
      const data = bytes(text);

      const decoded = decode(await deflate(data));

      expect(decoded).not.toBeNull();
      expect(new TextDecoder().decode(decoded!)).toBe(text);
    }
  });

  test('un texto que no se puede achicar no pasa del tamaño de solo guardarlo', async () => {
    const data = bytes('ñandú: áéíóú ¿qué? ¡zás! çÇ ßẞ øØ åÅ');

    expect((await deflate(data)).length).toBeLessThanOrEqual(storedSize(data.length));
  });
});
