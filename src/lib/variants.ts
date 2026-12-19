// Lee los casos de `check_quadratic` en tests/programs/variants.sh, el script con el
// que el repo de Rattle cambia sus programas a propósito y exige que cada cambio
// siga demostrando (`proves`) o deje de demostrar (`fails`). La página saca de acá
// los cambios y sus resultados, así no hay nada copiado a mano.

export interface VariantEdit {
  file: string;
  before: string;
  after: string;
}

export interface VariantCase {
  verdict: 'proves' | 'fails';
  /** El programa que se compila, relativo a tests/programs. */
  program: string;
  /** El título que le pone el script, en inglés. */
  title: string;
  /** Para `fails`: textos que el primer error tiene que contener. */
  reasons: string[];
  edits: VariantEdit[];
  /** Líneas del caso dentro del texto leído, contando desde 1. */
  lines: [number, number];
}

/** Parte una línea de bash en palabras: comillas simples, comillas dobles o texto suelto. */
export function shellWords(line: string): string[] {
  const words: string[] = [];
  const pattern = /'([^']*)'|"([^"]*)"|(\S+)/g;
  for (const match of line.matchAll(pattern)) {
    words.push(match[1] ?? match[2] ?? match[3]);
  }
  return words;
}

/** Las asignaciones de un `local a=1 b=2`. El valor es todo lo que sigue al primer signo igual. */
function readVariables(line: string): Record<string, string> {
  const assignments = shellWords(line).slice(1).filter((word) => word.includes('='));
  return Object.fromEntries(assignments.map((word) => [word.slice(0, word.indexOf('=')), word.slice(word.indexOf('=') + 1)]));
}

/** Los primeros `count` argumentos de un comando, o un error que nombra la línea si faltan. */
function need(args: readonly string[], count: number, command: string, lineNumber: number): string[] {
  if (args.length < count) throw new Error(`A "${command}" le faltan argumentos en la línea ${lineNumber}`);
  return args.slice(0, count);
}

export function parseVariants(script: string): VariantCase[] {
  const cases: VariantCase[] = [];
  let variables: Record<string, string> = {};
  let edits: VariantEdit[] = [];
  let firstLine: number | null = null;

  script.split('\n').forEach((raw, index) => {
    const [command, ...args] = shellWords(raw.trim());
    const lineNumber = index + 1;
    if (command === 'local' && raw.includes('=')) {
      variables = { ...variables, ...readVariables(raw.trim()) };
    } else if (command === 'edit') {
      const [file, before, after] = need(args, 3, command, lineNumber);
      const resolved = file.startsWith('$') ? variables[file.slice(1)] : file;
      if (resolved === undefined) throw new Error(`Variable sin definir en la línea ${lineNumber}: ${file}`);
      edits = [...edits, { file: resolved, before, after }];
      firstLine ??= lineNumber;
    } else if (command === 'proves' || command === 'fails') {
      const [program, title] = need(args, 2, command, lineNumber);
      const reasons = args.slice(2);
      cases.push({ verdict: command, program, title, reasons, edits, lines: [firstLine ?? lineNumber, lineNumber] });
      edits = [];
      firstLine = null;
    }
  });
  return cases;
}

export function findVariant(cases: readonly VariantCase[], title: string): VariantCase {
  const found = cases.find((c) => c.title === title);
  if (!found) throw new Error(`No hay un caso con el título: ${title}`);
  return found;
}
