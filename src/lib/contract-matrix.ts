// El contrato de `decompress` (examples/zlib/zip/src/lib.rt), leído cláusula por
// cláusula: para cada situación real, qué respuestas deja pasar.

/** Lo que el flujo es en realidad, según el decodificador de referencia. */
export type Reality = 'fits' | 'too-big' | 'corrupt';
export type Answer = 'ok' | 'invalid' | 'too-small';

export const REALITIES: readonly Reality[] = ['fits', 'too-big', 'corrupt'];
export const ANSWERS: readonly Answer[] = ['ok', 'invalid', 'too-small'];

interface Scenario {
  /** Cuántos bytes decodifica la referencia, o null si el flujo no es válido (`twin.decode` da None). */
  decoded: number | null;
  /** El tamaño del buffer de salida (`length out.new`). */
  room: number;
}

const SCENARIOS: Record<Reality, Scenario> = {
  fits: { decoded: 10, room: 16 },
  'too-big': { decoded: 10, room: 4 },
  corrupt: { decoded: null, room: 16 },
};

function clauseHolds(answer: Answer, { decoded, room }: Scenario): boolean {
  // Ok n: n ≤ length out.new, y la referencia decodifica a los primeros n bytes de out.
  if (answer === 'ok') return decoded !== null && decoded <= room;
  // Err Invalid: la referencia da None.
  if (answer === 'invalid') return decoded === null;
  // Err TooSmall: para todo `all`, si la referencia decodifica a `all`, el buffer es más chico.
  // Si la referencia da None no existe ningún `all`, y la cláusula vale sola.
  return decoded === null || room < decoded;
}

export function allows(reality: Reality, answer: Answer): boolean {
  return clauseHolds(answer, SCENARIOS[reality]);
}
