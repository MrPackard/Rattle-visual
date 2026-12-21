// El mapa de entradas de la portada: una grilla de valores de `a` y `b`, de lo más
// chico a lo más grande que entra en un f64, con c fijo. Cada casilla es una entrada
// real de root(a, b, c).
import { formatFloat } from './floats';
import { translator, type Locale, type Localized } from './locale';
import { checkRequires, outcomeKind, traceRoot, type OutcomeKind } from './root-trace';

/** El tercer coeficiente, fijo en todo el mapa. */
export const MAP_C = 1;

/** Potencias de diez que usa cada eje, para cada signo. La última es casi el máximo de un f64. */
const EXPONENTS = [-300, -225, -150, -75, 0, 75, 150, 225, 308] as const;
/** Las que quedan en pantallas chicas, donde entran menos puntos. */
const COARSE_EXPONENTS = new Set<number>([-300, -150, 0, 150, 308]);

export interface AxisValue {
  value: number;
  /** null para el cero. */
  exponent: number | null;
  negative: boolean;
  /** Visible también en la grilla reducida. */
  coarse: boolean;
}

function axisValue(exponent: number, negative: boolean): AxisValue {
  const magnitude = Number(`1e${exponent}`);
  return { value: negative ? -magnitude : magnitude, exponent, negative, coarse: COARSE_EXPONENTS.has(exponent) };
}

/** De -10^308 a 10^308, pasando por el cero. */
export const AXIS: readonly AxisValue[] = [
  ...[...EXPONENTS].reverse().map((e) => axisValue(e, true)),
  { value: 0, exponent: null, negative: false, coarse: true },
  ...EXPONENTS.map((e) => axisValue(e, false)),
];

export interface MapCell {
  a: number;
  b: number;
  outcome: OutcomeKind;
  /** Cumple el requires de `root`. */
  inContract: boolean;
  coarse: boolean;
}

export function mapCell(a: AxisValue, b: AxisValue): MapCell {
  return {
    a: a.value,
    b: b.value,
    outcome: outcomeKind(traceRoot(a.value, b.value, MAP_C).result),
    inContract: checkRequires(a.value, b.value, MAP_C).holds,
    coarse: a.coarse && b.coarse,
  };
}

/** Todas las casillas, fila por fila: b de mayor a menor, a de menor a mayor. */
export function mapCells(): MapCell[] {
  const rows = [...AXIS].reverse();
  return rows.flatMap((b) => AXIS.map((a) => mapCell(a, b)));
}

export interface MapSummary {
  total: number;
  nan: number;
  inContract: number;
  nanInContract: number;
  infiniteInContract: number;
  /** Entradas que el requires deja afuera y que igual devuelven un número o "sin raíz". */
  fineOutsideContract: number;
}

export function summarize(cells: readonly MapCell[]): MapSummary {
  const inside = cells.filter((c) => c.inContract);
  const isFine = (c: MapCell) => c.outcome === 'number' || c.outcome === 'none';
  return {
    total: cells.length,
    nan: cells.filter((c) => c.outcome === 'nan').length,
    inContract: inside.length,
    nanInContract: inside.filter((c) => c.outcome === 'nan').length,
    infiniteInContract: inside.filter((c) => c.outcome === 'infinite').length,
    fineOutsideContract: cells.filter((c) => !c.inContract && isFine(c)).length,
  };
}

/** Qué se ve de un punto: sin probar, probado (se ve qué devuelve) o con la vista de la demostración. */
export type DotView = 'untested' | 'tested' | 'proof';

const OUTCOME_WORDS: Record<OutcomeKind, Localized> = {
  number: { es: 'devuelve un número', en: 'returns a number' },
  none: { es: 'devuelve None: no hay raíz real', en: 'returns None: no real root' },
  infinite: { es: 'devuelve infinito', en: 'returns infinity' },
  nan: { es: 'devuelve NaN', en: 'returns NaN' },
};

/** El nombre de un punto para un lector de pantalla: dice lo mismo que muestra su color, y nada más. */
export function dotLabel(cell: Pick<MapCell, 'a' | 'b' | 'outcome' | 'inContract'>, view: DotView, locale: Locale): string {
  const t = translator(locale);
  const outcome = OUTCOME_WORDS[cell.outcome][locale];
  const where = `a = ${formatFloat(cell.a)}, b = ${formatFloat(cell.b)}`;
  if (view === 'untested') return `${where}: ${t('sin probar', 'not tested')}`;
  if (view === 'tested') return `${where}: ${t('probado', 'tested')}, ${outcome}`;
  const contract = cell.inContract ? t('dentro del contrato', 'inside the contract') : t('fuera del contrato', 'outside the contract');
  // En la vista de la demostración el color solo distingue el infinito de adentro y el NaN de afuera.
  const shown = (cell.inContract && cell.outcome === 'infinite') || (!cell.inContract && cell.outcome === 'nan');
  return shown ? `${where}: ${contract}, ${outcome}` : `${where}: ${contract}`;
}

/** A qué casilla lleva una tecla desde la casilla `index` de una grilla de `columns` columnas, o null si la tecla no mueve. */
export function gridTarget(key: string, index: number, columns: number): number | null {
  const rowStart = index - (index % columns);
  const targets: Record<string, number> = {
    ArrowLeft: index - 1,
    ArrowRight: index + 1,
    ArrowUp: index - columns,
    ArrowDown: index + columns,
    Home: rowStart,
    End: rowStart + columns - 1,
  };
  return Object.hasOwn(targets, key) ? targets[key] : null;
}
