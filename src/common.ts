import { money } from './money.ts';
import { Rational, q, type Decimalish } from './rational.ts';
import type { LineItem, LineKind, Locale, Notice, NoticeLevel } from './types.ts';

/** Thrown for invalid or incomplete input. `field` names the offending input path. */
export class PensionInputError extends Error {
  readonly field: string;

  constructor(field: string, message: string) {
    super(`${field}: ${message}`);
    this.name = 'PensionInputError';
    this.field = field;
  }
}

/** Parses a non-negative decimal. Empty or missing values return `fallback`. */
export function parseAmount(value: Decimalish | undefined, field: string, fallback: Rational): Rational {
  if (value === undefined || value === '') return fallback;
  let r: Rational;
  try {
    r = q(value);
  } catch {
    throw new PensionInputError(field, `expected a number, got ${JSON.stringify(String(value))}`);
  }
  if (r.isNegative()) throw new PensionInputError(field, 'must not be negative');
  return r;
}

/** Parses a positive decimal (required). */
export function parsePositive(value: Decimalish | undefined, field: string): Rational {
  const r = parseAmount(value, field, Rational.ZERO);
  if (r.isZero()) throw new PensionInputError(field, 'must be greater than zero');
  return r;
}

/**
 * Bounds of an INPC update factor since 2020 [SUPUESTO]: prices do not fall
 * below the printed amounts, and 3 is far above the 1.35 accumulated by 2026.
 * They catch 1.350 typed as 1350.
 */
export function assertFactor(value: Rational, field: string): Rational {
  if (value.lt(Rational.ONE) || value.gt(q(3))) throw new PensionInputError(field, 'must be from 1 to 3');
  return value;
}

/** Parses a whole number in [min, max]. */
export function parseInteger(value: unknown, field: string, min: number, max: number, fallback?: number): number {
  if ((value === undefined || value === '') && fallback !== undefined) return fallback;
  const n = typeof value === 'string' ? Number(value) : value;
  if (typeof n !== 'number' || !Number.isInteger(n) || n < min || n > max) {
    throw new PensionInputError(field, `expected a whole number from ${min} to ${max}, got ${JSON.stringify(value)}`);
  }
  return n;
}

/** Validates an enumerated option (runtime guard for untyped callers such as URL parameters). */
export function oneOf<T extends string | number>(value: unknown, allowed: readonly T[], field: string, fallback: T): T {
  if (value === undefined) return fallback;
  if (!(allowed as readonly unknown[]).includes(value)) {
    throw new PensionInputError(field, `expected one of ${allowed.join(', ')}`);
  }
  return value as T;
}

/** "3", "2.5", "7.3973". */
export function num(r: Rational, digits = 4): string {
  return r.toDecimalString(digits);
}

/** Whole numbers with thousands separators: 1,454. */
export function int(n: number): string {
  return n.toLocaleString('en-US');
}

/** Percent string for display, e.g. "13.00%". */
export function pct(r: string): string {
  return `${r}%`;
}

export interface Collector {
  readonly locale: Locale;
  readonly notices: Notice[];
  notify(code: string, level: NoticeLevel, message: string): void;
}

export function collector(locale: Locale): Collector {
  const notices: Notice[] = [];
  return {
    locale,
    notices,
    notify(code, level, message) {
      notices.push({ code, level, message });
    },
  };
}

export interface ItemSpec {
  id: string;
  label: string;
  kind: LineKind;
  value: Rational;
  formula: string;
  legalBasis: string[];
  criteria?: string[];
  estimate?: boolean;
  section?: LineItem['section'];
}

/** Builds a line item, rounding its amount once to centavos (half away from zero). */
export function item(spec: ItemSpec): LineItem {
  return {
    id: spec.id,
    label: spec.label,
    kind: spec.kind,
    section: spec.section ?? 'monthly',
    amount: money(spec.value),
    formula: spec.formula,
    legalBasis: spec.legalBasis,
    criteria: spec.criteria ?? [],
    estimate: spec.estimate ?? false,
  };
}
