import type { Money } from './money.ts';
import type { Decimalish } from './rational.ts';
import type { OfficialSource } from './data/indicators.ts';

export type Locale = 'es' | 'en';

/** Pension regime: Ley del Seguro Social of 1973 or the current law (1997). */
export type Regime = 'ley73' | 'ley97';

/** Minimum-wage area of the worker (only used by Ley 97 contribution bands). */
export type Zone = 'general' | 'zlfn';

/**
 * An age in completed years plus months (0 to 11). Leave the months out when
 * they are not known: the birthday is then uncertain by up to a year, not a
 * month, and the notices that depend on it say so.
 */
export interface Age {
  readonly years: number;
  readonly months?: number;
}

/** When the worker enrolled in Modalidad 40, relative to the agreement in force since 2026-10-22. */
export type Modalidad40Enrollment = 'new' | 'before-2026-10-22';

export interface Ley73Input {
  /**
   * Average daily salary of the last 250 weeks of contributions (salario
   * promedio, LSS 1973 art. 167), in pesos of the `asOf` date. With
   * Modalidad 40, the average of the weeks before it.
   */
  readonly averageDailySalary: Decimalish;
  /** Family members that give rise to asignaciones familiares (art. 164). */
  readonly family?: {
    /** Spouse or concubine (fr. I). */
    readonly spouse?: boolean;
    /** Children under 16, or under 25 while studying (fr. II). */
    readonly children?: number;
    /** Parents who depend economically on the pensioner (fr. III). Counted only without spouse and children. */
    readonly dependentParents?: number;
  };
  /** Ayuda asistencial of art. 166 (needs a medical opinion), percent from 0 to 20. */
  readonly careAssistancePercent?: Decimalish;
  /**
   * Continuación voluntaria (Modalidad 40, LSS 1997 art. 218): weeks to be
   * paid from the estimate date on, at the end of the working life, and the
   * registered daily salary. These weeks replace the ordinary ones of the same
   * period, so they cannot exceed the weeks left until retirement.
   */
  readonly modalidad40?: {
    readonly weeks: Decimalish;
    readonly dailySalary: Decimalish;
    /**
     * `new`: enrolled on or after 2026-10-22, when the salary may go from the
     * last one registered up to that salary plus one UMA (temporary agreement of
     * the Consejo Técnico, DOF 2026-10-21). `before-2026-10-22`: keeps the previous
     * conditions (up to 25 UMA) until the contracted period ends. Default: `new`
     * for estimates dated on or after 2026-10-22.
     */
    readonly enrollment?: Modalidad40Enrollment;
    /** Last daily salary registered when leaving the job (baja). Required for a `new` enrollment. */
    readonly lastDailySalary?: Decimalish;
  };
  /**
   * Date of the last baja (end of contributions), "YYYY-MM-DD", to check the
   * conservación de derechos period of art. 182 and, if contributions start
   * again, the weeks art. 183 asks for. Without it, an estimate with no more
   * contributions carries a warning.
   */
  readonly lastContributionDate?: string;
}

export interface Ley97Input {
  /**
   * Average salario base de cotización over the whole affiliation, updated
   * with the INPC (art. 170), daily, in pesos of the `asOf` date. Used only
   * to place the worker in the pensión garantizada table.
   */
  readonly lifetimeAverageDailySalary: Decimalish;
  /** Current daily salario base de cotización, to project mandatory contributions. Defaults to the lifetime average. */
  readonly currentDailySalary?: Decimalish;
  /**
   * Average daily salario base de cotización of the last 52 weeks before the
   * pension, without Modalidad 40 periods, in pesos of the `asOf` date. Used only
   * for the complement of the Fondo de Pensiones para el Bienestar. Defaults
   * to `currentDailySalary`, and the result says so.
   */
  readonly lastYearDailySalary?: Decimalish;
  /** Current balances of the AFORE account, pesos. */
  readonly balance?: {
    /** Subcuenta de retiro, cesantía en edad avanzada y vejez (includes the cuota social). */
    readonly rcv?: Decimalish;
    /** Subcuenta de vivienda not used for a mortgage (Ley del INFONAVIT art. 40). */
    readonly housing?: Decimalish;
    /** Subcuenta de aportaciones voluntarias. */
    readonly voluntary?: Decimalish;
  };
  /** Voluntary contributions per month until retirement, pesos. */
  readonly voluntaryMonthly?: Decimalish;
  /**
   * Also project the 5% employer housing contribution (Ley del INFONAVIT art.
   * 29 fr. II), which funds the pension only if it is not used for a mortgage
   * (art. 40). Default false, with a warning.
   */
  readonly employerHousing?: boolean;
  /** Minimum-wage area, for the "1.00 SM" contribution band. Default `general`. */
  readonly zone?: Zone;
  /** Projection assumptions. Every default is an explicit, editable assumption, not a forecast. */
  readonly assumptions?: {
    /** Real (after inflation) annual return of the AFORE until retirement, net of its fees, percent. Default 3. */
    readonly realReturnPercent?: Decimalish;
    /** Real annual salary growth until retirement, percent. Default 0. */
    readonly salaryGrowthPercent?: Decimalish;
    /** Years over which the retiro programado is paid. Default 85 minus the retirement age (at least 15). */
    readonly payoutYears?: number;
    /** Real annual rate credited during the payout, percent. Default 3. */
    readonly payoutRatePercent?: Decimalish;
    /** Multiplier for the printed cuota social amounts (INPC update since 2020), from 1 to 3. Default 1. */
    readonly cuotaSocialFactor?: Decimalish;
  };
}

