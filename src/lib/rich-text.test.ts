import { describe, expect, test } from 'vitest';
import { plainText, splitTerms } from './rich-text';

describe('splitTerms', () => {
  test('un texto sin marcas queda entero', () => {
    expect(splitTerms('Sin nada que tocar.')).toEqual([{ text: 'Sin nada que tocar.' }]);
  });

  test('separa las palabras marcadas del resto, en orden', () => {
    expect(splitTerms('Lo resuelve el {{borrow-checker|borrow checker}}, sin {{nan|NaN}}.')).toEqual([
      { text: 'Lo resuelve el ' },
      { text: 'borrow checker', term: 'borrow-checker' },
      { text: ', sin ' },
      { text: 'NaN', term: 'nan' },
      { text: '.' },
    ]);
  });

  test('la palabra puede tener corchetes y ser todo el texto', () => {
    expect(splitTerms('{{total|#[total]}}')).toEqual([{ text: '#[total]', term: 'total' }]);
  });

  test('un texto vacío no tiene trozos', () => {
    expect(splitTerms('')).toEqual([]);
  });

  test('una marca mal escrita frena el build', () => {
    expect(() => splitTerms('Falta cerrar {{nan|NaN.')).toThrow('mal escrita');
    expect(() => splitTerms('Sin palabra {{nan}} acá.')).toThrow('mal escrita');
    expect(() => splitTerms('Id con mayúsculas {{NaN|NaN}}.')).toThrow('mal escrita');
  });
});

describe('plainText', () => {
  test('devuelve el texto como se lee, sin las marcas', () => {
    expect(plainText('El {{frontend|front end}} no está verificado.')).toBe('El front end no está verificado.');
  });
});
