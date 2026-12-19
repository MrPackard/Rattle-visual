// La lógica del laboratorio de bytes de la sección 02, separada de la página para poder
// testearla: en qué zona cae cada byte, cómo se rompe uno, las cuentas del encabezado
// y si un flujo cumple las tres cláusulas del contrato de `compress`.
import { CMF, sameBytes, storedSize } from './zlib-format';
import type { DecodeFailure } from './zlib-decode';

export type Zone = 'header' | 'body' | 'trailer';

const HEADER_BYTES = 2;
const TRAILER_BYTES = 4;

/** La zona de un byte: 2 de encabezado al principio, 4 de checksum al final y el cuerpo en el medio. */
export function zoneOf(index: number, length: number): Zone {
  if (index < HEADER_BYTES) return 'header';
  return index >= length - TRAILER_BYTES ? 'trailer' : 'body';
}

/** Las mismas posiciones con `index` agregada, o sin ella si ya estaba. No cambia el conjunto que recibe. */
export function toggled(positions: ReadonlySet<number>, index: number): Set<number> {
  const next = new Set(positions);
  if (!next.delete(index)) next.add(index);
  return next;
}

/** Una copia del flujo con un bit cambiado en cada byte elegido. */
export function flipBits(stream: Uint8Array, flipped: ReadonlySet<number>): Uint8Array {
  return stream.map((byte, i) => (flipped.has(i) ? byte ^ 1 : byte));
}

export interface HeaderSums {
  /** cmf % 16: tiene que dar 8. */
  method: number;
  /** cmf / 16: tiene que dar 7 o menos. */
  window: number;
  /** (cmf * 256 + flg) % 31: tiene que dar 0. */
  check: number;
  /** flg / 32 % 2: tiene que dar 0. */
  dictionary: number;
}

/** Los cuatro números que compara `is_header`, para mostrarlos al lado de cada condición. */
export function headerSums(cmf: number, flg: number): HeaderSums {
  return {
    method: cmf % 16,
    window: Math.floor(cmf / 16),
    check: (cmf * 256 + flg) % 31,
    dictionary: Math.floor(flg / 32) % 2,
  };
}

export interface ClauseChecks {
  /** `decodes`: decodificar el flujo devuelve los datos. */
  decodes: boolean;
  /** `short`: el flujo no ocupa más que `bound`. */
  short: boolean;
  /** `window`: el primer byte es 0x78. */
  window: boolean;
  /** `stored_size` de los datos: lo máximo que permite `short`. */
  bound: number;
}

/** Las tres cláusulas de `compress`, chequeadas para un flujo y lo que salió de decodificarlo. */
export function checkClauses(data: Uint8Array, stream: Uint8Array, decoded: Uint8Array | null): ClauseChecks {
  const bound = storedSize(data.length);
  return {
    decodes: decoded !== null && sameBytes(decoded, data),
    short: stream.length <= bound,
    window: stream[0] === CMF,
    bound,
  };
}

export type StepState = 'ok' | 'bad' | 'skipped';

export interface StepStates {
  header: StepState;
  body: StepState;
  checksum: StepState;
  /** 'ok' si `decode` devuelve Some, 'bad' si devuelve None. */
  result: StepState;
}

const STEP_ORDER = ['header', 'body', 'checksum'] as const;

/** Cómo quedó cada paso de `decode`: los anteriores a la falla pasan y los posteriores no se alcanzan. */
export function stepStates(failedAt: DecodeFailure | null): StepStates {
  // Un flujo de menos de 2 bytes ni siquiera tiene encabezado.
  const failed = failedAt === 'too-short' ? 'header' : failedAt;
  const failIndex = failed ? STEP_ORDER.indexOf(failed) : STEP_ORDER.length;
  const stateAt = (index: number): StepState => (index < failIndex ? 'ok' : index === failIndex ? 'bad' : 'skipped');
  return { header: stateAt(0), body: stateAt(1), checksum: stateAt(2), result: failed ? 'bad' : 'ok' };
}

export interface LitLines {
  /** Las líneas de `decode` que se ejecutaron sin frenar nada. */
  on: readonly number[];
  /** La línea que devolvió None, o null si `decode` llegó a Some. */
  bad: number | null;
}

/** La primera y la última línea del cuerpo de `decode` en el fragmento registrado (snippets/rattle/zlib-decode.rt). */
const FIRST_DECODE_LINE = 4;
const LAST_DECODE_LINE = 9;
/** La línea de `decode` que devuelve None en cada falla. */
const FAILING_LINE: Record<DecodeFailure, number> = { 'too-short': 4, header: 5, body: 7, checksum: 8 };

/** Hasta dónde llega `decode`: las líneas que pasan y, si hay una, la que frena. */
export function decodeLines(failedAt: DecodeFailure | null): LitLines {
  const bad = failedAt === null ? null : FAILING_LINE[failedAt];
  const end = bad ?? LAST_DECODE_LINE + 1;
  return { on: Array.from({ length: end - FIRST_DECODE_LINE }, (_, i) => FIRST_DECODE_LINE + i), bad };
}
