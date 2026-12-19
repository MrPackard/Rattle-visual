// La raíz cuadrática de examples/ts/raiz.ts, paso por paso. Hace las mismas
// operaciones en el mismo orden y guarda cada resultado intermedio, para que la
// página muestre en qué paso aparece un infinito o un NaN. El test compara el
// resultado final con el de `root`.
import { classify, type ValueKind } from './floats';

export type StepId = 'square' | 'fourA' | 'fourAC' | 'discriminant' | 'sqrt' | 'numerator' | 'twoA' | 'quotient';
export type Operation = 'mul' | 'sub' | 'sqrt' | 'div';

/** De dónde sale un valor que no es un número finito. */
export type Origin =
  | 'inherits-nan'
  | 'infinity-times-zero'
  | 'infinity-minus-infinity'
  | 'zero-over-zero'
  | 'infinity-over-infinity'
  | 'sqrt-of-negative'
  | 'overflow'
  | 'division-by-zero'
  | 'inherits-infinity';

export interface Step {
  id: StepId;
  operation: Operation;
  operands: readonly number[];
  value: number;
  kind: ValueKind;
  /** null cuando el resultado es un número finito. */
  origin: Origin | null;
}

export type RootResult = { kind: 'none' } | { kind: 'some'; value: number };

export interface RootTrace {
  steps: readonly Step[];
  /** El resultado del test `discriminant < 0.0`. Con un NaN da falso. */
  isNegative: boolean;
  result: RootResult;
}

function compute(operation: Operation, operands: readonly number[]): number {
  const [x, y] = operands;
  if (operation === 'mul') return x * y;
  if (operation === 'sub') return x - y;
  if (operation === 'div') return x / y;
  return Math.sqrt(x);
}

function nanOrigin(operation: Operation, operands: readonly number[]): Origin {
  if (operands.some(Number.isNaN)) return 'inherits-nan';
  if (operation === 'mul') return 'infinity-times-zero';
  if (operation === 'sub') return 'infinity-minus-infinity';
  if (operation === 'sqrt') return 'sqrt-of-negative';
  return operands[0] === 0 ? 'zero-over-zero' : 'infinity-over-infinity';
}

function infinityOrigin(operation: Operation, operands: readonly number[]): Origin {
  if (operands.some((x) => !Number.isFinite(x))) return 'inherits-infinity';
  return operation === 'div' && operands[1] === 0 ? 'division-by-zero' : 'overflow';
}

function step(id: StepId, operation: Operation, operands: readonly number[]): Step {
  const value = compute(operation, operands);
  const kind = classify(value);
  const origin =
    kind === 'nan' ? nanOrigin(operation, operands) : kind === 'infinite' ? infinityOrigin(operation, operands) : null;
  return { id, operation, operands, value, kind, origin };
}

export function traceRoot(a: number, b: number, c: number): RootTrace {
  const square = step('square', 'mul', [b, b]);
  const fourA = step('fourA', 'mul', [4, a]);
  const fourAC = step('fourAC', 'mul', [fourA.value, c]);
  const discriminant = step('discriminant', 'sub', [square.value, fourAC.value]);
  const beforeTest = [square, fourA, fourAC, discriminant];
  if (discriminant.value < 0) {
    return { steps: beforeTest, isNegative: true, result: { kind: 'none' } };
  }
  const sqrt = step('sqrt', 'sqrt', [discriminant.value]);
  const numerator = step('numerator', 'sub', [sqrt.value, b]);
  const twoA = step('twoA', 'mul', [2, a]);
  const quotient = step('quotient', 'div', [numerator.value, twoA.value]);
  return {
    steps: [...beforeTest, sqrt, numerator, twoA, quotient],
    isNegative: false,
    result: { kind: 'some', value: quotient.value },
  };
}

/** El primer paso que da infinito o NaN, si hay alguno. */
export function firstBreak(trace: RootTrace, kind: Exclude<ValueKind, 'finite'>): Step | undefined {
  return trace.steps.find((s) => s.kind === kind);
}

/** 2 a la 500: `huge` en specs/Lib.antt del ejemplo oficial. */
export const HUGE = 2 ** 500;

export interface RequiresCheck {
  moderateA: boolean;
  moderateB: boolean;
  moderateC: boolean;
  nonzeroA: boolean;
  holds: boolean;
}

/** Los dos `requires` de `root`: IsModerate para a, b y c, e IsNonzero para a. */
export function checkRequires(a: number, b: number, c: number): RequiresCheck {
  const moderateA = Math.abs(a) <= HUGE;
  const moderateB = Math.abs(b) <= HUGE;
  const moderateC = Math.abs(c) <= HUGE;
  // -0 == 0 en IEEE 754, igual que `eq x zero` en la especificación.
  const nonzeroA = a !== 0;
  return { moderateA, moderateB, moderateC, nonzeroA, holds: moderateA && moderateB && moderateC && nonzeroA };
}

export type OutcomeKind = 'number' | 'none' | 'infinite' | 'nan';

export function outcomeKind(result: RootResult): OutcomeKind {
  if (result.kind === 'none') return 'none';
  const kind = classify(result.value);
  return kind === 'finite' ? 'number' : kind;
}
