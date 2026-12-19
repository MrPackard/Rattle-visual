// El decodificador de referencia de DEFLATE que el ejemplo de zlib del repo de Rattle usa como
// especificación, traducido a TypeScript función por función y casi siempre con los mismos nombres:
// rattle/examples/zlib/format/src/{bits,huffman,tables,deflate}.rt.
// Es lento a propósito, igual que el original: para leer un símbolo prueba los códigos de
// a uno. No es el código de Rattle: es una copia a mano, y zlib-inflate.test.ts la compara
// con la zlib de Node en cuerpos válidos y en cuerpos con bits rotos.

// ---- bits.rt: los bytes como una fila de bits

/** Los bits que faltan leer: los de `bytes` a partir del bit número `position`. */
interface Bits {
  readonly bytes: Uint8Array;
  readonly position: number;
}

/** Lo que un paso leyó y los bits que deja. Un paso da null si la entrada está mal o se termina antes. */
interface Parsed<T> {
  readonly value: T;
  readonly rest: Bits;
}

const BYTE_BITS = 8;

/** Los bits de `bytes` desde el byte número `at`. */
function bits(bytes: Uint8Array, at: number): Bits {
  return { bytes, position: at * BYTE_BITS };
}

/** El bit que está `ahead` lugares más adelante, o null si los bytes se terminan antes. El bit más bajo de cada byte va primero. */
function bitAt(input: Bits, ahead: number): number | null {
  const position = input.position + ahead;
  if (position >= input.bytes.length * BYTE_BITS) return null;
  return (input.bytes[Math.floor(position / BYTE_BITS)] >> position % BYTE_BITS) & 1;
}

function skip(input: Bits, count: number): Bits {
  return { bytes: input.bytes, position: input.position + count };
}

/** Un número de `k` bits, el más bajo primero. */
function number(input: Bits, k: number): Parsed<number> | null {
  let value = 0;
  for (let place = 0; place < k; place += 1) {
    const bit = bitAt(input, place);
    if (bit === null) return null;
    value += bit << place;
  }
  return { value, rest: skip(input, k) };
}

/** Lee exactamente esos bits, o falla. */
function expect(input: Bits, word: readonly number[]): Bits | null {
  return word.every((wanted, i) => bitAt(input, i) === wanted) ? skip(input, word.length) : null;
}

/** El primer byte del que no se leyó ningún bit. */
function wholeBytes(input: Bits): number {
  return Math.ceil(input.position / BYTE_BITS);
}

/** Los `k` bits bajos de `v`, el más alto primero. */
function msb(k: number, v: number): number[] {
  return Array.from({ length: k }, (_, i) => (v >> (k - 1 - i)) & 1);
}

// ---- huffman.rt: un código de prefijos, dado por el largo del código de cada símbolo

const MAX_CODE_BITS = 15;

/** Cuántos de los primeros `upTo` símbolos tienen el largo `n`. */
function count(lengths: readonly number[], n: number, upTo = lengths.length): number {
  let total = 0;
  for (let v = 0; v < upTo; v += 1) if (lengths[v] === n) total += 1;
  return total;
}

/** Paso 1: cuántos códigos hay de cada largo. El largo 0 dice que el símbolo no tiene código. */
function blCount(lengths: readonly number[], length: number): number {
  return length === 0 ? 0 : count(lengths, length);
}

/** Paso 2: el código más chico de cada largo. */
function nextCode(lengths: readonly number[], length: number): number {
  let code = 0;
  for (let shorter = 0; shorter < length; shorter += 1) code = (code + blCount(lengths, shorter)) * 2;
  return code;
}

/** Paso 3: los símbolos de un mismo largo tienen códigos consecutivos. */
function codeOf(lengths: readonly number[], v: number): number {
  return nextCode(lengths, lengths[v]) + count(lengths, lengths[v], v);
}

/** Los largos, con el código de cada símbolo ya calculado, tal como aparece en el flujo. */
interface Code {
  readonly lengths: readonly number[];
  readonly words: readonly (readonly number[])[];
}

function newCode(lengths: readonly number[]): Code {
  return { lengths, words: lengths.map((length, v) => msb(length, codeOf(lengths, v))) };
}

/** El símbolo cuyo código viene ahora. */
function symbol(code: Code, input: Bits): Parsed<number> | null {
  for (let v = 0; v < code.lengths.length; v += 1) {
    const rest = code.lengths[v] === 0 ? null : expect(input, code.words[v]);
    if (rest) return { value: v, rest };
  }
  return null;
}

