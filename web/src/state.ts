/**
 * Form state <-> address of the page <-> library input.
 *
 * The state goes after "#", the part of the address the browser does not send
 * to the server. It carries what the form asks for (dates, numbers and short
 * codes; no names, no CURP or NSS), and whoever gets the link sees it.
 */
import { parseISODate } from '../../src/dates.ts';
import { MINIMUM_WAGES, UMA_VALUES, type Locale, type Modalidad40Enrollment, type PensionInput, type Zone } from '../../src/index.ts';

export interface FormState {
  asOf: string;
  age: string;
  ageMonths: string;
  retire: string;
  retireMonths: string;
  weeks: string;
  perYear: string;
  before97: boolean;
  // Ley 73
  avg73: string;
  spouse: boolean;
  children: string;
  parents: string;
  care: string;
  m40Weeks: string;
  m40Salary: string;
  m40Last: string;
  m40Enrollment: Modalidad40Enrollment;
  baja: string;
  // Ley 97
  lifetime: string;
  sbc: string;
  lastYear: string;
  rcv: string;
  housing: string;
  employerHousing: boolean;
  voluntary: string;
  voluntaryMonthly: string;
  zone: Zone;
  realReturn: string;
  growth: string;
  payoutYears: string;
  payoutRate: string;
  csFactor: string;
  // Options and overrides
  /** Unit of the cap and of the art. 167 group: both in UMA, only the cap in UMA, or both in minimum wages. */
  unit: 'uma' | 'group-minimum-wage' | 'minimum-wage';
  cap: '10' | '25';
  ageRounding: 'completed-years' | 'six-month-rule';
  eleven: boolean;
  uma: string;
  mw: string;
  pgFactor: string;
}

/** Last date covered by every bundled official table (after it, the result carries a warning or an error). */
export const LAST_BUNDLED_DATE = [MINIMUM_WAGES, UMA_VALUES]
  .map((t) => t[t.length - 1]?.to ?? '')
  .sort()[0] as string;

/**
 * Today (local calendar). Never moved back to the bundled tables: when an
 * official value is missing for today, the library warns or stops.
 */
