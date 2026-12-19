// Utilidades para mostrar y leer números f64 en los elementos interactivos.

export type ValueKind = 'finite' | 'infinite' | 'nan';

export function classify(x: number): ValueKind {
  if (Number.isNaN(x)) return 'nan';
  return Number.isFinite(x) ? 'finite' : 'infinite';
}

/** Un f64 como lo escribirías en código: 1e200, -0.5, NaN, ∞. */
export function formatFloat(x: number): string {
  if (Number.isNaN(x)) return 'NaN';
  if (x === Infinity) return '∞';
  if (x === -Infinity) return '-∞';
  if (Object.is(x, -0)) return '-0';
  return String(x).replace('e+', 'e');
}

export type ParseFailure = 'empty' | 'invalid' | 'too-large' | 'too-small';
export type ParseResult = { ok: true; value: number } | { ok: false; reason: ParseFailure };

const NUMBER_PATTERN = /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i;

/** Lee lo que escribió una persona. Acepta coma decimal, el signo menos tipográfico y notación científica. */
export function parseFloatInput(text: string): ParseResult {
  const clean = text.trim().replace(',', '.').replace('−', '-');
  if (clean === '') return { ok: false, reason: 'empty' };
  if (!NUMBER_PATTERN.test(clean)) return { ok: false, reason: 'invalid' };
  const value = Number(clean);
  if (!Number.isFinite(value)) return { ok: false, reason: 'too-large' };
  // Un número escrito con algún dígito que no es cero, pero tan chico que un f64 lo guarda como 0.
  if (value === 0 && /[1-9]/.test(clean.split(/e/i)[0])) return { ok: false, reason: 'too-small' };
  return { ok: true, value };
}
