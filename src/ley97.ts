import { bandOf } from './bands.ts';
import { PensionInputError, assertFactor, collector, int, item, num, oneOf, parseAmount, parseInteger, parsePositive, type Collector } from './common.ts';
import {
  CUOTA_SOCIAL,
  CUOTA_SOCIAL_2023_HIGH,
  GUARANTEED_PENSION_ROWS,
  GUARANTEED_PENSION_TABLE,
  LEY97,
  employerCvRate,
  weeksRequiredIn,
} from './data/ley97.ts';
import { bienestarCapOn } from './data/indicators.ts';
import { addDays, addMonthsClamped, formatISODate, toDayNumber, type CivilDate } from './dates.ts';
import { LABELS, NOTICES, WORDS } from './messages.ts';
import { formatPesos, money, moneyToRational } from './money.ts';
import { Rational, q } from './rational.ts';
import type { Ley97Input, Ley97Result, LineItem, Locale, ProjectionYear } from './types.ts';

export interface Ley97Context {
  readonly locale: Locale;
  readonly asOf: CivilDate;
  readonly retirementDate: CivilDate;
  readonly retirementAge: { readonly years: number; readonly months: number };
  readonly monthsToRetirement: number;
  /** Months before `retirementDate` in which the birthday may fall: 1, or 12 without the months of the age. */
  readonly birthdayMargin: 1 | 12;
  /** Weeks recognized today. */
  readonly currentWeeks: number;
  readonly weeksAtRetirement: number;
  /** Weeks contributed per year until retirement (0 to 52). */
  readonly weeksPerYear: Rational;
  readonly uma: Rational;
  readonly minimumWage: { readonly general: Rational; readonly zlfn: Rational };
  /** INPC factor for the pensión garantizada table, or null when none is bundled or given. */
  readonly guaranteedPensionFactor: Rational | null;
  readonly registeredBefore1997: boolean;
}

const R = (s: string | number): Rational => q(s);
const HUNDRED = R(100);
const DAYS = R(365);

const DEFAULTS = {
  realReturnPercent: '3',
  salaryGrowthPercent: '0',
  payoutRatePercent: '3',
  cuotaSocialFactor: '1',
  /** Payout horizon: until age 85, at least 15 years. */
  payoutUntilAge: 85,
  minPayoutYears: 15,
} as const;

function pow(base: Rational, exp: number): Rational {
  let r = Rational.ONE;
  for (let i = 0; i < exp; i++) r = r.mul(base);
  return r;
}

/**
 * Annual payment per peso of balance of an annuity paid for `years` years at
 * a real rate `rate` (payments at the end of each year). With a zero rate it
 * is 1 / years.
 */
export function annuityFactor(rate: Rational, years: number): Rational {
  if (rate.isZero()) return Rational.of(1, years);
  const growth = pow(Rational.ONE.add(rate), years);
  return rate.mul(growth).div(growth.sub(Rational.ONE));
}

/** Cuota social per day of salary (art. 168 fr. IV and transitorio Tercero of 2020), pesos as printed. */
export function cuotaSocialPerDay(year: number, sbc: Rational, minimumWage: Rational, uma: Rational): Rational {
  if (year < 2023) return Rational.ZERO;
  const band = bandOf(sbc, minimumWage, uma);
  const amount = CUOTA_SOCIAL[band];
  if (amount !== undefined) return R(amount);
  if (year === 2023) {
    const times = sbc.div(uma).round(2);
    const high = CUOTA_SOCIAL_2023_HIGH.find((h) => times.lte(R(h.upTo)));
    if (high) return R(high.amount);
  }
  return Rational.ZERO;
}

/** Row of the pensión garantizada table for an average salary in UMA (rounded to two decimals). */
export function guaranteedPensionRow(times: Rational): number {
  const t = times.round(2);
  const row = GUARANTEED_PENSION_ROWS.findIndex((r) => r.to === null || t.lt(R(r.to)));
  return row;
}

/**
 * Weighted value for a period that may cross January 1: `of(year)` by the
 * days of the period in each calendar year.
 */
function byCalendarYear(from: CivilDate, to: CivilDate, of: (year: number) => Rational): Rational {
  const first = of(from.year);
  const second = of(from.year + 1);
  const newYear = toDayNumber({ year: from.year + 1, month: 1, day: 1 });
  if (toDayNumber(to) <= newYear || first.eq(second)) return first;
  const total = toDayNumber(to) - toDayNumber(from);
  const before = newYear - toDayNumber(from);
  return first.mul(Rational.of(before, total)).add(second.mul(Rational.of(total - before, total)));
}

