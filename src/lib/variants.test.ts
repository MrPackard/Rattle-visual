import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { findVariant, parseVariants, shellWords } from './variants';

const script = readFileSync(new URL('../../snippets/rattle/quadratic-variants.sh', import.meta.url), 'utf8');
const cases = parseVariants(script);

describe('shellWords', () => {
  it('respeta comillas simples y dobles', () => {
    expect(shellWords(`edit $source '& 2047' '& 4095'`)).toEqual(['edit', '$source', '& 2047', '& 4095']);
    expect(shellWords(`proves quadratic "reading a NaN's bits twice"`)).toEqual([
      'proves',
      'quadratic',
      "reading a NaN's bits twice",
    ]);
  });

  it('deja pasar una cadena vacía', () => {
    expect(shellWords(`edit a.rt ' & (a != 0.0)' ''`)).toEqual(['edit', 'a.rt', ' & (a != 0.0)', '']);
  });
});

describe('parseVariants sobre el script oficial', () => {
  it('encuentra los 14 casos, mitad y mitad', () => {
    expect(cases).toHaveLength(14);
    expect(cases.filter((c) => c.verdict === 'proves')).toHaveLength(7);
    expect(cases.filter((c) => c.verdict === 'fails')).toHaveLength(7);
  });

  it('resuelve las variables del script', () => {
    const harmless = findVariant(cases, 'naming the least discriminant');
    expect(harmless.verdict).toBe('proves');
    expect(harmless.edits).toEqual([
      {
        file: 'quadratic/roots/src/lib.rt',
        before: 'if discriminant < 0.0',
        after: 'let least = 0.0; if discriminant < least',
      },
      { file: 'quadratic/roots/proofs/Root.antt', before: 'discriminant-lt0', after: 'discriminant-least' },
    ]);
    expect(harmless.lines).toEqual([5, 7]);
  });

  it('guarda los textos que el primer error tiene que contener', () => {
    expect(findVariant(cases, 'the square root of a number that may be negative').reasons).toEqual(['not_negative']);
    expect(findVariant(cases, 'letting a be 0').reasons).toEqual(['asks for `IsNonzero a`']);
    expect(findVariant(cases, 'claiming another status').reasons).toEqual(['main-ensures-as-written', 'TypeMismatch']);
    expect(findVariant(cases, "claiming to end, when its callees' contracts don't").reasons).toEqual([
      'missing field',
      'root-ends',
    ]);
  });

  it('sacar el chequeo de a edita el código y la especificación', () => {
    const removed = findVariant(cases, 'letting a be 0');
    expect(removed.verdict).toBe('fails');
    expect(removed.program).toBe('quadratic/solve');
    expect(removed.edits.map((e) => [e.file, e.before, e.after])).toEqual([
      ['quadratic/solve/src/main.rt', ' & (a != 0.0)', ''],
      ['quadratic/solve/specs/Lib.antt', ' && not (eq a zero)', ''],
    ]);
  });

  it('el caso de la memoria no usa edit', () => {
    const memory = findVariant(cases, 'running out of memory before it reads anything');
    expect(memory.verdict).toBe('proves');
    expect(memory.edits).toEqual([]);
  });

  it('falla si le piden un caso que no existe', () => {
    expect(() => findVariant(cases, 'no existe')).toThrow('No hay un caso');
  });
});

describe('parseVariants sobre scripts armados a mano', () => {
  it('una variable puede tener un signo igual en su valor', () => {
    const [only] = parseVariants("local flags=--mode=fast\nedit $flags 'a' 'b'\nproves prog \"un caso\"");

    expect(only.edits).toEqual([{ file: '--mode=fast', before: 'a', after: 'b' }]);
    expect(only.lines).toEqual([2, 3]);
  });

  it('un fails guarda los textos que tiene que tener el error', () => {
    const [only] = parseVariants("edit a.rt 'x' 'y'\nfails prog 'un caso' 'primer texto' 'segundo texto'");

    expect(only).toMatchObject({ verdict: 'fails', program: 'prog', title: 'un caso', reasons: ['primer texto', 'segundo texto'] });
  });

  it('lee igual un script con finales de línea de Windows', () => {
    expect(parseVariants("edit a.rt 'x' 'y'\r\nproves prog 'un caso'\r\n")).toHaveLength(1);
  });

  it('falla con un mensaje claro si a un comando le faltan argumentos o una variable no existe', () => {
    expect(() => parseVariants("edit a.rt 'solo uno'")).toThrow('le faltan argumentos en la línea 1');
    expect(() => parseVariants('proves prog')).toThrow('le faltan argumentos en la línea 1');
    expect(() => parseVariants("edit $nadie 'x' 'y'")).toThrow('Variable sin definir en la línea 1');
  });
});
