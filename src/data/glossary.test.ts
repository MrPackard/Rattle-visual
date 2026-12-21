import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, test } from 'vitest';
import { GLOSSARY, hasTerm } from './glossary';

const SRC = fileURLToPath(new URL('..', import.meta.url));
const pages = readdirSync(SRC, { recursive: true, encoding: 'utf8' })
  .filter((file) => file.endsWith('.astro'))
  .map((file) => readFileSync(join(SRC, file), 'utf8'));
/** Los ids que alguna palabra de la página abre: con <Term id="..."> o con una marca {{id|palabra}}. */
const linked = new Set(pages.flatMap((page) => [...page.matchAll(/<Term id="([a-z0-9-]+)"|\{\{([a-z0-9-]+)\|/g)].map((match) => match[1] ?? match[2])));

describe('el glosario', () => {
  test('no repite ids', () => {
    const ids = GLOSSARY.map((entry) => entry.id);

    expect(new Set(ids).size).toBe(ids.length);
  });

  test('cada palabra del glosario se puede tocar en algún lugar de la página', () => {
    const neverLinked = GLOSSARY.map((entry) => entry.id).filter((id) => !linked.has(id));

    expect(neverLinked).toEqual([]);
  });

  test('cada palabra que se puede tocar tiene su definición', () => {
    const undefinedTerms = [...linked].filter((id) => !hasTerm(id));

    expect(linked.size).toBeGreaterThan(0);
    expect(undefinedTerms).toEqual([]);
  });

  test('toda definición termina en punto y las propias de Rattle llevan fuente del repo oficial', () => {
    for (const entry of GLOSSARY) {
      for (const text of Object.values(entry.text)) expect(text.trim().endsWith('.'), entry.id).toBe(true);
      for (const source of entry.sources ?? []) expect(source.href, entry.id).toContain('github.com/anthropics/rattle/blob/');
    }
  });

  test('las fuentes de una misma palabra se distinguen por el nombre y por el link', () => {
    for (const entry of GLOSSARY) {
      const sources = entry.sources ?? [];

      expect(new Set(sources.map((source) => source.label.es)).size, entry.id).toBe(sources.length);
      expect(new Set(sources.map((source) => source.label.en)).size, entry.id).toBe(sources.length);
      expect(new Set(sources.map((source) => source.href)).size, entry.id).toBe(sources.length);
    }
  });
});
