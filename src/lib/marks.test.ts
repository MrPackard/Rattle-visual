import { describe, expect, it } from 'vitest';
import { segmentLines } from './marks';

const code = 'let d = b * b - 4.0 * a * c;\nSome((d.sqrt() - b) / (2.0 * a))\n';

describe('segmentLines', () => {
  it('sin marcas devuelve cada línea entera', () => {
    expect(segmentLines(code, [])).toEqual([
      [{ text: 'let d = b * b - 4.0 * a * c;' }],
      [{ text: 'Some((d.sqrt() - b) / (2.0 * a))' }],
    ]);
  });

  it('parte la línea alrededor de cada marca, en orden', () => {
    const [first] = segmentLines(code, [
      { id: 'times-c', line: 1, text: '* c' },
      { id: 'square', line: 1, text: 'b * b' },
    ]);
    expect(first).toEqual([
      { text: 'let d = ' },
      { text: 'b * b', mark: 'square' },
      { text: ' - 4.0 * a ' },
      { text: '* c', mark: 'times-c' },
      { text: ';' },
    ]);
  });

  it('elige la aparición que se le pide', () => {
    const [first] = segmentLines(code, [{ id: 'second-b', line: 1, text: 'b', occurrence: 2 }]);
    expect(first).toEqual([{ text: 'let d = b * ' }, { text: 'b', mark: 'second-b' }, { text: ' - 4.0 * a * c;' }]);
  });

  it('sin decir cuál, elige la primera aparición', () => {
    const [first] = segmentLines(code, [{ id: 'first-b', line: 1, text: 'b' }]);
    expect(first[0]).toEqual({ text: 'let d = ' });
    expect(first[1]).toEqual({ text: 'b', mark: 'first-b' });
  });

  it('falla si se pide una aparición que no existe o una marca sin texto', () => {
    expect(() => segmentLines(code, [{ id: 'x', line: 1, text: 'b', occurrence: 3 }])).toThrow('no encuentra');
    expect(() => segmentLines(code, [{ id: 'x', line: 1, text: '' }])).toThrow('no tiene texto');
  });

  it('lee igual un fragmento con finales de línea de Windows', () => {
    const windows = code.replace(/\n/g, '\r\n');
    expect(segmentLines(windows, [{ id: 'sqrt', line: 2, text: '.sqrt()' }])).toEqual(segmentLines(code, [{ id: 'sqrt', line: 2, text: '.sqrt()' }]));
  });

  it('unidos, los trozos dan el texto original', () => {
    const marks = [
      { id: 'sqrt', line: 2, text: '.sqrt()' },
      { id: 'minus', line: 1, text: '-' },
      { id: 'div', line: 2, text: '/' },
    ];
    const joined = segmentLines(code, marks).map((line) => line.map((s) => s.text).join(''));
    expect(joined.join('\n') + '\n').toBe(code);
  });

  it('conserva las líneas vacías', () => {
    expect(segmentLines('a\n\nb', [])).toEqual([[{ text: 'a' }], [{ text: '' }], [{ text: 'b' }]]);
  });

  it('falla si el texto no está, si la línea no existe o si dos marcas se pisan', () => {
    expect(() => segmentLines(code, [{ id: 'x', line: 1, text: 'no está' }])).toThrow('no encuentra');
    expect(() => segmentLines(code, [{ id: 'x', line: 9, text: 'b' }])).toThrow('no existe');
    expect(() =>
      segmentLines(code, [
        { id: 'x', line: 1, text: 'b * b' },
        { id: 'y', line: 1, text: '* b' },
      ]),
    ).toThrow('se pisa');
  });
});

describe('sliceLines', () => {
  it('devuelve las líneas pedidas, sin el salto final', async () => {
    const { sliceLines } = await import('./marks');
    expect(sliceLines('a\nb\nc\n', 2, 3)).toBe('b\nc');
    expect(sliceLines('a\nb\nc\n', 1, 1)).toBe('a');
    expect(sliceLines('a\r\nb\r\nc\r\n', 2, 3)).toBe('b\nc');
  });

  it('falla si el rango no existe', async () => {
    const { sliceLines } = await import('./marks');
    expect(() => sliceLines('a\nb\n', 2, 3)).toThrow('No hay líneas');
    expect(() => sliceLines('a\nb\n', 0, 1)).toThrow('No hay líneas');
  });
});