/**
 * Ley 97 estimate. The weeks required rise every January 1 and only the age is
 * known, not the birthday: when it may fall in the year before and the result
 * changes with it, a warning gives both.
 */
export function computeLey97(ctx: Ley97Context, input: Ley97Input): Ley97Result {
  const main = estimateLey97(ctx, input);
  const year = ctx.retirementDate.year;
  const earliest = addDays(addMonthsClamped(ctx.retirementDate, -ctx.birthdayMargin), 1);
  const newYear: CivilDate = { year, month: 1, day: 1 };
  if (toDayNumber(earliest) >= toDayNumber(newYear) || toDayNumber(ctx.asOf) >= toDayNumber(newYear) || weeksRequiredIn(year - 1) === weeksRequiredIn(year)) {
    return main;
  }
  const retirementDate = addDays(newYear, -1);
  const gap = R(toDayNumber(ctx.retirementDate) - toDayNumber(retirementDate)).div(DAYS);
  const other = estimateLey97(
    {
      ...ctx,
      retirementDate,
      monthsToRetirement: Math.max(0, ctx.monthsToRetirement - Number(gap.mul(R(12)).floor())),
      weeksAtRetirement: Math.max(ctx.currentWeeks, Number(R(ctx.weeksAtRetirement).sub(ctx.weeksPerYear.mul(gap)).floor())),
    },
    input,
  );
  const topped = (r: Ley97Result): boolean => r.items.some((i) => i.id === 'guaranteed-complement');
  const sameTable = main.guaranteedPension?.amount.centavos === other.guaranteedPension?.amount.centavos;
  if (main.requirements.met === other.requirements.met && (sameTable || !(topped(main) || topped(other)))) return main;
  const W = WORDS[ctx.locale];
  const outcome = (r: Ley97Result): string =>
    r.monthlyPension ? `${r.monthlyPension.formatted} ${W.perMonth}` : `${W.noPension} ${r.lumpSum?.formatted ?? ''}`.trim();
  const message = NOTICES[ctx.locale]['year-change']({
    age: ctx.retirementAge.years,
    year,
    before: year - 1,
    weeksBefore: int(other.requirements.weeksRequired),
    weeksAfter: int(main.requirements.weeksRequired),
    a: outcome(other),
    b: outcome(main),
  });
  return { ...main, notices: [{ code: 'year-change', level: 'warning', message }, ...main.notices] };
}

