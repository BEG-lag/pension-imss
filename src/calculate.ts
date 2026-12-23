import { PensionInputError, assertFactor, collector, parseAmount, parseInteger } from './common.ts';
import {
  guaranteedPensionUpdateOn,
  inpcOf,
  lastGuaranteedPensionUpdateBefore,
  lastUmaBefore,
  minimumWageOn,
  umaOn,
  type OfficialSource,
} from './data/indicators.ts';
import { addMonthsClamped, formatISODate, parseISODate } from './dates.ts';
import { computeLey73 } from './ley73.ts';
import { computeLey97 } from './ley97.ts';
import { NOTICES } from './messages.ts';
import { formatPesos, money, moneyToRational } from './money.ts';
import { Rational, q } from './rational.ts';
import type { Age, CalculateOptions, IndicatorInfo, PensionInput, PensionResult } from './types.ts';

function parseAge(value: Age | undefined, field: string): { years: number; months: number } {
  if (!value || typeof value !== 'object') throw new PensionInputError(field, 'is required');
  return {
    years: parseInteger(value.years, `${field}.years`, 15, 100),
    months: parseInteger(value.months, `${field}.months`, 0, 11, 0),
  };
}

/**
 * Estimates the IMSS old-age (vejez) or cesantía en edad avanzada pension
 * under the Ley del Seguro Social of 1973 and/or the current law (1997,
 * reformed in 2020). Pure function: same input, same output, no I/O.
 *
 * Rounding rules (see README, "Rounding"):
 *  1. Salaries are rounded to centavos.
 *  2. Percentages, weeks and the "veces" of a salary stay exact fractions
 *     (the "veces" are rounded to two decimals only to pick a table row).
 *  3. Each line item is computed exactly and rounded once, half away from
 *     zero; percentages apply to the rounded subtotal shown above them.
 *  4. Subtotals and totals are sums of rounded line items.
 */