/** Debatable points. Every default is documented in the README and in docs/reglas.md. */
export interface Ley73Options {
  /**
   * Unit of the upper limit of art. 33 and, unless `groupUnit` says otherwise,
   * of the group of art. 167. Default `uma`: the Segunda Sala of the SCJN held
   * that the limit is quantified in UMA (amparo directo 1/2023, 2023-04-19,
   * paragraph 178). `minimum-wage` follows the literal text of arts. 33 and 167.
   */
  readonly unit?: 'uma' | 'minimum-wage';
  /**
   * Unit used to place the average salary in a group of art. 167. Default: the
   * same as `unit`. That ruling does not mention art. 167 or its groups, and
   * the article speaks of the Salario Mínimo General: using the UMA here is an
   * assumption of this library, and the amount under the literal reading is
   * always reported (`otherReadings`).
   */
  readonly groupUnit?: 'uma' | 'minimum-wage';
  /**
   * Upper limit of the average salary, in times the unit. Default 10 (art. 33
   * LSS 1973; jurisprudence 2a./J. 85/2010, 2a./J. 164/2019, 2a./J. 14/2021).
   * 25 is the criterion the IMSS applies administratively (boletín 064/2020).
   */
  readonly capTimes?: 10 | 25;
  /**
   * Age for the cesantía table of art. 171. Default `completed-years`.
   * `six-month-rule` adds a year when the age exceeds the completed years by
   * six months (last paragraph of art. 171 in the 1973 text).
   */
  readonly ageRounding?: 'completed-years' | 'six-month-rule';
  /**
   * Apply the 11% increase to a pension raised to the minimum. Default true
   * (minimum pension = 1 minimum wage x 1.11, the figure reported by the
   * press; no official IMSS document with it was found). False follows a
   * literal reading of the 2004 decree (inciso a raises to one minimum wage;
   * the increases of incisos a and b do not add up). Both amounts are reported.
   */
  readonly elevenPercentOnMinimum?: boolean;
}

export interface PensionInput {
  /** Date of the estimate, "YYYY-MM-DD". Official values in force on this date are used and every amount is in pesos of this date. */
  readonly asOf: string;
  readonly currentAge: Age;
  /** Age at which the pension is claimed (60 or more for cesantía, 65 for vejez). */
  readonly retirementAge: Age;
  readonly weeks: {
    /** Weeks recognized today (constancia de semanas cotizadas). */
    readonly current: Decimalish;
    /** Weeks to be contributed per year until retirement. Default 52; 0 if no longer contributing. */
    readonly perYear?: Decimalish;
  };
  /** First registered with the IMSS before 1997-07-01: may choose Ley 73 (LSS 1997, transitorio Tercero). */
  readonly registeredBefore1997?: boolean;
  /** Required to estimate Ley 73. */
  readonly ley73?: Ley73Input;
  /** Required to estimate Ley 97. */
  readonly ley97?: Ley97Input;
  readonly options?: { readonly ley73?: Ley73Options };
  /**
   * Overrides for official values. The minimum wage is required for dates outside the bundled table; the last UMA
   * and INPC factor stand in for one more year, with a warning.
   */
  readonly indicators?: {
    readonly umaDaily?: Decimalish;
    readonly minimumWageDaily?: Decimalish;
    /** INPC factor applied to the pensión garantizada table, from 1 to 3. */
    readonly guaranteedPensionFactor?: Decimalish;
  };
}

