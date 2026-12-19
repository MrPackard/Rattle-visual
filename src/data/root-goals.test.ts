import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { segmentLines, sliceLines } from '../lib/marks';
import { BODY_LINES, BODY_MARKS, GOALS, goalsUsing } from './root-goals';

const read = (name: string) => readFileSync(new URL(`../../snippets/rattle/${name}`, import.meta.url), 'utf8');
const proof = read('quadratic-proof-root.antt').split('\n');
const body = sliceLines(read('quadratic-root.rt'), ...BODY_LINES);

/** Los campos del registro, tal como están en el fragmento oficial: nombre y línea donde empieza. */
const fields = proof.flatMap((line, index) => {
  const match = /^ {2}([\w-]+) = /.exec(line);
  return match ? [{ name: match[1], line: index + 1 }] : [];
});

describe('las metas de root', () => {
  it('son los 12 campos del registro oficial, en el mismo orden', () => {
    expect(fields).toHaveLength(12);
    expect(GOALS.map((goal) => goal.name)).toEqual(fields.map((field) => field.name));
  });

  it('cada una apunta a las líneas de su campo', () => {
    GOALS.forEach((goal, index) => {
      const next = fields[index + 1]?.line ?? proof.indexOf('}') + 1;
      expect(goal.lines, goal.name).toEqual([fields[index].line, next - 1]);
    });
  });

  it('cada una nombra una parte del cuerpo que existe', () => {
    const marks = new Set(BODY_MARKS.map((mark) => mark.id));
    for (const goal of GOALS) expect(marks.has(goal.mark), goal.name).toBe(true);
    for (const mark of marks) expect(GOALS.some((goal) => goal.mark === mark), mark).toBe(true);
  });

  it('las marcas están en el código oficial y no se pisan', () => {
    const lines = segmentLines(body, BODY_MARKS);
    expect(lines.map((segments) => segments.map((s) => s.text).join('')).join('\n')).toBe(body);
    expect(lines.flat().filter((s) => s.mark)).toHaveLength(BODY_MARKS.length);
  });

  it('cada lema que se nombra aparece en el campo de su meta', () => {
    for (const goal of GOALS) {
      if (!goal.lemma) continue;
      const field = proof.slice(goal.lines[0] - 1, goal.lines[1]).join('\n');
      expect(field, goal.name).toContain(`${goal.lemma.name} (`);
    }
  });

  it('solo las metas 10 y 12 usan que a no es cero', () => {
    expect(goalsUsing('nonzero-a')).toEqual([10, 12]);
    expect(goalsUsing('moderate-a')).toHaveLength(8);
  });

  it('los datos que anota el compilador son los que nombra cada campo', () => {
    // root_is y not_negative son ayudantes del mismo archivo (Root.antt, líneas 28 a 33)
    // y los dos usan known.discriminant.is.
    const namesDiscriminant = /known\.discriminant\.is|root_is|not_negative/;

    for (const goal of GOALS) {
      const field = proof.slice(goal.lines[0] - 1, goal.lines[1]).join('\n');
      expect(goal.uses.includes('discriminant-is'), goal.name).toBe(namesDiscriminant.test(field));
      expect(goal.uses.includes('range-a'), goal.name).toBe(field.includes('known.ranges.a.0'));
    }
    expect(goalsUsing('discriminant-is')).toEqual([5, 7, 8, 10, 11, 12]);
    expect(goalsUsing('range-a')).toEqual([10, 12]);
  });
});