export function defaultAsOf(today: Date = new Date()): string {
  return `${String(today.getFullYear())}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
}

/**
 * Sample shown on first visit (same facts as the README example). The page
 * replaces the date with today's: see `exampleState`.
 */
export const EXAMPLE: FormState = {
  asOf: '2026-11-17',
  age: '58',
  ageMonths: '',
  retire: '60',
  retireMonths: '',
  weeks: '1350',
  perYear: '52',
  before97: true,
  avg73: '850',
  spouse: true,
  children: '',
  parents: '',
  care: '',
  m40Weeks: '',
  m40Salary: '',
  m40Last: '',
  m40Enrollment: 'new',
  baja: '',
  lifetime: '700',
  sbc: '900',
  lastYear: '',
  rcv: '650000',
  housing: '',
  employerHousing: false,
  voluntary: '',
  voluntaryMonthly: '',
  zone: 'general',
  realReturn: '3',
  growth: '0',
  payoutYears: '',
  payoutRate: '3',
  csFactor: '1',
  unit: 'uma',
  cap: '10',
  ageRounding: 'completed-years',
  eleven: true,
  uma: '',
  mw: '',
  pgFactor: '',
};

/** The sample, estimated on the given date. */
export function exampleState(asOf: string): FormState {
  return { ...EXAMPLE, asOf };
}

/** Whether these are the sample figures, on any date: a reload of the sample is still the sample. */
export function isExample(s: FormState): boolean {
  return encodeState(s, 'es') === encodeState(exampleState(s.asOf), 'es');
}

export function emptyState(asOf: string): FormState {
  return {
    ...EXAMPLE,
    asOf,
    age: '',
    retire: '60',
    weeks: '',
    before97: false,
    avg73: '',
    spouse: false,
    lifetime: '',
    sbc: '',
    rcv: '',
  };
}

const date = (v: string | null): string => (v && parseISODate(v) ? v : '');

/** `integer`: people, ages and weeks. `money`: pesos. `decimal`: rates and factors. */
export type NumberKind = 'integer' | 'money' | 'decimal';

/**
 * Reads a number typed by a person: decimal point, optional commas every
 * three digits in pesos and weeks, optional "$" or "%". Returns null when the
 * text can be read in two ways ("850,50", "1.350" as pesos or weeks, "1,350"
 * as a factor) instead of guessing.
 */
export function readNumber(raw: string, kind: NumberKind): string | null {
  const text = raw.trim().replace(/^\$\s*/, '').replace(/\s*%$/, '');
  if (text === '') return '';
  if (!/^(\d{1,10}|\d{1,3}(,\d{3}){1,3})(\.\d{1,6})?$/.test(text)) return null;
  if (kind === 'decimal' && text.includes(',')) return null;
  const decimals = text.split('.')[1]?.length ?? 0;
  if (kind === 'integer' && decimals > 0) return null;
  if (kind === 'money' && decimals === 3) return null;
  return text.replace(/,/g, '');
}

/** Keys of a link. Short, stable, documented in the README. */
const K = {
  asOf: 'f',
  age: 'e',
  ageMonths: 'em',
  retire: 'r',
  retireMonths: 'rm',
  weeks: 's',
  perYear: 'sa',
  before97: 'a',
  avg73: 'sp',
  spouse: 'c',
  children: 'h',
  parents: 'pd',
  care: 'aa',
  m40Weeks: 'm4',
  m40Salary: 'm4s',
  m40Last: 'm4u',
  m40Enrollment: 'm4i',
  baja: 'b',
  lifetime: 'sv',
  sbc: 'sb',
  lastYear: 'su',
  rcv: 'af',
  housing: 'vi',
  employerHousing: 'vp',
  voluntary: 'vo',
  voluntaryMonthly: 'vm',
  zone: 'z',
  realReturn: 'rr',
  growth: 'cs',
  payoutYears: 'ap',
  payoutRate: 'tr',
  csFactor: 'fc',
  unit: 'u',
  cap: 't',
  ageRounding: 'ed',
  eleven: 'o',
  uma: 'uma',
  mw: 'sm',
  pgFactor: 'fpg',
} as const satisfies Record<keyof FormState, string>;

const TEXT_KEYS = [
  'age',
  'ageMonths',
  'retire',
  'retireMonths',
  'weeks',
  'perYear',
  'avg73',
  'children',
  'parents',
  'care',
  'm40Weeks',
  'm40Salary',
  'm40Last',
  'lifetime',
  'sbc',
  'lastYear',
  'rcv',
  'housing',
  'voluntary',
  'voluntaryMonthly',
  'realReturn',
  'growth',
  'payoutYears',
  'payoutRate',
  'csFactor',
  'uma',
  'mw',
  'pgFactor',
] as const satisfies readonly (keyof FormState)[];

export type TextKey = (typeof TEXT_KEYS)[number];
export const TEXT_FIELDS: readonly TextKey[] = TEXT_KEYS;

const INTEGERS: readonly TextKey[] = ['age', 'ageMonths', 'retire', 'retireMonths', 'weeks', 'children', 'parents', 'm40Weeks', 'payoutYears'];
const DECIMALS: readonly TextKey[] = ['perYear', 'care', 'realReturn', 'growth', 'payoutRate', 'csFactor', 'pgFactor'];
const kindOf = (k: TextKey): NumberKind => (INTEGERS.includes(k) ? 'integer' : DECIMALS.includes(k) ? 'decimal' : 'money');

/**
 * The state with every number normalized, and the fields that could not be
 * read (or that are missing where a zero would be a silent guess).
 */
export function cleanState(s: FormState): { clean: FormState; errors: TextKey[] } {
  const errors: TextKey[] = [];
  const text: Partial<Record<TextKey, string>> = {};
  for (const k of TEXT_KEYS) {
    const value = readNumber(s[k], kindOf(k));
    const missing = value === '' && (k === 'perYear' || (k === 'm40Weeks' && s.before97 && s.m40Salary.trim() !== ''));
    if (value === null || missing) errors.push(k);
    text[k] = value ?? '';
  }
  return { clean: { ...s, ...text }, errors };
}

/** Defaults of text fields that are not empty in a new form. */
const TEXT_DEFAULTS: Partial<Record<TextKey, string>> = { perYear: '52', realReturn: '3', growth: '0', payoutRate: '3', csFactor: '1' };

/** Codes written by `encodeState` for each option. */
const CODES: readonly (readonly [string, readonly string[]])[] = [
  [K.before97, ['1']],
  [K.spouse, ['1']],
  [K.employerHousing, ['1']],
  [K.m40Enrollment, ['a']],
  [K.zone, ['n']],
  [K.unit, ['s', 'g']],
  [K.cap, ['25']],
  [K.ageRounding, ['6']],
  [K.eleven, ['0']],
];

/** The part of the address that holds the state: after "#", or after "?" in links made before 2026-12-23. */
export function linkState(hash: string, search: string): string {
  const h = hash.replace(/^#/, '');
  return h.includes('=') ? h : search.replace(/^\?/, '');
}

/** Address of the page with the state behind "#" and no query string. */
export function pageUrl(pathname: string, state: string): string {
  return `${pathname}#${state}`;
}