export interface CalculateOptions {
  /** Language of labels, formulas and notices. Default `es`. */
  readonly locale?: Locale;
}

/**
 * - `add`: an amount that adds to the pension.
 * - `subtract`: a reduction (stored as a negative amount).
 * - `subtotal`: sum of the rows above it.
 * - `total`: the final monthly pension (or the lump sum).
 * - `info`: shown for reference, not added (aguinaldo, a cost, a balance).
 */
export type LineKind = 'add' | 'subtract' | 'subtotal' | 'total' | 'info';

export interface LineItem {
  readonly id: string;
  readonly label: string;
  readonly kind: LineKind;
  /**
   * `monthly`: part of the monthly pension. `balance`: AFORE balance (lump
   * amounts). `reference`: shown for context, never added.
   */
  readonly section: 'monthly' | 'balance' | 'reference';
  readonly amount: Money;
  /** Human-readable computation, reproducible from the numbers it shows. */
  readonly formula: string;
  /** Statutory basis, e.g. ["LSS 1973 art. 167"]. */
  readonly legalBasis: readonly string[];
  /** Judicial criteria relied on, if any. */
  readonly criteria: readonly string[];
  /** True for projections that depend on assumptions about the future. */
  readonly estimate: boolean;
}

export type NoticeLevel = 'info' | 'warning';

export interface Notice {
  readonly code: string;
  readonly level: NoticeLevel;
  readonly message: string;
}

export interface Requirements {
  readonly ageRequired: number;
  /** Age at retirement in completed years. */
  readonly ageAtRetirement: number;
  readonly weeksRequired: number;
  readonly weeksAtRetirement: number;
  readonly met: boolean;
}

export interface RegimeResult {
  readonly regime: Regime;
  /** `cesantia` (60 to 64), `vejez` (65 or more) or null when no pension is due. */
  readonly kind: 'cesantia' | 'vejez' | null;
  readonly requirements: Requirements;
  /** Final monthly pension, or null when the requirements are not met. */
  readonly monthlyPension: Money | null;
  readonly items: readonly LineItem[];
  readonly notices: readonly Notice[];
}

/** The pension under another reading of a debatable point (same facts, other options). */
export interface Ley73Alternative {
  readonly capTimes: 10 | 25;
  readonly ageRounding: 'completed-years' | 'six-month-rule';
  readonly monthlyPension: Money;
  /** Amount above (positive) or below (negative) the main result. */
  readonly difference: Money;
}

/**
 * - `unit-uma`: cap and art. 167 group in UMA.
 * - `group-minimum-wage`: cap in UMA, group in minimum wages.
 * - `unit-minimum-wage`: cap and group in minimum wages.
 * - `minimum-with-11`, `minimum-without-11`: the 11% over the minimum pension.
 * - `limit-after-age`: the art. 169 limit applied after the art. 171 percentage.
 */
export type Ley73ReadingCode =
  | 'unit-uma'
  | 'group-minimum-wage'
  | 'unit-minimum-wage'
  | 'minimum-with-11'
  | 'minimum-without-11'
  | 'limit-after-age';

/** The pension when only the point named by `code` is read another way. */
export interface Ley73Reading {
  readonly code: Ley73ReadingCode;
  readonly monthlyPension: Money;
  /** Amount above (positive) or below (negative) the main result. */
  readonly difference: Money;
}

