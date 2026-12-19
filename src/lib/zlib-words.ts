// Las explicaciones en castellano del laboratorio de bytes de la sección 02, separadas
// de la página para poder testearlas.
import type { ChecksumCheck, DecodeFailure } from './zlib-decode';
import { toHex } from './zlib-format';
import type { ClauseChecks, StepState } from './zlib-lab';

const CHECKSUM_BYTES = 4;
const SKIPPED = 'No se llega: un paso anterior ya devolvió None.';

export function hex(bytes: Uint8Array): string {
  return [...bytes].map(toHex).join(' ');
}

export function plural(count: number): string {
  return `${count} ${count === 1 ? 'byte' : 'bytes'}`;
}

/** Qué pasó al descomprimir el cuerpo. `isYours`: lo que salió es el texto de quien lee. */
export function bodyText(state: StepState, decoded: Uint8Array | null, isYours: boolean): string {
  if (state === 'skipped') return SKIPPED;
  if (state === 'bad' || !decoded) return 'No se puede descomprimir: lo que sigue al encabezado no es un cuerpo DEFLATE válido.';
  if (!isYours) return 'Se descomprime sin error, pero lo que sale ya no es tu texto. Este paso no se da cuenta.';
  return `Se descomprime bien: ${decoded.length === 1 ? 'sale' : 'salen'} ${plural(decoded.length)}.`;
}

function restText(rest: Uint8Array): string {
  if (rest.length === CHECKSUM_BYTES) return `Lo que queda del flujo: ${hex(rest)}.`;
  if (rest.length === 0) return 'Después del cuerpo no queda ningún byte, y tendrían que quedar justo esos 4.';
  return `Después del cuerpo ${rest.length === 1 ? 'queda' : 'quedan'} ${plural(rest.length)}, y tendrían que quedar justo esos 4.`;
}

/** Qué pasó al comparar lo que queda del flujo con el Adler-32 de lo que salió. */
export function checksumText(state: StepState, checksum: ChecksumCheck | null): string {
  if (state === 'skipped' || !checksum) return SKIPPED;
  return `Adler-32 de lo que salió: ${hex(checksum.computed)}. ${restText(checksum.rest)} ${checksum.ok ? 'Coinciden.' : 'No coinciden.'}`;
}

/** La frase que acompaña el resultado de `decode`. `isChanged`: el lector rompió algún byte. */
export function resultText(isSome: boolean, isYours: boolean, isChanged: boolean): string {
  if (!isSome) return 'Para la especificación, este flujo no es válido.';
  if (!isYours) return 'El flujo es válido, pero adentro hay otros datos:';
  if (isChanged) return 'El flujo cambió y aun así decodifica a tu texto: ese cambio no altera el resultado.';
  return 'El flujo es válido y adentro están estos datos:';
}

/** Los datos decodificados como texto. Si no son los del lector, también en hexadecimal: pueden no verse. */
export function decodedText(data: Uint8Array, isYours: boolean): string {
  if (data.length === 0) return '(nada: cero bytes)';
  const text = new TextDecoder().decode(data);
  return isYours ? text : `${text} · en hexadecimal: ${hex(data)}`;
}

const FAILED_STEP: Record<DecodeFailure, string> = {
  'too-short': 'el paso 1: el flujo no llega a tener los 2 bytes del encabezado',
  header: 'el paso 1, el encabezado',
  body: 'el paso 2, el cuerpo',
  checksum: 'el paso 3, el checksum',
};

/** El resultado en una frase, para anunciarlo a un lector de pantalla. `changed`: cuántos bytes cambió el lector. */
export function summaryText(failedAt: DecodeFailure | null, changed: number): string {
  const context = changed === 0 ? 'Sin cambios' : `Con ${plural(changed)} ${changed === 1 ? 'cambiado' : 'cambiados'}`;
  const outcome = failedAt === null ? 'Some: pasan los tres pasos' : `None: falla ${FAILED_STEP[failedAt]}`;
  return `${context}, decode devuelve ${outcome}.`;
}

export interface ClauseDetails {
  decodes: string;
  short: string;
  window: string;
}

/** El detalle de cada cláusula de `compress` para un flujo: los números que se comparan y si se cumple. */
export function clauseDetails(checks: ClauseChecks, stream: Uint8Array): ClauseDetails {
  const holds = (ok: boolean) => (ok ? 'se cumple.' : 'no se cumple.');
  return {
    decodes: checks.decodes ? 'Se cumple.' : 'No se cumple.',
    short: `${stream.length} ≤ ${checks.bound}: ${holds(checks.short)}`,
    window: `Es 0x${toHex(stream[0])}: ${holds(checks.window)}`,
  };
}

/** Los tres tamaños que comparan las barras, en una frase. */
export function sizesText(text: number, stream: number, bound: number): string {
  return `Tu texto ocupa ${plural(text)}, el flujo ${plural(stream)} y el máximo que permite el contrato es ${plural(bound)}.`;
}
