// `decode`, el decodificador de referencia que el ejemplo de zlib del repo de Rattle usa como
// especificación (rattle/examples/zlib/format/src/zlib.rt), traducido a TypeScript con los mismos pasos.
// `decodeReport` además cuenta en qué paso se frena, para el laboratorio de la sección 02.
// No es el código de Rattle: es una copia a mano. zlib-decode.test.ts la compara con la
// zlib de Node.
import { adler32, checkHeader, sameBytes, toBigEndian, type HeaderChecks } from './zlib-format';
import { inflate } from './zlib-inflate';

const HEADER_BYTES = 2;

/** El paso en el que la decodificación se frena. */
export type DecodeFailure = 'too-short' | 'header' | 'body' | 'checksum';

export interface ChecksumCheck {
  /** El Adler-32 de lo que salió de descomprimir, en 4 bytes. */
  computed: Uint8Array;
  /** Lo que queda del flujo después del cuerpo. Tiene que ser exactamente `computed`. */
  rest: Uint8Array;
  ok: boolean;
}

export interface DecodeReport {
  /** Las cuatro condiciones del encabezado, o null si el flujo no llega a tener sus 2 bytes. */
  header: HeaderChecks | null;
  /** Lo que sale de descomprimir el cuerpo, o null si no se llegó o no se pudo. */
  data: Uint8Array | null;
  checksum: ChecksumCheck | null;
  /** null cuando `decode` devuelve Some(data). */
  failedAt: DecodeFailure | null;
}

/** Los pasos de `decode`, en su orden: los 2 bytes del encabezado, `is_header`, `inflate` y la comparación con el Adler-32. */
export function decodeReport(stream: Uint8Array): DecodeReport {
  if (stream.length < HEADER_BYTES) return { header: null, data: null, checksum: null, failedAt: 'too-short' };
  const header = checkHeader(stream[0], stream[1]);
  if (!header.ok) return { header, data: null, checksum: null, failedAt: 'header' };
  const inflated = inflate(stream, HEADER_BYTES);
  if (!inflated) return { header, data: null, checksum: null, failedAt: 'body' };
  const computed = toBigEndian(adler32(inflated.data));
  const rest = stream.subarray(inflated.next);
  const ok = sameBytes(rest, computed);
  return { header, data: inflated.data, checksum: { computed, rest, ok }, failedAt: ok ? null : 'checksum' };
}

/** Los datos del flujo, o null donde la referencia devuelve `None`. */
export function decode(stream: Uint8Array): Uint8Array | null {
  const report = decodeReport(stream);
  return report.failedAt === null ? report.data : null;
}