export interface Ley73Result extends RegimeResult {
  readonly regime: 'ley73';
  readonly salary: {
    /** Average of the last 250 weeks used (after Modalidad 40, before the cap). */
    readonly average: Money;
    /** Upper limit applied. */
    readonly cap: Money;
    /** Average after the cap: the base of the pension. */
    readonly base: Money;
    /** Base in times `groupUnit`, 4 decimals, and the group of art. 167. */
    readonly times: string;
    /** Unit of the cap (art. 33). */
    readonly unit: 'uma' | 'minimum-wage';
    /** Unit of the group (art. 167). */
    readonly groupUnit: 'uma' | 'minimum-wage';
    readonly group: { readonly from: string; readonly upTo: string | null; readonly basicPercent: string; readonly incrementPercent: string };
  };
  /** Years of increments (may end in .5). */
  readonly increments: string;
  /** Age used for the art. 171 table. */
  readonly ageForTable: number;
  readonly percentOfVejez: number;
  /**
   * `coversRetirement` only compares the pension date with `keptUntil` (or the
   * new weeks with art. 183). False is not a loss of rights: see the notices
   * when age 60 or 65 was reached before `keptUntil`.
   */
  readonly conservation: { readonly lastContributionDate: string; readonly keptUntil: string; readonly days: number; readonly coversRetirement: boolean } | null;
  readonly modalidad40: {
    readonly weeks: number;
    readonly dailySalary: Money;
    /** Highest daily salary allowed for this enrollment. */
    readonly maximum: Money;
    readonly enrollment: Modalidad40Enrollment;
    readonly monthlyCost: Money;
    readonly ratePercent: string;
  } | null;
  /**
   * Amounts under the other readings of the cap (10 or 25 times) and of the
   * age for art. 171, only when they change the pension. The main result keeps
   * the options requested.
   */
  readonly alternatives: readonly Ley73Alternative[];
  /**
   * Amounts under another reading of the unit, of the 11% over the minimum and
   * of the art. 169 limit, only when they change the pension. Each one changes
   * that point alone and keeps the rest of the options.
   */
  readonly otherReadings: readonly Ley73Reading[];
}

/** Twelve months from the estimate date (the last one may be shorter). */
export interface ProjectionYear {
  /** Calendar year in which the period starts. */
  readonly year: number;
  /** First day of the period and first day after it, "YYYY-MM-DD". */
  readonly from: string;
  readonly to: string;
  /** Fraction of the year projected (1 except possibly the last). */
  readonly fraction: string;
  readonly dailySalary: Money;
  /** Employer rate, weighted by the days of the period in each calendar year. */
  readonly employerCvPercent: string;
  readonly contributions: Money;
  readonly balanceEnd: Money;
}

export interface Ley97Result extends RegimeResult {
  readonly regime: 'ley97';
  readonly balance: {
    readonly current: Money;
    readonly projected: Money;
    /** Mandatory (without housing) and voluntary contributions. */
    readonly contributions: Money;
    /** 5% employer housing contributions: zero unless `employerHousing` is true. */
    readonly housingContributions: Money;
    readonly returns: Money;
  };
  readonly projection: readonly ProjectionYear[];
  readonly programmedWithdrawal: Money;
  readonly guaranteedPension: {
    readonly amount: Money;
    readonly base: number;
    readonly factor: string;
    readonly row: number;
    readonly column: number;
    readonly age: number;
  } | null;
  readonly lumpSum: Money | null;
  /**
   * Complement of the Fondo de Pensiones para el Bienestar, up to this amount
   * a month if every requirement of the IMSS is met. Never added to
   * `monthlyPension`. Null when it does not apply (see the notices).
   */
  readonly bienestarComplement: {
    readonly upTo: Money;
    /** Lower of the monthly salary (x 30.4) and the cap. */
    readonly reference: Money;
    readonly cap: Money;
    readonly capYear: number;
    readonly recentDailySalary: Money;
    /** True when `lastYearDailySalary` was not given and the current salary was used. */
    readonly assumedSalary: boolean;
  } | null;
  readonly assumptions: {
    readonly realReturnPercent: string;
    readonly salaryGrowthPercent: string;
    readonly payoutYears: number;
    readonly payoutRatePercent: string;
    readonly cuotaSocialFactor: string;
  };
}

export interface IndicatorInfo {
  readonly daily: Money;
  readonly source: OfficialSource | null;
  readonly overridden: boolean;
  /** True when the value for the date is not published (or not bundled) yet and the last one was used, with a warning. */
  readonly outdated: boolean;
}

export interface PensionResult {
  readonly locale: Locale;
  readonly asOf: string;
  /** Date on which the retirement age is reached, "YYYY-MM-DD" (pension date). */
  readonly retirementDate: string;
  /** Years until retirement, 4 decimals. */
  readonly yearsToRetirement: string;
  readonly weeksAtRetirement: number;
  readonly indicators: {
    readonly uma: IndicatorInfo;
    readonly minimumWage: IndicatorInfo;
    readonly guaranteedPensionFactor: { readonly value: string; readonly overridden: boolean; readonly outdated: boolean } | null;
  };
  readonly ley73Available: boolean;
  readonly ley73: Ley73Result | null;
  readonly ley97: Ley97Result | null;
  /** Which regime gives the higher monthly pension, when both were estimated. */
  readonly comparison: { readonly higher: Regime | 'equal'; readonly difference: Money } | null;
  readonly notices: readonly Notice[];
}
