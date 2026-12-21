// Las explicaciones del laboratorio de bytes de la sección 02, en los dos idiomas y
// separadas de la página para poder testearlas.
import { translator, type Locale, type Localized } from './locale';
import type { ChecksumCheck, DecodeFailure } from './zlib-decode';
import { toHex } from './zlib-format';
import type { ClauseChecks, StepState } from './zlib-lab';

const CHECKSUM_BYTES = 4;
const SKIPPED: Localized = {
  es: 'No se llega: un paso anterior ya devolvió None.',
  en: 'Not reached: an earlier step already returned None.',
};

export function hex(bytes: Uint8Array): string {
  return [...bytes].map(toHex).join(' ');
}

/** "1 byte" o "2 bytes": igual en los dos idiomas. */
export function plural(count: number): string {
  return `${count} ${count === 1 ? 'byte' : 'bytes'}`;
}

/** Qué pasó al descomprimir el cuerpo. `isYours`: lo que salió es el texto de quien lee. */
export function bodyText(state: StepState, decoded: Uint8Array | null, isYours: boolean, locale: Locale): string {
  const t = translator(locale);
  if (state === 'skipped') return SKIPPED[locale];
  if (state === 'bad' || !decoded) {
    return t(
      'No se puede descomprimir: lo que sigue al encabezado no es un cuerpo DEFLATE válido.',
      "It can't be decompressed: what follows the header isn't a valid DEFLATE body.",
    );
  }
  if (!isYours) {
    return t(
      'Se descomprime sin error, pero lo que sale ya no es tu texto. Este paso no se da cuenta.',
      "It decompresses without an error, but what comes out is no longer your text. This step doesn't notice.",
    );
  }
  const size = plural(decoded.length);
  return t(
    `Se descomprime bien: ${decoded.length === 1 ? 'sale' : 'salen'} ${size}.`,
    `It decompresses fine: ${size} ${decoded.length === 1 ? 'comes' : 'come'} out.`,
  );
}

function restText(rest: Uint8Array, locale: Locale): string {
  const t = translator(locale);
  if (rest.length === CHECKSUM_BYTES) return t(`Lo que queda del flujo: ${hex(rest)}.`, `What is left of the stream: ${hex(rest)}.`);
  if (rest.length === 0) {
    return t(
      'Después del cuerpo no queda ningún byte, y tendrían que quedar justo esos 4.',
      'No bytes are left after the body, and there should be exactly those 4.',
    );
  }
  const isOne = rest.length === 1;
  return t(
    `Después del cuerpo ${isOne ? 'queda' : 'quedan'} ${plural(rest.length)}, y tendrían que quedar justo esos 4.`,
    `${plural(rest.length)} ${isOne ? 'is' : 'are'} left after the body, and there should be exactly those 4.`,
  );
}

/** Qué pasó al comparar lo que queda del flujo con el Adler-32 de lo que salió. */
export function checksumText(state: StepState, checksum: ChecksumCheck | null, locale: Locale): string {
  if (state === 'skipped' || !checksum) return SKIPPED[locale];
  const t = translator(locale);
  const start = t('Adler-32 de lo que salió', 'Adler-32 of what came out');
  const end = checksum.ok ? t('Coinciden.', 'They match.') : t('No coinciden.', "They don't match.");
  return `${start}: ${hex(checksum.computed)}. ${restText(checksum.rest, locale)} ${end}`;
}

/** La frase que acompaña el resultado de `decode`. `isChanged`: el lector rompió algún byte. */
export function resultText(isSome: boolean, isYours: boolean, isChanged: boolean, locale: Locale): string {
  const t = translator(locale);
  if (!isSome) return t('Para la especificación, este flujo no es válido.', "According to the specification, this stream isn't valid.");
  if (!isYours) return t('El flujo es válido, pero adentro hay otros datos:', 'The stream is valid, but it holds different data:');
  if (isChanged) {
    return t(
      'El flujo cambió y aun así decodifica a tu texto: ese cambio no altera el resultado.',
      "The stream changed and still decodes to your text: that change doesn't affect the result.",
    );
  }
  return t('El flujo es válido y adentro están estos datos:', 'The stream is valid and holds this data:');
}

/** Los datos decodificados como texto. Si no son los del lector, también en hexadecimal: pueden no verse. */
export function decodedText(data: Uint8Array, isYours: boolean, locale: Locale): string {
  const t = translator(locale);
  if (data.length === 0) return t('(nada: cero bytes)', '(nothing: zero bytes)');
  const text = new TextDecoder().decode(data);
  return isYours ? text : `${text} · ${t('en hexadecimal', 'in hexadecimal')}: ${hex(data)}`;
}

const FAILED_STEP: Record<DecodeFailure, Localized> = {
  'too-short': {
    es: 'el paso 1: el flujo no llega a tener los 2 bytes del encabezado',
    en: "step 1 fails: the stream doesn't even have the header's 2 bytes",
  },
  header: { es: 'el paso 1, el encabezado', en: 'step 1, the header, fails' },
  body: { es: 'el paso 2, el cuerpo', en: 'step 2, the body, fails' },
  checksum: { es: 'el paso 3, el checksum', en: 'step 3, the checksum, fails' },
};

/** El resultado en una frase, para anunciarlo a un lector de pantalla. `changed`: cuántos bytes cambió el lector. */
export function summaryText(failedAt: DecodeFailure | null, changed: number, locale: Locale): string {
  const t = translator(locale);
  const context =
    changed === 0
      ? t('Sin cambios', 'With no changes')
      : t(`Con ${plural(changed)} ${changed === 1 ? 'cambiado' : 'cambiados'}`, `With ${plural(changed)} changed`);
  const outcome =
    failedAt === null
      ? t('Some: pasan los tres pasos', 'Some: all three steps pass')
      : t(`None: falla ${FAILED_STEP[failedAt].es}`, `None: ${FAILED_STEP[failedAt].en}`);
  return `${context}, decode ${t('devuelve', 'returns')} ${outcome}.`;
}

export interface ClauseDetails {
  decodes: string;
  short: string;
  window: string;
}

/** El detalle de cada cláusula de `compress` para un flujo: los números que se comparan y si se cumple. */
export function clauseDetails(checks: ClauseChecks, stream: Uint8Array, locale: Locale): ClauseDetails {
  const t = translator(locale);
  const holds = (ok: boolean) => (ok ? t('se cumple.', 'it holds.') : t('no se cumple.', "it doesn't hold."));
  return {
    decodes: checks.decodes ? t('Se cumple.', 'It holds.') : t('No se cumple.', "It doesn't hold."),
    short: `${stream.length} ≤ ${checks.bound}: ${holds(checks.short)}`,
    window: `${t('Es', "It's")} 0x${toHex(stream[0])}: ${holds(checks.window)}`,
  };
}

/** Los tres tamaños que comparan las barras, en una frase. */
export function sizesText(text: number, stream: number, bound: number, locale: Locale): string {
  return translator(locale)(
    `Tu texto ocupa ${plural(text)}, el flujo ${plural(stream)} y el máximo que permite el contrato es ${plural(bound)}.`,
    `Your text takes ${plural(text)}, the stream ${plural(stream)}, and the most the contract allows is ${plural(bound)}.`,
  );
}