/** La suma de Kraft por 2^15: un código de `length` bits usa 2^(15 - length) de las tiras de 15 bits. */
function used(lengths: readonly number[]): number {
  return lengths.reduce((total, length) => (length === 0 ? total : total + ((1 << MAX_CODE_BITS) >> length)), 0);
}

function isComplete(lengths: readonly number[]): boolean {
  return used(lengths) === 1 << MAX_CODE_BITS;
}

/** Un solo código, de un bit. */
function isLone(lengths: readonly number[]): boolean {
  return used(lengths) === 1 << (MAX_CODE_BITS - 1) && count(lengths, 1) === 1;
}

function isEmpty(lengths: readonly number[]): boolean {
  return used(lengths) === 0;
}

// ---- tables.rt: las tablas de la RFC 1951

const LENGTH_BASES = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
const LENGTH_EXTRAS = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
const DISTANCE_BASES = [
  1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289,
  16385, 24577,
];
const DISTANCE_EXTRAS = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
const LENGTH_CODE_ORDER = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];

// ---- deflate.rt: a qué se decodifica un flujo DEFLATE

const END_OF_BLOCK = 256;
const FIRST_LENGTH_SYMBOL = 257;
const LAST_LENGTH_SYMBOL = 285;
const LAST_DISTANCE_SYMBOL = 29;
const STORED_CHECK = 0xffff;

const repeat = (value: number, times: number): number[] => Array.from({ length: times }, () => value);

/** Lo que salió de descomprimir, y el primer byte del que `inflate` no leyó ningún bit. */
export interface Inflated {
  readonly data: Uint8Array;
  readonly next: number;
}

/** Descomprime el flujo DEFLATE que empieza en el byte `from`. Da null donde la referencia da `None`. */
export function inflate(bytes: Uint8Array, from = 0): Inflated | null {
  const done = blocks(bits(bytes, from));
  return done ? { data: Uint8Array.from(done.value), next: wholeBytes(done.rest) } : null;
}

function blocks(start: Bits): Parsed<readonly number[]> | null {
  let out: readonly number[] = [];
  let input = start;
  for (;;) {
    const bfinal = number(input, 1);
    const btype = bfinal && number(bfinal.rest, 2);
    const done = btype && block(btype.value, out, btype.rest);
    if (!bfinal || !done) return null;
    out = done.value;
    input = done.rest;
    if (bfinal.value === 1) return done;
  }
}

/** Recibe la salida hasta acá y la devuelve con los bytes del bloque agregados. */
function block(btype: number, out: readonly number[], input: Bits): Parsed<readonly number[]> | null {
  if (btype === 0) return stored(out, input);
  if (btype === 1) return symbols(FIXED_LITERALS, FIXED_DISTANCES, out, input);
  if (btype !== 2) return null;
  const codes = header(input);
  return codes && symbols(codes.value.literals, codes.value.distances, out, codes.rest);
}

/** Un bloque guardado: el largo, su complemento y los bytes tal cual. */
function stored(out: readonly number[], start: Bits): Parsed<readonly number[]> | null {
  const aligned = bits(start.bytes, wholeBytes(start));
  const length = number(aligned, 16);
  const check = length && number(length.rest, 16);
  if (!length || !check || length.value + check.value !== STORED_CHECK) return null;
  const grown = [...out];
  let input = check.rest;
  for (let i = 0; i < length.value; i += 1) {
    const byte = number(input, 8);
    if (!byte) return null;
    grown.push(byte.value);
    input = byte.rest;
  }
  return { value: grown, rest: input };
}

/** Datos comprimidos: letras sueltas y coincidencias, hasta el símbolo de fin de bloque. */
function symbols(literals: Code, distances: Code, out: readonly number[], start: Bits): Parsed<readonly number[]> | null {
  const grown = [...out];
  let input = start;
  for (;;) {
    const s = symbol(literals, input);
    if (!s) return null;
    if (s.value === END_OF_BLOCK) return { value: grown, rest: s.rest };
    if (s.value < END_OF_BLOCK) {
      grown.push(s.value);
      input = s.rest;
      continue;
    }
    const length = matchLength(s.value, s.rest);
    const distanceSymbol = length && symbol(distances, length.rest);
    const distance = distanceSymbol && matchDistance(distanceSymbol.value, distanceSymbol.rest);
    if (!length || !distance || distance.value > grown.length) return null;
    // De a un byte, para que una coincidencia pueda copiarse a sí misma.
    for (let i = 0; i < length.value; i += 1) grown.push(grown[grown.length - distance.value]);
    input = distance.rest;
  }
}

