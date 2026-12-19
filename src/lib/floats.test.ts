import { describe, expect, it } from 'vitest';
import { classify, formatFloat, parseFloatInput } from './floats';

describe('classify', () => {
  it('separa finitos, infinitos y NaN', () => {
    expect(classify(3)).toBe('finite');
    expect(classify(-Infinity)).toBe('infinite');
    expect(classify(NaN)).toBe('nan');
  });
});

describe('formatFloat', () => {
  it('escribe los valores especiales', () => {
    expect(formatFloat(NaN)).toBe('NaN');
    expect(formatFloat(Infinity)).toBe('∞');
    expect(formatFloat(-Infinity)).toBe('-∞');
    expect(formatFloat(-0)).toBe('-0');
  });

  it('escribe la notación científica sin el signo más', () => {
    expect(formatFloat(1e200)).toBe('1e200');
    expect(formatFloat(-4.49423283715579e307)).toBe('-4.49423283715579e307');
    expect(formatFloat(1e-300)).toBe('1e-300');
    expect(formatFloat(3)).toBe('3');
  });
});

describe('parseFloatInput', () => {
  it('lee enteros, decimales y notación científica', () => {
    expect(parseFloatInput('2')).toEqual({ ok: true, value: 2 });
    expect(parseFloatInput(' -0.5 ')).toEqual({ ok: true, value: -0.5 });
    expect(parseFloatInput('1e200')).toEqual({ ok: true, value: 1e200 });
    expect(parseFloatInput('-4.49423283715579E307')).toEqual({ ok: true, value: -4.49423283715579e307 });
  });

  it('acepta coma decimal y el menos tipográfico', () => {
    expect(parseFloatInput('0,5')).toEqual({ ok: true, value: 0.5 });
    expect(parseFloatInput('−5')).toEqual({ ok: true, value: -5 });
  });

  it('distingue vacío, texto que no es número y números que no entran', () => {
    expect(parseFloatInput('  ')).toEqual({ ok: false, reason: 'empty' });
    expect(parseFloatInput('hola')).toEqual({ ok: false, reason: 'invalid' });
    expect(parseFloatInput('NaN')).toEqual({ ok: false, reason: 'invalid' });
    expect(parseFloatInput('1e999')).toEqual({ ok: false, reason: 'too-large' });
  });

  it('avisa cuando un número que no es cero quedaría guardado como cero', () => {
    expect(parseFloatInput('1e-999')).toEqual({ ok: false, reason: 'too-small' });
    expect(parseFloatInput('-0.5e-400')).toEqual({ ok: false, reason: 'too-small' });
    expect(parseFloatInput('5e-324')).toEqual({ ok: true, value: 5e-324 });
    expect(parseFloatInput('0e-999')).toEqual({ ok: true, value: 0 });
    expect(parseFloatInput('0.000')).toEqual({ ok: true, value: 0 });
    expect(parseFloatInput('-0')).toEqual({ ok: true, value: -0 });
  });
});