function estimateLey97(ctx: Ley97Context, input: Ley97Input): Ley97Result {
  const { locale } = ctx;
  const W = WORDS[locale];
  const L = LABELS[locale];
  const N = NOTICES[locale];
  const c: Collector = collector(locale);
  const items: LineItem[] = [];
  const add = (spec: Parameters<typeof item>[0]): LineItem => {
    const li = item(spec);
    items.push(li);
    return li;
  };

  // ---------------------------------------------------------------- input
  const lifetime = parsePositive(input.lifetimeAverageDailySalary, 'ley97.lifetimeAverageDailySalary').round(2);
  let sbc = parseAmount(input.currentDailySalary, 'ley97.currentDailySalary', lifetime).round(2);
  const lastYear = parseAmount(input.lastYearDailySalary, 'ley97.lastYearDailySalary', Rational.ZERO).round(2);
  const employerHousing = input.employerHousing === true;
  const zone = oneOf(input.zone, ['general', 'zlfn'] as const, 'ley97.zone', 'general');
  const minimumWage = ctx.minimumWage[zone];
  const sbcCap = ctx.uma.mul(R(LEY97.sbcCapTimes)).round(2);
  if (sbc.gt(sbcCap)) {
    c.notify('sbc-capped', 'warning', N['sbc-capped']({ asked: formatPesos(sbc), cap: formatPesos(sbcCap) }));
    sbc = sbcCap;
  }
  for (const asked of [lifetime, lastYear]) {
    if (asked.gt(sbcCap)) c.notify('salary-over-25', 'warning', N['salary-over-25']({ asked: formatPesos(asked), cap: formatPesos(sbcCap) }));
  }
  if (sbc.lt(minimumWage)) {
    c.notify('sbc-raised', 'warning', N['sbc-raised']({ asked: formatPesos(sbc), min: formatPesos(minimumWage) }));
    sbc = minimumWage;
  }
  const balance = input.balance ?? {};
  const rcv = parseAmount(balance.rcv, 'ley97.balance.rcv', Rational.ZERO);
  const housing = parseAmount(balance.housing, 'ley97.balance.housing', Rational.ZERO);
  const voluntary = parseAmount(balance.voluntary, 'ley97.balance.voluntary', Rational.ZERO);
  const voluntaryMonthly = parseAmount(input.voluntaryMonthly, 'ley97.voluntaryMonthly', Rational.ZERO);
  const a = input.assumptions ?? {};
  const realReturn = parseAmount(a.realReturnPercent, 'ley97.assumptions.realReturnPercent', R(DEFAULTS.realReturnPercent));
  const growth = parseAmount(a.salaryGrowthPercent, 'ley97.assumptions.salaryGrowthPercent', R(DEFAULTS.salaryGrowthPercent));
  const payoutRate = parseAmount(a.payoutRatePercent, 'ley97.assumptions.payoutRatePercent', R(DEFAULTS.payoutRatePercent));
  const csField = 'ley97.assumptions.cuotaSocialFactor';
  const csFactor = assertFactor(parseAmount(a.cuotaSocialFactor, csField, R(DEFAULTS.cuotaSocialFactor)), csField);
  for (const [field, value] of [
    ['realReturnPercent', realReturn],
    ['salaryGrowthPercent', growth],
    ['payoutRatePercent', payoutRate],
  ] as const) {
    if (value.gt(R(20))) throw new PensionInputError(`ley97.assumptions.${field}`, 'must be at most 20 (percent)');
  }
  const defaultPayout = Math.max(DEFAULTS.minPayoutYears, DEFAULTS.payoutUntilAge - ctx.retirementAge.years);
  const payoutYears = parseInteger(a.payoutYears, 'ley97.assumptions.payoutYears', 1, 60, defaultPayout);

  // ---------------------------------------------------------------- projection of the balance
  const r = realReturn.div(HUNDRED);
  const g = growth.div(HUNDRED);
  const density = ctx.weeksPerYear.div(R(52));
  const current = rcv.add(housing).add(voluntary);
  const fullYears = Math.floor(ctx.monthsToRetirement / 12);
  const restMonths = ctx.monthsToRetirement % 12;
  const projection: ProjectionYear[] = [];
  let bal = current;
  let contributed = Rational.ZERO;
  let housingContributed = Rational.ZERO;
  let salary = sbc;
  let usedPre2023 = false;
  let socialTotal = Rational.ZERO;
  const periods = fullYears + (restMonths > 0 ? 1 : 0);
  for (let k = 0; k < periods; k++) {
    const months = k < fullYears ? 12 : restMonths;
    const from = addMonthsClamped(ctx.asOf, 12 * k);
    const to = addMonthsClamped(ctx.asOf, 12 * k + months);
    const year = from.year;
    const fraction = Rational.of(months, 12);
    if (k > 0) salary = Rational.min(salary.mul(Rational.ONE.add(g)), sbcCap);
    if (year < 2023) usedPre2023 = true;
    const band = bandOf(salary, minimumWage, ctx.uma);
    const cv = byCalendarYear(from, to, (y) => R(employerCvRate(y, band)));
    const days = DAYS.mul(fraction).mul(density);
    const rate = R(LEY97.retiroPercent).add(cv).add(R(LEY97.workerCvPercent)).div(HUNDRED);
    const mandatory = salary.mul(days).mul(rate);
    const socialPerDay = byCalendarYear(from, to, (y) => cuotaSocialPerDay(y, salary, minimumWage, ctx.uma));
    const social = socialPerDay.mul(days).mul(csFactor);
    const housing5 = employerHousing ? salary.mul(days).mul(R(LEY97.housingEmployerPercent)).div(HUNDRED) : Rational.ZERO;
    socialTotal = socialTotal.add(social);
    const vol = voluntaryMonthly.mul(R(12)).mul(fraction);
    const contribution = mandatory.add(social).add(vol);
    bal = bal.mul(Rational.ONE.add(r.mul(fraction))).add(contribution).add(housing5);
    housingContributed = housingContributed.add(housing5);
    contributed = contributed.add(contribution);
    projection.push({
      year,
      from: formatISODate(from),
      to: formatISODate(to),
      fraction: num(fraction),
      dailySalary: money(salary),
      employerCvPercent: cv.toFixed(3),
      contributions: money(contribution.add(housing5)),
      balanceEnd: money(bal),
    });
  }
  if (usedPre2023) c.notify('pre-2023', 'info', N['pre-2023']({}));

  const currentItem = add({
    id: 'balance-current',
    label: L['balance-current'],
    kind: 'add',
    section: 'balance',
    value: current,
    formula: `${W.rcv} ${formatPesos(rcv)} + ${W.housing} ${formatPesos(housing)} + ${W.voluntary} ${formatPesos(voluntary)}`,
    legalBasis: housing.isZero() ? ['LSS 1997 art. 159 fr. I'] : ['LSS 1997 art. 159 fr. I', 'Ley del INFONAVIT art. 40'],
  });
  const first = projection[0];
  const last = projection[projection.length - 1];
  const contribItem = add({
    id: 'contributions',
    label: L['contributions'],
    kind: 'add',
    section: 'balance',
    value: contributed,
    formula:
      first && last
        ? `${num(R(ctx.monthsToRetirement).div(R(12)))} ${W.years}, ${num(ctx.weeksPerYear)} ${W.weeksPerYear}: SBC ${formatPesos(moneyToRational(first.dailySalary))} × (2% + ${first.employerCvPercent}%${first.employerCvPercent === last.employerCvPercent ? '' : ` → ${last.employerCvPercent}%`} + 1.125%)${socialTotal.isZero() ? '' : ` + ${W.cuotaSocial}`}${voluntaryMonthly.isZero() ? '' : ` + ${formatPesos(voluntaryMonthly)} ${W.perMonth}`}`
        : W.noContributions,
    legalBasis: ['LSS 1997 art. 168', 'Decreto DOF 16-12-2020, transitorios Segundo y Tercero'],
    estimate: true,
  });
  const housingItem = employerHousing
    ? add({
        id: 'housing-contributions',
        label: L['housing-contributions'],
        kind: 'add',
        section: 'balance',
        value: housingContributed,
        formula: first ? `SBC ${formatPesos(moneyToRational(first.dailySalary))} × 5%, ${num(R(ctx.monthsToRetirement).div(R(12)))} ${W.years}` : W.noContributions,
        legalBasis: ['Ley del INFONAVIT art. 29 fr. II', 'Ley del INFONAVIT art. 40'],
        estimate: true,
      })
    : null;
  const housingAdded = housingItem ? moneyToRational(housingItem.amount) : Rational.ZERO;
  const projectedRounded = moneyToRational(money(bal));
  const returnsItem = add({
    id: 'returns',
    label: L['returns'],
    kind: 'add',
    section: 'balance',
    value: projectedRounded.sub(moneyToRational(currentItem.amount)).sub(moneyToRational(contribItem.amount)).sub(housingAdded),
    formula: `${num(realReturn)}% ${W.realPerYear}`,
    legalBasis: ['LSS 1997 art. 159 fr. I'],
    estimate: true,
  });
  const projectedItem = add({
    id: 'balance-projected',
    label: L['balance-projected'],
    kind: 'subtotal',
    section: 'balance',
    value: projectedRounded,
    formula: `${formatPesos(moneyToRational(currentItem.amount))} + ${formatPesos(moneyToRational(contribItem.amount))}${housingItem ? ` + ${formatPesos(housingAdded)}` : ''} + ${formatPesos(moneyToRational(returnsItem.amount))}`,
    legalBasis: ['LSS 1997 art. 159 fr. I'],
    estimate: ctx.monthsToRetirement > 0,
  });
  const projected = moneyToRational(projectedItem.amount);

  // ---------------------------------------------------------------- requirements
  const year = ctx.retirementDate.year;
  const weeksRequired = weeksRequiredIn(year);
  const age = ctx.retirementAge.years;
  const weeks = ctx.weeksAtRetirement;
  const ageOk = age >= LEY97.cesantiaAge;
  const weeksOk = weeks >= weeksRequired;
  const kind = ageOk && weeksOk ? (age >= LEY97.vejezAge ? 'vejez' : 'cesantia') : null;
  if (kind === 'cesantia') c.notify('cesantia-unemployed', 'info', N['cesantia-unemployed']({ basis: W.unemployed97 }));
  c.notify('weeks-required', 'info', N['weeks-required']({ year, weeks: int(weeksRequired) }));

  const assumptions: Ley97Result['assumptions'] = {
    realReturnPercent: num(realReturn),
    salaryGrowthPercent: num(growth),
    payoutYears,
    payoutRatePercent: num(payoutRate),
    cuotaSocialFactor: num(csFactor),
  };
  const balanceInfo: Ley97Result['balance'] = {
    current: currentItem.amount,
    projected: projectedItem.amount,
    contributions: contribItem.amount,
    housingContributions: money(housingAdded),
    returns: returnsItem.amount,
  };

  // Retiro programado (art. 194): annual payment = balance / cost of one unit of annuity.
  const factor = annuityFactor(payoutRate.div(HUNDRED), payoutYears);
  const programmed = projected.mul(factor).div(R(12)).round(2);

  // Pensión garantizada (art. 170 and transitorio Cuarto of 2020).
  let guaranteed: Ley97Result['guaranteedPension'] = null;
  if (ageOk && weeksOk) {
    const row = guaranteedPensionRow(lifetime.div(ctx.uma));
    const ageIndex = Math.min(age, LEY97.vejezAge) - LEY97.cesantiaAge;
    const column = Math.min(10, Math.floor((weeks - weeksRequired) / LEY97.weeksStepPerYear));
    const baseAmount = GUARANTEED_PENSION_TABLE[row]?.[ageIndex]?.[column];
    /* c8 ignore next */
    if (baseAmount === undefined) throw new Error('unreachable: guaranteed pension table index');
    const pgFactor = ctx.guaranteedPensionFactor ?? Rational.ONE;
    if (ctx.guaranteedPensionFactor === null) c.notify('pg-not-updated', 'warning', N['pg-not-updated']({}));
    guaranteed = {
      amount: money(R(baseAmount).mul(pgFactor)),
      base: baseAmount,
      factor: pgFactor.toFixed(6),
      row,
      column,
      age: ageIndex + LEY97.cesantiaAge,
    };
  }

  let monthlyPension: Ley97Result['monthlyPension'] = null;
  let lumpSum: Ley97Result['lumpSum'] = null;
  let bienestar: Ley97Result['bienestarComplement'] = null;
  if (kind !== null && guaranteed) {
    const rp = add({
      id: 'programmed-withdrawal',
      label: L['programmed-withdrawal'],
      kind: 'add',
      value: programmed,
      formula: `${formatPesos(projected)} × ${factor.toFixed(6)} ÷ 12 (${payoutYears} ${W.years}, ${num(payoutRate)}% ${W.real})`,
      legalBasis: ['LSS 1997 art. 157 fr. II', 'LSS 1997 art. 159 fr. V', 'LSS 1997 art. 194'],
      estimate: true,
    });
    const pg = moneyToRational(guaranteed.amount);
    const rows = ['1 SM - 1.99', '2.0 - 2.99', '3.0 - 3.99', '4.0 - 4.99', '5.0+'];
    const pgFormula = `${W.table}: ${rows[guaranteed.row] ?? ''} UMA, ${guaranteed.age === 65 ? '65+' : guaranteed.age} ${W.years}, ${W.column} ${guaranteed.column + 1}/11 → ${formatPesos(R(guaranteed.base))} × ${guaranteed.factor} (INPC)`;
    let total = moneyToRational(rp.amount);
    if (pg.gt(total)) {
      const complement = add({
        id: 'guaranteed-complement',
        label: L['guaranteed-complement'],
        kind: 'add',
        value: pg.sub(total),
        formula: `${formatPesos(pg)} (${pgFormula}) - ${formatPesos(total)}`,
        legalBasis: ['LSS 1997 art. 170', 'LSS 1997 art. 172', 'Decreto DOF 16-12-2020, transitorio Cuarto'],
      });
      total = total.add(moneyToRational(complement.amount));
      c.notify('pg-applies', 'info', N['pg-applies']({ pg: formatPesos(pg) }));
    }
    const totalItem = add({
      id: 'total',
      label: L[kind === 'vejez' ? 'total-vejez' : 'total-cesantia'],
      kind: 'total',
      value: total,
      formula: W.sumAbove,
      legalBasis: kind === 'vejez' ? ['LSS 1997 art. 162', 'LSS 1997 art. 164'] : ['LSS 1997 art. 154', 'LSS 1997 art. 157'],
      estimate: total.gt(pg),
    });
    add({
      id: 'guaranteed-pension',
      label: L['guaranteed-pension'],
      kind: 'info',
      section: 'reference',
      value: pg,
      formula: pgFormula,
      legalBasis: ['LSS 1997 art. 170', 'Decreto DOF 16-12-2020, transitorio Cuarto'],
    });
    monthlyPension = totalItem.amount;

    // Fondo de Pensiones para el Bienestar: apart from the pension, never added to it.
    const asOfISO = formatISODate(ctx.asOf);
    const capInfo = bienestarCapOn(asOfISO);
    if (ctx.registeredBefore1997) {
      c.notify('fpb-before-1997', 'info', N['fpb-before-1997']({}));
    } else if (!capInfo) {
      c.notify('fpb-no-cap', 'warning', N['fpb-no-cap']({ date: asOfISO }));
    } else {
      const assumedSalary = lastYear.isZero();
      const recent = assumedSalary ? sbc : lastYear;
      const cap = R(capInfo.entry.monthly);
      const salaryMonthly = recent.mul(R('30.4')).round(2);
      const reference = Rational.min(salaryMonthly, cap);
      const gap = reference.sub(total);
      const capYear = Number(capInfo.entry.from.slice(0, 4));
      const params = { upto: formatPesos(gap), reference: formatPesos(reference), pension: formatPesos(total), salary: formatPesos(recent), cap: formatPesos(cap), year: capYear };
      if (!gap.gt(Rational.ZERO)) {
        c.notify('fpb-none', 'info', N['fpb-none'](params));
      } else if (kind === 'cesantia') {
        c.notify('fpb-age', 'info', N['fpb-age'](params));
      } else {
        bienestar = {
          upTo: money(gap),
          reference: money(reference),
          cap: money(cap),
          capYear,
          recentDailySalary: money(recent),
          assumedSalary,
        };
        add({
          id: 'fpb-complement',
          label: L['fpb-complement'],
          kind: 'info',
          section: 'reference',
          value: gap,
          formula: `${W.min}(${formatPesos(recent)} × 30.4 = ${formatPesos(salaryMonthly)}, ${formatPesos(cap)} [${capYear}]) - ${formatPesos(total)}`,
          legalBasis: ['Decreto DOF 30-04-2024, transitorio Segundo, inciso c)', 'IMSS, Fondo de Pensiones para el Bienestar'],
          estimate: true,
        });
        c.notify('fpb', 'warning', N['fpb']({ ...params, assumed: assumedSalary ? 1 : 0 }));
        if (capInfo.outdated) c.notify('fpb-cap-outdated', 'warning', N['fpb-cap-outdated'](params));
      }
    }
    c.notify('renta-vitalicia', 'info', N['renta-vitalicia']({}));
  } else if (ageOk) {
    const lump = add({
      id: 'lump-sum',
      label: L['lump-sum'],
      kind: 'total',
      section: 'balance',
      value: projected,
      formula: `${int(weeks)} ${W.weeks} < ${int(weeksRequired)}`,
      legalBasis: age >= LEY97.vejezAge ? ['LSS 1997 art. 162, segundo párrafo'] : ['LSS 1997 art. 154, tercer párrafo'],
      estimate: ctx.monthsToRetirement > 0,
    });
    lumpSum = lump.amount;
    c.notify(
      'negativa',
      'warning',
      N['negativa']({ weeks: int(weeks), required: int(weeksRequired), medical: weeks >= LEY97.weeksForMedicalCare ? 1 : 0 }),
    );
  } else {
    c.notify('ley97-age-short', 'warning', N['ley97-age-short']({ age }));
  }

  if (!housing.isZero()) c.notify('housing', 'info', N['housing']({}));
  if (contributed.sub(voluntaryMonthly.mul(R(ctx.monthsToRetirement))).gt(Rational.ZERO)) {
    const code = employerHousing ? 'housing-projected' : 'housing-not-projected';
    c.notify(code, 'warning', N[code]({}));
  }
  if (ctx.monthsToRetirement > 0 || !voluntaryMonthly.isZero()) {
    c.notify('projection', 'warning', N['projection']({ r: num(realReturn), g: num(growth), years: payoutYears, rp: num(payoutRate) }));
  }
  if (csFactor.eq(Rational.ONE) && !socialTotal.isZero()) {
    c.notify('cuota-social', 'info', N['cuota-social']({}));
  }

  return {
    regime: 'ley97',
    kind,
    requirements: { ageRequired: LEY97.cesantiaAge, ageAtRetirement: age, weeksRequired, weeksAtRetirement: weeks, met: kind !== null },
    monthlyPension,
    items,
    notices: c.notices,
    balance: balanceInfo,
    projection,
    programmedWithdrawal: money(programmed),
    guaranteedPension: guaranteed,
    lumpSum,
    bienestarComplement: bienestar,
    assumptions,
  };
}
