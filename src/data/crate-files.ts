// Los archivos del crate `roots`, el de la raíz cuadrática. Las cantidades de líneas
// salen de snippets/manifest.json, y `npm run check:snippets` las compara con el
// repo oficial en el commit fijado.
import manifest from '../../snippets/manifest.json';
import type { Localized } from '../lib/locale';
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
  role: Localized;
  /** El id del fragmento registrado que se muestra como vista previa, si hay uno. */
  snippet?: string;
  href: string;
}

function file(path: string, reader: Reader, role: Localized, snippet?: string): CrateFile {
  const entry = manifest.files.find((f) => f.source === CRATE + path);
  if (!entry) throw new Error(`Falta ${path} en la lista "files" de snippets/manifest.json`);
  return { path, lines: entry.lines, reader, role, snippet, href: rattleSource(CRATE + path) };
}

export const CRATE_FILES: readonly CrateFile[] = [
  file('BUILD.bazel', 'you', { es: 'Dice qué es el crate: una biblioteca de Rattle que se llama roots.', en: 'Says what the crate is: a Rattle library called roots.' }, 'quadratic-build'),
  file(
    'src/lib.rt',
    'you',
    { es: 'El código, con sus contratos. Tiene tres funciones; root es la primera. De acá te alcanza con leer los contratos.', en: 'The code, with its contracts. It has three functions, and root is the first. Here you only need to read the contracts.' },
    'quadratic-root',
  ),
  file(
    'specs/Lib.antt',
    'you',
    { es: 'La especificación de referencia, en AnTT: las palabras que usan los contratos, como IsModerate o root.', en: 'The reference specification, in AnTT: the words the contracts use, such as IsModerate or root.' },
    'quadratic-specs',
  ),
  file('proofs/Lib.antt', 'machine', { es: 'El índice de las demostraciones: junta los otros tres archivos y demuestra la única meta de exponent, la tercera función.', en: 'The index of the proofs: it brings together the other three files and proves the only goal of exponent, the third function.' }),
  file(
    'proofs/Root.antt',
    'machine',
    { es: 'Las metas de root y de root_or_nan: un registro con un campo por cada meta.', en: 'The goals of root and root_or_nan: a record with one field per goal.' },
    'quadratic-proof-root',
  ),
  file('proofs/NoNan.antt', 'machine', { es: 'Los lemas de fondo: por qué cada operación da un número y no un NaN.', en: 'The underlying lemmas: why each operation gives a number and not a NaN.' }),
  file('proofs/Values.antt', 'machine', { es: 'Un lema sobre bits para la tercera función: el exponente de un NaN es todo unos.', en: "A lemma about bits for the third function: a NaN's exponent is all ones." }),
];

export function totalLines(reader: Reader): number {
  return CRATE_FILES.filter((f) => f.reader === reader).reduce((total, f) => total + f.lines, 0);
}