/** Keys of a link whose date or code cannot be read: the page says so instead of dropping them. */
export function linkProblems(search: string): string[] {
  const p = new URLSearchParams(search);
  return [
    ...[K.asOf, K.baja].filter((k) => p.has(k) && date(p.get(k)) === ''),
    ...CODES.filter(([k, valid]) => p.has(k) && !valid.includes(p.get(k) ?? '')).map(([k]) => k),
  ];
}

/**
 * Reads a state from a link (see `linkState`). Returns null when there is
 * nothing to read. Numbers are kept as written: `cleanState` tells which ones are wrong.
 */
export function decodeState(search: string, fallbackAsOf: string): FormState | null {
  const p = new URLSearchParams(search);
  if (!Object.values(K).some((k) => p.has(k))) return null;
  const text = Object.fromEntries(
    TEXT_KEYS.map((k) => [k, p.has(K[k]) ? (p.get(K[k]) ?? '').slice(0, 24) : (TEXT_DEFAULTS[k] ?? '')]),
  ) as Record<TextKey, string>;
  return {
    ...text,
    asOf: date(p.get(K.asOf)) || fallbackAsOf,
    before97: p.get(K.before97) === '1',
    spouse: p.get(K.spouse) === '1',
    employerHousing: p.get(K.employerHousing) === '1',
    baja: date(p.get(K.baja)),
    m40Enrollment: p.get(K.m40Enrollment) === 'a' ? 'before-2026-10-22' : 'new',
    zone: p.get(K.zone) === 'n' ? 'zlfn' : 'general',
    unit: p.get(K.unit) === 's' ? 'minimum-wage' : p.get(K.unit) === 'g' ? 'group-minimum-wage' : 'uma',
    cap: p.get(K.cap) === '25' ? '25' : '10',
    ageRounding: p.get(K.ageRounding) === '6' ? 'six-month-rule' : 'completed-years',
    eleven: p.get(K.eleven) !== '0',
  };
}

/** Writes a state (and language) in the compact form of a link. Defaults are omitted. */
export function encodeState(s: FormState, locale: Locale): string {
  const p = new URLSearchParams();
  const set = (k: string, v: string, def = ''): void => {
    if (v !== def) p.set(k, v);
  };
  set(K.asOf, s.asOf);
  for (const k of TEXT_KEYS) set(K[k], s[k], TEXT_DEFAULTS[k] ?? '');
  set(K.before97, s.before97 ? '1' : '');
  set(K.spouse, s.spouse ? '1' : '');
  set(K.employerHousing, s.employerHousing ? '1' : '');
  set(K.baja, s.baja);
  set(K.m40Enrollment, s.m40Enrollment === 'before-2026-10-22' ? 'a' : '');
  set(K.zone, s.zone === 'zlfn' ? 'n' : '');
  set(K.unit, { uma: '', 'group-minimum-wage': 'g', 'minimum-wage': 's' }[s.unit]);
  set(K.cap, s.cap === '25' ? '25' : '');
  set(K.ageRounding, s.ageRounding === 'six-month-rule' ? '6' : '');
  set(K.eleven, s.eleven ? '' : '0');
  set('lang', locale === 'en' ? 'en' : '');
  return p.toString();
}