export function calculatePension(input: PensionInput, options: CalculateOptions = {}): PensionResult {
  const locale = options.locale ?? 'es';
  const N = NOTICES[locale];
  const c = collector(locale);

  // ---------------------------------------------------------------- dates and ages
  const asOf = typeof input.asOf === 'string' ? parseISODate(input.asOf) : null;
  if (!asOf) throw new PensionInputError('asOf', `expected a valid date "YYYY-MM-DD", got ${JSON.stringify(input.asOf)}`);
  const asOfISO = formatISODate(asOf);
  const currentAge = parseAge(input.currentAge, 'currentAge');
  const retirementAge = parseAge(input.retirementAge, 'retirementAge');
  const currentMonths = input.currentAge.months as unknown;
  const monthsKnown = currentMonths !== undefined && currentMonths !== '';
  const monthsToRetirement = retirementAge.years * 12 + retirementAge.months - (currentAge.years * 12 + currentAge.months);
  if (monthsToRetirement < 0) throw new PensionInputError('retirementAge', 'must not be lower than the current age');
  const retirementDate = addMonthsClamped(asOf, monthsToRetirement);
  const retirementISO = formatISODate(retirementDate);

  // ---------------------------------------------------------------- weeks
  // Runtime guard for untyped callers (plain JS, URL parameters).
  const weeksIn = input.weeks as PensionInput['weeks'] | undefined;
  if (!weeksIn) throw new PensionInputError('weeks', 'is required');
  const currentWeeks = Number(parseAmount(weeksIn.current, 'weeks.current', Rational.ZERO).floor());
  if (currentWeeks > 5000) throw new PensionInputError('weeks.current', 'must be at most 5,000');
  const perYear = parseAmount(weeksIn.perYear, 'weeks.perYear', q(52));
  if (perYear.gt(q(52))) throw new PensionInputError('weeks.perYear', 'must be at most 52');
  const weeksAtRetirement = Number(q(currentWeeks).add(perYear.mul(Rational.of(monthsToRetirement, 12))).floor());

  // ---------------------------------------------------------------- indicators
  const ind = input.indicators ?? {};
  const umaEntry = umaOn(asOfISO);
  const oldUma = umaEntry ? undefined : lastUmaBefore(asOfISO);
  let uma: { value: Rational; source: OfficialSource | null; overridden: boolean; outdated: boolean };
  if (ind.umaDaily !== undefined && ind.umaDaily !== '') {
    const value = parseAmount(ind.umaDaily, 'indicators.umaDaily', Rational.ZERO);
    if (value.isZero()) throw new PensionInputError('indicators.umaDaily', 'must be greater than zero');
    uma = { value, source: null, overridden: true, outdated: false };
    c.notify('uma-override', 'info', N['uma-override']({ value: formatPesos(value) }));
  } else if (umaEntry) {
    uma = { value: q(umaEntry.daily), source: umaEntry.source, overridden: false, outdated: false };
  } else if (oldUma) {
    uma = { value: q(oldUma.daily), source: oldUma.source, overridden: false, outdated: true };
    c.notify('uma-outdated', 'warning', N['uma-outdated']({ value: formatPesos(q(oldUma.daily)), date: asOfISO, until: oldUma.to }));
  } else {
    throw new PensionInputError('indicators.umaDaily', `no official UMA is bundled for ${asOfISO}; pass it explicitly`);
  }
  const mwEntry = minimumWageOn(asOfISO);
  let minimumWage: { value: Rational; zlfn: Rational; source: OfficialSource | null; overridden: boolean; outdated: boolean };
  if (ind.minimumWageDaily !== undefined && ind.minimumWageDaily !== '') {
    const value = parseAmount(ind.minimumWageDaily, 'indicators.minimumWageDaily', Rational.ZERO);
    if (value.isZero()) throw new PensionInputError('indicators.minimumWageDaily', 'must be greater than zero');
    minimumWage = { value, zlfn: mwEntry ? q(mwEntry.zlfn) : value, source: null, overridden: true, outdated: false };
    c.notify('minimum-wage-override', 'info', N['minimum-wage-override']({ value: formatPesos(value) }));
    // The manual value is the general one: the border zone has its own.
    if (input.ley97?.zone === 'zlfn') {
      const code = mwEntry ? 'border-official' : 'border-manual';
      c.notify(code, 'warning', N[code]({ value: formatPesos(value), used: formatPesos(minimumWage.zlfn), date: asOfISO }));
    }
  } else if (mwEntry) {
    minimumWage = { value: q(mwEntry.general), zlfn: q(mwEntry.zlfn), source: mwEntry.source, overridden: false, outdated: false };
  } else {
    throw new PensionInputError('indicators.minimumWageDaily', `no official minimum wage is bundled for ${asOfISO}; pass it explicitly`);
  }
  let pgFactor: { value: Rational; overridden: boolean; outdated: boolean } | null = null;
  if (ind.guaranteedPensionFactor !== undefined && ind.guaranteedPensionFactor !== '') {
    const field = 'indicators.guaranteedPensionFactor';
    const value = assertFactor(parseAmount(ind.guaranteedPensionFactor, field, Rational.ZERO), field);
    pgFactor = { value, overridden: true, outdated: false };
    c.notify('pg-override', 'info', N['pg-override']({ value: value.toFixed(6) }));
  } else {
    const inForce = guaranteedPensionUpdateOn(asOfISO);
    const update = inForce ?? lastGuaranteedPensionUpdateBefore(asOfISO);
    const from = update ? inpcOf(update.inpcFrom) : undefined;
    const to = update ? inpcOf(update.inpcTo) : undefined;
    if (from && to) pgFactor = { value: q(to.value).div(q(from.value)), overridden: false, outdated: !inForce };
    if (pgFactor?.outdated && input.ley97 && update) {
      c.notify('pg-outdated', 'warning', N['pg-outdated']({ value: pgFactor.value.toFixed(6), until: update.to }));
    }
  }

  c.notify('real-terms', 'info', N['real-terms']({ date: asOfISO }));
  if (monthsToRetirement > 0 && (!umaOn(retirementISO) || !minimumWageOn(retirementISO))) {
    c.notify('future-values', 'info', N['future-values']({ date: retirementISO }));
  }

  // A minimum wage already published for the retirement date raises the minimum pension (Ley 73).
  const mwAtRetirement = minimumWage.overridden ? undefined : minimumWageOn(retirementISO);
  const publishedMinimumWage =
    monthsToRetirement > 0 && mwAtRetirement && mwEntry && mwAtRetirement.from > mwEntry.from
      ? { value: q(mwAtRetirement.general), from: mwAtRetirement.from }
      : null;

  // ---------------------------------------------------------------- regimes
  const ley73Available = input.registeredBefore1997 === true;
  let ley73: PensionResult['ley73'] = null;
  if (ley73Available && !input.ley73 && input.ley97) c.notify('ley73-missing', 'warning', N['ley73-missing']({}));
  if (input.ley73) {
    if (!ley73Available) {
      c.notify('ley73-not-available', 'warning', N['ley73-not-available']({}));
    } else {
      ley73 = computeLey73(
        {
          locale,
          asOf,
          currentAge: { years: currentAge.years, months: monthsKnown ? currentAge.months : null },
          retirementDate,
          retirementAge,
          weeksAtRetirement,
          currentWeeks,
          monthsToRetirement,
          weeksPerYear: perYear,
          uma: uma.value,
          minimumWage: minimumWage.value,
          publishedMinimumWage,
        },
        input.ley73,
        input.options?.ley73,
      );
    }
  }

  let ley97: PensionResult['ley97'] = null;
  if (input.ley97) {
    if (retirementDate.year < 2021) {
      c.notify('ley97-pre-reform', 'warning', N['ley97-pre-reform']({ year: retirementDate.year }));
    } else {
      ley97 = computeLey97(
        {
          locale,
          asOf,
          retirementDate,
          retirementAge,
          monthsToRetirement,
          birthdayMargin: monthsKnown ? 1 : 12,
          currentWeeks,
          weeksAtRetirement,
          weeksPerYear: monthsToRetirement > 0 ? perYear : Rational.ZERO,
          uma: uma.value,
          minimumWage: { general: minimumWage.value, zlfn: minimumWage.zlfn },
          guaranteedPensionFactor: pgFactor ? pgFactor.value : null,
          registeredBefore1997: ley73Available,
        },
        input.ley97,
      );
    }
  }

  if (ley73?.modalidad40 && ley97) c.notify('m40-not-in-ley97', 'warning', N['m40-not-in-ley97']({}));

  let comparison: PensionResult['comparison'] = null;
  if (ley73?.monthlyPension && ley97?.monthlyPension) {
    const a = moneyToRational(ley73.monthlyPension);
    const b = moneyToRational(ley97.monthlyPension);
    const cmp = a.cmp(b);
    const diff = cmp >= 0 ? a.sub(b) : b.sub(a);
    comparison = { higher: cmp > 0 ? 'ley73' : cmp < 0 ? 'ley97' : 'equal', difference: money(diff) };
    const code = cmp > 0 ? 'compare-ley73' : cmp < 0 ? 'compare-ley97' : 'compare-equal';
    c.notify(code, 'info', N[code]({ diff: formatPesos(diff) }));
  }

  const info = (x: { value: Rational; source: OfficialSource | null; overridden: boolean; outdated: boolean }): IndicatorInfo => ({
    daily: money(x.value),
    source: x.source,
    overridden: x.overridden,
    outdated: x.outdated,
  });

  return {
    locale,
    asOf: asOfISO,
    retirementDate: retirementISO,
    yearsToRetirement: Rational.of(monthsToRetirement, 12).toFixed(4),
    weeksAtRetirement,
    indicators: {
      uma: info(uma),
      minimumWage: info(minimumWage),
      guaranteedPensionFactor: pgFactor ? { value: pgFactor.value.toFixed(6), overridden: pgFactor.overridden, outdated: pgFactor.outdated } : null,
    },
    ley73Available,
    ley73,
    ley97,
    comparison,
    notices: c.notices,
  };
}
