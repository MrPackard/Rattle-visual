import { describe, expect, it } from 'vitest';
import manifest from '../../snippets/manifest.json';
import { rattleSource, snippetSource } from './sources';

const base = `https://github.com/${manifest.repo}/blob/${manifest.commit}/`;

describe('rattleSource', () => {
  it('apunta al repo oficial en el commit fijado', () => {
    expect(rattleSource('README.md')).toBe(`${base}README.md`);
    expect(manifest.commit).toMatch(/^[0-9a-f]{40}$/);
  });

  it('agrega una línea, o un rango de líneas', () => {
    expect(rattleSource('rattle/docs/GUIDE.md', 52)).toBe(`${base}rattle/docs/GUIDE.md#L52`);
    expect(rattleSource('rattle/docs/GUIDE.md', 199, 206)).toBe(`${base}rattle/docs/GUIDE.md#L199-L206`);
  });
});

describe('snippetSource', () => {
  it('lleva al archivo y a las líneas de cada fragmento registrado', () => {
    expect(manifest.snippets.length).toBeGreaterThan(0);

    for (const snippet of manifest.snippets) {
      const [from, to] = snippet.lines;

      expect(snippetSource(snippet.id), snippet.id).toBe(`${base}${snippet.source}#L${from}-L${to}`);
    }
  });

  it('falla con un fragmento que no está en el manifiesto', () => {
    expect(() => snippetSource('no-existe')).toThrow('Fragmento desconocido: no-existe');
  });
});
