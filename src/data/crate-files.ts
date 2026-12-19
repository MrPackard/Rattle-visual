// Los archivos del crate `roots`, el de la raíz cuadrática. Las cantidades de líneas
// salen de snippets/manifest.json, y `npm run check:snippets` las compara con el
// repo oficial en el commit fijado.
import manifest from '../../snippets/manifest.json';
import { rattleSource } from '../lib/sources';

const CRATE = 'rattle/tests/programs/quadratic/roots/';

/** Quién tiene que mirar el archivo para confiar en lo que el crate promete. */
export type Reader = 'you' | 'machine';

export interface CrateFile {
  /** Ruta dentro del crate. */
  path: string;
  lines: number;
  reader: Reader;
  /** Qué hay adentro, en una oración. */
  role: string;
  /** El id del fragmento registrado que se muestra como vista previa, si hay uno. */
  snippet?: string;
  href: string;
}

function file(path: string, reader: Reader, role: string, snippet?: string): CrateFile {
  const entry = manifest.files.find((f) => f.source === CRATE + path);
  if (!entry) throw new Error(`Falta ${path} en la lista "files" de snippets/manifest.json`);
  return { path, lines: entry.lines, reader, role, snippet, href: rattleSource(CRATE + path) };
}

export const CRATE_FILES: readonly CrateFile[] = [
  file('BUILD.bazel', 'you', 'Dice qué es el crate: una biblioteca de Rattle que se llama roots.', 'quadratic-build'),
  file(
    'src/lib.rt',
    'you',
    'El código, con sus contratos. Tiene tres funciones; root es la primera. De acá te alcanza con leer los contratos.',
    'quadratic-root',
  ),
  file(
    'specs/Lib.antt',
    'you',
    'La especificación de referencia, en AnTT: las palabras que usan los contratos, como IsModerate o root.',
    'quadratic-specs',
  ),
  file('proofs/Lib.antt', 'machine', 'El índice de las demostraciones: junta los otros tres archivos y demuestra la única meta de exponent, la tercera función.'),
  file(
    'proofs/Root.antt',
    'machine',
    'Las metas de root y de root_or_nan: un registro con un campo por cada meta.',
    'quadratic-proof-root',
  ),
  file('proofs/NoNan.antt', 'machine', 'Los lemas de fondo: por qué cada operación da un número y no un NaN.'),
  file('proofs/Values.antt', 'machine', 'Un lema sobre bits para la tercera función: el exponente de un NaN es todo unos.'),
];

export function totalLines(reader: Reader): number {
  return CRATE_FILES.filter((f) => f.reader === reader).reduce((total, f) => total + f.lines, 0);
}
