// Lo mínimo del formato zlib (RFC 1950) que usa el laboratorio de la sección 02:
// el encabezado, el checksum Adler-32 y un compresor que solo guarda los datos.
// Las fórmulas del encabezado y del tamaño son las del decodificador de referencia
// del ejemplo de zlib de Rattle (rattle/examples/zlib/format/src/zlib.rt), escritas en TypeScript.

const ADLER_MODULUS = 65521;
/** Lo más que entra en un bloque guardado de DEFLATE. */
const MAX_STORED_BLOCK = 65535;
/** CM = 8 (DEFLATE) y CINFO = 7 (ventana de 32 KiB): el primer byte que escribe `compress`. */
export const CMF = 0x78;
/** El FLG que `compress` usa para los niveles 0 y 1. */
const FLG_STORED = 0x01;

export function adler32(data: Uint8Array): number {
  let low = 1;
  let high = 0;
  for (const byte of data) {
    low = (low + byte) % ADLER_MODULUS;
    high = (high + low) % ADLER_MODULUS;
  }
  return (high * 65536 + low) >>> 0;
}

export function toBigEndian(value: number): Uint8Array {
  return Uint8Array.of((value >>> 24) & 0xff, (value >>> 16) & 0xff, (value >>> 8) & 0xff, value & 0xff);
}

export interface HeaderChecks {
  /** CM es 8: el método es DEFLATE. */
  method: boolean;
  /** CINFO es 7 o menos: la ventana no pasa de 32 KiB. */
  window: boolean;
  /** FCHECK: los dos bytes juntos son múltiplo de 31. */
  check: boolean;
  /** FDICT apagado: no usa diccionario previo. */
  noDictionary: boolean;
  ok: boolean;
}

/** Las cuatro condiciones de `is_header`, en el mismo orden. */
export function checkHeader(cmf: number, flg: number): HeaderChecks {
  const method = cmf % 16 === 8;
  const window = Math.floor(cmf / 16) <= 7;
  const check = (cmf * 256 + flg) % 31 === 0;
  const noDictionary = Math.floor(flg / 32) % 2 === 0;
  return { method, window, check, noDictionary, ok: method && window && check && noDictionary };
}

/** `stored_size`: el tamaño de un flujo que solo guarda n bytes. Es la cota del contrato de `compress`. */
export function storedSize(length: number): number {
  return 6 + length + 5 * (Math.floor(length / MAX_STORED_BLOCK) + 1);
}

function storedBlock(chunk: Uint8Array, isLast: boolean): Uint8Array {
  const length = chunk.length;
  const header = Uint8Array.of(isLast ? 1 : 0, length & 0xff, length >>> 8, ~length & 0xff, (~length >>> 8) & 0xff);
  return concat([header, chunk]);
}

export function concat(parts: readonly Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((total, part) => total + part.length, 0));
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

/** Un flujo zlib válido que no comprime nada: encabezado, los datos en bloques guardados y el checksum. */
export function storedStream(data: Uint8Array): Uint8Array {
  const blockCount = Math.max(1, Math.ceil(data.length / MAX_STORED_BLOCK));
  const blocks = Array.from({ length: blockCount }, (_, i) =>
    storedBlock(data.subarray(i * MAX_STORED_BLOCK, (i + 1) * MAX_STORED_BLOCK), i === blockCount - 1),
  );
  return concat([Uint8Array.of(CMF, FLG_STORED), ...blocks, toBigEndian(adler32(data))]);
}

export interface StreamParts {
  cmf: number;
  flg: number;
  body: Uint8Array;
  trailer: Uint8Array;
}

/** Las tres zonas de un flujo: 2 bytes de encabezado, el cuerpo y 4 bytes de checksum. */
export function splitStream(stream: Uint8Array): StreamParts | null {
  if (stream.length < 6) return null;
  return {
    cmf: stream[0],
    flg: stream[1],
    body: stream.subarray(2, stream.length - 4),
    trailer: stream.subarray(stream.length - 4),
  };
}

export function sameBytes(left: Uint8Array, right: Uint8Array): boolean {
  return left.length === right.length && left.every((byte, i) => byte === right[i]);
}

export function toHex(byte: number): string {
  return byte.toString(16).padStart(2, '0');
}