function matchLength(s: number, input: Bits): Parsed<number> | null {
  if (s > LAST_LENGTH_SYMBOL) return null;
  const extra = number(input, LENGTH_EXTRAS[s - FIRST_LENGTH_SYMBOL]);
  return extra && { value: LENGTH_BASES[s - FIRST_LENGTH_SYMBOL] + extra.value, rest: extra.rest };
}

function matchDistance(s: number, input: Bits): Parsed<number> | null {
  if (s > LAST_DISTANCE_SYMBOL) return null;
  const extra = number(input, DISTANCE_EXTRAS[s]);
  return extra && { value: DISTANCE_BASES[s] + extra.value, rest: extra.rest };
}

// Los códigos fijos (RFC 1951, 3.2.6). Son siempre los mismos: se arman una sola vez.
const FIXED_LITERALS = newCode([...repeat(8, 144), ...repeat(9, 112), ...repeat(7, 24), ...repeat(8, 8)]);
const FIXED_DISTANCES = newCode(repeat(5, 32));

interface BlockCodes {
  readonly literals: Code;
  readonly distances: Code;
}

/** Los códigos propios de un bloque (3.2.7): el de letras y largos, y el de distancias. */
function header(start: Bits): Parsed<BlockCodes> | null {
  const hlit = number(start, 5);
  const hdist = hlit && number(hlit.rest, 5);
  const hclen = hdist && number(hdist.rest, 4);
  if (!hlit || !hdist || !hclen) return null;
  const literalCount = hlit.value + 257;
  const distanceCount = hdist.value + 1;
  if (literalCount > 286 || distanceCount > 30) return null;

  const lengthCode = lengthCodeLengths(hclen.value + 4, hclen.rest);
  if (!lengthCode || !isComplete(lengthCode.value)) return null;
  const lengths = runs(newCode(lengthCode.value), literalCount + distanceCount, lengthCode.rest);
  if (!lengths) return null;

  const literals = lengths.value.slice(0, literalCount);
  const distances = lengths.value.slice(literalCount);
  if (!(isComplete(literals) || isLone(literals)) || literals[END_OF_BLOCK] === 0) return null;
  if (!(isComplete(distances) || isLone(distances) || isEmpty(distances))) return null;
  return { value: { literals: newCode(literals), distances: newCode(distances) }, rest: lengths.rest };
}

/** Los largos del código con el que vienen escritos los otros largos, en el orden en que llegan. */
function lengthCodeLengths(arriving: number, start: Bits): Parsed<readonly number[]> | null {
  const lengthCode = repeat(0, LENGTH_CODE_ORDER.length);
  let input = start;
  for (let i = 0; i < arriving; i += 1) {
    const length = number(input, 3);
    if (!length) return null;
    lengthCode[LENGTH_CODE_ORDER[i]] = length.value;
    input = length.rest;
  }
  return { value: lengthCode, rest: input };
}

/** Los largos de los dos códigos juntos. Una repetición puede cruzar de uno al otro. */
function runs(code: Code, total: number, start: Bits): Parsed<readonly number[]> | null {
  let lengths: readonly number[] = [];
  let input = start;
  for (;;) {
    const s = symbol(code, input);
    const more = s && run(lengths, s.value, s.rest);
    if (!more) return null;
    lengths = [...lengths, ...more.value];
    input = more.rest;
    if (lengths.length > total) return null;
    if (lengths.length === total) return { value: lengths, rest: input };
  }
}

/** Los largos que representa un símbolo: uno solo, o una repetición. */
function run(before: readonly number[], s: number, input: Bits): Parsed<readonly number[]> | null {
  if (s <= MAX_CODE_BITS) return { value: [s], rest: input };
  if (s === 16) {
    const times = before.length === 0 ? null : number(input, 2);
    return times && { value: repeat(before[before.length - 1], 3 + times.value), rest: times.rest };
  }
  const times = s === 17 ? number(input, 3) : number(input, 7);
  return times && { value: repeat(0, (s === 17 ? 3 : 11) + times.value), rest: times.rest };
}
