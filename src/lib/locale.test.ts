import { describe, expect, test } from 'vitest';
import { shouldShowEnglish, type Visitor } from './language-choice';
import { toLocale, translator } from './locale';

describe('translator', () => {
  test('elige la versión del idioma pedido', () => {
    expect(translator('es')('hola', 'hello')).toBe('hola');
    expect(translator('en')('hola', 'hello')).toBe('hello');
  });

  test('un idioma que falta o que no existe es un error, no español por defecto', () => {
    expect(() => toLocale(undefined)).toThrow('Idioma desconocido');
    expect(() => toLocale('fr')).toThrow('Idioma desconocido');
  });
});

describe('shouldShowEnglish', () => {
  const visitor = (changes: Partial<Visitor>): Visitor => ({ asked: null, saved: null, languages: ['es-AR'], userAgent: 'Mozilla/5.0', ...changes });

  test.each([
    [['es-AR', 'en'], false],
    [['es-419'], false],
    [['ES'], false],
    [['en-US', 'es'], true],
    [['pt-BR', 'pt', 'en-US'], true],
    [['gl', 'es-ES', 'en'], false],
    [['ja'], true],
    [[], true],
  ])('con los idiomas %j responde %s', (languages, expected) => {
    expect(shouldShowEnglish(visitor({ languages }))).toBe(expected);
  });

  test('lo que eligió antes le gana al navegador', () => {
    expect(shouldShowEnglish(visitor({ saved: 'es', languages: ['en-US'] }))).toBe(false);
    expect(shouldShowEnglish(visitor({ saved: 'en', languages: ['es-AR'] }))).toBe(true);
  });

  test('lo que pide la URL le gana a todo lo demás', () => {
    expect(shouldShowEnglish(visitor({ asked: 'es', saved: 'en', languages: ['en-US'] }))).toBe(false);
  });

  test('un valor desconocido se ignora', () => {
    expect(shouldShowEnglish(visitor({ asked: 'fr', saved: '??' }))).toBe(false);
  });

  test('un buscador ve la versión en español', () => {
    expect(shouldShowEnglish(visitor({ languages: ['en-US'], userAgent: 'Mozilla/5.0 (compatible; Googlebot/2.1)' }))).toBe(false);
  });

  test('es autocontenida: su código funciona copiado fuera del módulo', () => {
    const copy = new Function(`return (${shouldShowEnglish.toString()})`)() as typeof shouldShowEnglish;

    expect(copy(visitor({ languages: ['en-US'] }))).toBe(true);
    expect(copy(visitor({}))).toBe(false);
  });
});