const opt = (v: string): string | undefined => (v.trim() === '' ? undefined : v.trim());
const int = (v: string, fallback: number): number => (opt(v) === undefined ? fallback : Number(v));

/** Which regimes the form has enough data for. */
export function regimesOf(s: FormState): { ley73: boolean; ley97: boolean } {
  return { ley73: s.before97 && opt(s.avg73) !== undefined, ley97: opt(s.lifetime) !== undefined };
}

/** Builds the library input. Empty optional fields are left out. */
export function toInput(s: FormState): PensionInput {
  const { ley73, ley97 } = regimesOf(s);
  const indicators = {
    ...(opt(s.uma) && { umaDaily: s.uma }),
    ...(opt(s.mw) && { minimumWageDaily: s.mw }),
    ...(opt(s.pgFactor) && { guaranteedPensionFactor: s.pgFactor }),
  };
  return {
    asOf: s.asOf,
    // Months left blank are unknown, not zero: the birthday is then less certain.
    currentAge: { years: int(s.age, 0), ...(opt(s.ageMonths) && { months: int(s.ageMonths, 0) }) },
    retirementAge: { years: int(s.retire, 0), months: int(s.retireMonths, 0) },
    weeks: { current: s.weeks.trim() === '' ? '0' : s.weeks.trim(), perYear: s.perYear.trim() === '' ? '0' : s.perYear.trim() },
    registeredBefore1997: s.before97,
    ...(ley73 && {
      ley73: {
        averageDailySalary: s.avg73.trim(),
        family: { spouse: s.spouse, children: int(s.children, 0), dependentParents: int(s.parents, 0) },
        ...(opt(s.care) && { careAssistancePercent: s.care }),
        // Without the weeks nothing is computed, but the library says the rest was ignored.
        ...((opt(s.m40Weeks) ?? opt(s.m40Last) ?? (s.m40Enrollment !== 'new' || undefined)) && {
          modalidad40: {
            weeks: s.m40Weeks.trim() === '' ? '0' : s.m40Weeks,
            dailySalary: s.m40Salary.trim() === '' ? '0' : s.m40Salary.trim(),
            enrollment: s.m40Enrollment,
            ...(opt(s.m40Last) && { lastDailySalary: s.m40Last }),
          },
        }),
        ...(opt(s.baja) && { lastContributionDate: s.baja }),
      },
    }),
    ...(ley97 && {
      ley97: {
        lifetimeAverageDailySalary: s.lifetime.trim(),
        ...(opt(s.sbc) && { currentDailySalary: s.sbc }),
        ...(opt(s.lastYear) && { lastYearDailySalary: s.lastYear }),
        employerHousing: s.employerHousing,
        balance: {
          ...(opt(s.rcv) && { rcv: s.rcv }),
          ...(opt(s.housing) && { housing: s.housing }),
          ...(opt(s.voluntary) && { voluntary: s.voluntary }),
        },
        ...(opt(s.voluntaryMonthly) && { voluntaryMonthly: s.voluntaryMonthly }),
        zone: s.zone,
        assumptions: {
          ...(opt(s.realReturn) && { realReturnPercent: s.realReturn }),
          ...(opt(s.growth) && { salaryGrowthPercent: s.growth }),
          ...(opt(s.payoutYears) && { payoutYears: Number(s.payoutYears) }),
          ...(opt(s.payoutRate) && { payoutRatePercent: s.payoutRate }),
          ...(opt(s.csFactor) && { cuotaSocialFactor: s.csFactor }),
        },
      },
    }),
    options: {
      ley73: {
        unit: s.unit === 'minimum-wage' ? 'minimum-wage' : 'uma',
        groupUnit: s.unit === 'uma' ? 'uma' : 'minimum-wage',
        capTimes: s.cap === '25' ? 25 : 10,
        ageRounding: s.ageRounding,
        elevenPercentOnMinimum: s.eleven,
      },
    },
    indicators,
  };
}

export function decodeLocale(search: string): Locale {
  return new URLSearchParams(search).get('lang') === 'en' ? 'en' : 'es';
}
