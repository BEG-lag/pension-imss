import { ARTICLE_167_TABLE, CESANTIA_PERCENT, LEY73 } from './data/ley73.ts';
import { employerCvRate, LEY97 } from './data/ley97.ts';
import { bandOf } from './bands.ts';
import { PensionInputError, collector, int, item, num, oneOf, parseAmount, parseInteger, parsePositive, pct, type Collector } from './common.ts';
import { addDays, addMonthsClamped, formatISODate, parseISODate, toDayNumber, type CivilDate } from './dates.ts';
import { LABELS, NOTICES, WORDS } from './messages.ts';
import { formatPesos, money, moneyToRational } from './money.ts';
import { Rational, q } from './rational.ts';
import type {
  Ley73Alternative,
  Ley73Input,
  Ley73Options,
  Ley73Reading,
  Ley73ReadingCode,
  Ley73Result,
  LineItem,
  Locale,
  Modalidad40Enrollment,
} from './types.ts';

export interface Ley73Context {
  readonly locale: Locale;
  readonly asOf: CivilDate;
  /** Age on `asOf`; `months` is null when it was not given. */
  readonly currentAge: { readonly years: number; readonly months: number | null };
  readonly retirementDate: CivilDate;
  readonly retirementAge: { readonly years: number; readonly months: number };
  /** Weeks at retirement before Modalidad 40. */
  readonly weeksAtRetirement: number;
  /** Weeks recognized today. */
  readonly currentWeeks: number;
  readonly monthsToRetirement: number;
  /** Ordinary weeks contributed per year until retirement (0 to 52). */
  readonly weeksPerYear: Rational;
  readonly uma: Rational;
  readonly minimumWage: Rational;
  /** Minimum wage already published for the retirement date, when it is later than the one of `asOf`. */
  readonly publishedMinimumWage: { readonly value: Rational; readonly from: string } | null;
}

const R = (s: string | number): Rational => q(s);
const DAYS_PER_YEAR = R(365);
const MONTHS = R(12);
const HUNDRED = R(100);

const BASIS = {
  avg: 'LSS 1973 art. 167',
  cap: 'LSS 1973 art. 33',
  spouse: 'LSS 1973 art. 164 fr. I',
  children: 'LSS 1973 art. 164 fr. II',
  parents: 'LSS 1973 art. 164 fr. III',
  alone: 'LSS 1973 art. 164 fr. IV',
  singleParent: 'LSS 1973 art. 164 fr. V',
  care: 'LSS 1973 art. 166',
  limit: 'LSS 1973 art. 169',
  cesantia: 'LSS 1973 art. 171',
  minimum: 'LSS 1973 art. 168',
  transitory2001a: 'Decreto DOF 20-12-2001, art. Décimo Cuarto Transitorio, inc. a) (reformado DOF 05-01-2004)',
  transitory2001b: 'Decreto DOF 20-12-2001, art. Décimo Cuarto Transitorio, inc. b) (reformado DOF 05-01-2004)',
  aguinaldo: 'LSS 1973 art. 167, último párrafo',
  m40: 'LSS 1997 art. 218',
  m40Agreement: 'IMSS, Consejo Técnico, acuerdo ACDO.AS2.HCT.101026/302.P.DG (DOF 21-10-2026)',
} as const;

const CRITERIA = {
  // Read in the official engrose of the AD 1/2023; the rest, as that ruling cites them.
  capRead: 'Amparo directo 1/2023, Segunda Sala, 19-04-2023 (precedente obligatorio)',
  capCited: ['2a./J. 85/2010 (reg. 164218)', '2a./J. 164/2019 (10a.) (reg. 2021504)', '2a./J. 14/2021 (11a.) (reg. 2023912)'],
  capUmaCited: 'Amparo en revisión 266/2022, Segunda Sala, 08-02-2023',
  capImss: 'IMSS, H. Consejo Técnico, boletín de prensa 064/2020 (06-02-2020)',
  factor: ['Contradicción de tesis 78/2017, Segunda Sala, 09-08-2017'],
} as const;

/** Monthly amount of a daily value under the annual pensions of art. 167: daily x 365 / 12. */
function monthlyOf(daily: Rational): Rational {
  return daily.mul(DAYS_PER_YEAR).div(MONTHS);
}

/**
 * Years of annual increments for `weeks` recognized weeks (art. 167): one per
 * full 52 weeks beyond 500; a remainder of 13 to 26 weeks earns half, more
 * than 26 a full increment.
 */
export function incrementYears(weeks: number): Rational {
  const excess = Math.max(0, weeks - LEY73.minimumWeeks);
  const full = Math.floor(excess / LEY73.weeksPerIncrement);
  const rest = excess % LEY73.weeksPerIncrement;
  let extra = Rational.ZERO;
  if (rest > LEY73.fullIncrementOverWeeks) extra = Rational.ONE;
  else if (rest >= LEY73.halfIncrementFromWeeks) extra = Rational.of(1, 2);
  return R(full).add(extra);
}

/** Group of the art. 167 table for a salary of `times` the unit (rounded to 2 decimals). */
export function article167Group(times: Rational): { index: number; from: string } {
  const t = times.round(2);
  for (let i = 0; i < ARTICLE_167_TABLE.length; i++) {
    const upTo = ARTICLE_167_TABLE[i]?.upTo;
    if (upTo === null || upTo === undefined || t.lte(R(upTo))) {
      const prev = i === 0 ? null : ARTICLE_167_TABLE[i - 1]?.upTo;
      return { index: i, from: prev ? R(prev).add(Rational.of(1, 100)).toFixed(2) : '0.00' };
    }
  }
  /* c8 ignore next */
  throw new Error('unreachable: the last group is open');
}

/**
 * Days of conservación de derechos (art. 182 LSS 1973, art. 150 LSS 1997):
 * a quarter of the weeks expressed in days. The law sets a minimum of twelve
 * months; the IMSS counts it as 364 days, one or two less, and rounds a
 * fraction below .6 down and otherwise up (procedimiento 9220-003-330). The
 * minimum only binds below 208 weeks, so never with the 500 of a pension.
 */
export function conservationDays(weeks: number): number {
  const quarter = Rational.of(weeks * 7, LEY73.conservationFraction);
  const whole = Number(quarter.floor());
  const fraction = quarter.sub(R(whole));
  const days = fraction.gte(Rational.of(6, 10)) ? whole + 1 : whole;
  return Math.max(days, 364);
}

/** Modalidad 40 rate (percent of the registered salary) for a calendar year and band (LSS 1997 arts. 218, 168, 147, 25). */
export function modalidad40Rate(year: number, band: number): Rational {
  return [
    LEY97.retiroPercent,
    employerCvRate(year, band),
    LEY97.workerCvPercent,
    LEY97.ivEmployerPercent,
    LEY97.ivWorkerPercent,
    LEY97.pensionerCareEmployerPercent,
    LEY97.pensionerCareWorkerPercent,
  ].reduce((acc, p) => acc.add(R(p)), Rational.ZERO);
}

/**
 * Salary, limits and weeks of a Modalidad 40 period paid at the end of the
 * working life. Its weeks replace the ordinary ones of the same period: they
 * are never added on top, and cannot exceed the weeks left until retirement.
 */
function modalidad40Plan(
  ctx: Ley73Context,
  input: NonNullable<Ley73Input['modalidad40']>,
  m40Weeks: number,
  c: Collector,
): { salary: Rational; maximum: Rational; enrollment: Modalidad40Enrollment; weeksAtRetirement: number } {
  const N = NOTICES[ctx.locale];
  const field = 'ley73.modalidad40';
  const available = Number(Rational.of(52 * ctx.monthsToRetirement, 12).floor());
  if (m40Weeks > available) {
    throw new PensionInputError(`${field}.weeks`, `must be at most ${available}, the weeks between the estimate date and retirement`);
  }
  const enrollment = oneOf(
    input.enrollment,
    ['new', 'before-2026-10-22'] as const,
    `${field}.enrollment`,
    formatISODate(ctx.asOf) >= LEY97.modalidad40NewRuleFrom ? 'new' : 'before-2026-10-22',
  );
  const isNew = enrollment === 'new';
  const last = parseAmount(input.lastDailySalary, `${field}.lastDailySalary`, Rational.ZERO).round(2);
  if (isNew && last.isZero()) {
    throw new PensionInputError(`${field}.lastDailySalary`, 'is required for enrollments since 2026-10-22: it limits the salary');
  }
  const general = ctx.uma.mul(R(LEY97.sbcCapTimes)).round(2);
  const newRule = last.add(ctx.uma).round(2);
  const maximum = Rational.max(isNew ? Rational.min(newRule, general) : general, ctx.minimumWage);
  const minimum = isNew ? Rational.max(Rational.min(last, maximum), ctx.minimumWage) : ctx.minimumWage;

  let salary = parsePositive(input.dailySalary, `${field}.dailySalary`).round(2);
  if (salary.gt(maximum)) {
    const code = isNew && newRule.lt(general) ? 'm40-salary-over-new-limit' : 'm40-salary-capped';
    c.notify(code, 'warning', N[code]({ asked: formatPesos(salary), cap: formatPesos(maximum), last: formatPesos(last), value: formatPesos(ctx.uma) }));
    salary = maximum;
  } else if (salary.lt(minimum)) {
    c.notify('m40-salary-raised', 'warning', N['m40-salary-raised']({ asked: formatPesos(salary), minimum: formatPesos(minimum) }));
    salary = minimum;
  }
  c.notify(isNew ? 'm40-new' : 'm40-before', 'warning', N[isNew ? 'm40-new' : 'm40-before']({ cap: formatPesos(maximum), value: formatPesos(ctx.uma) }));

  const ordinaryYears = Rational.of(ctx.monthsToRetirement, 12).sub(Rational.of(m40Weeks, 52));
  const ordinary = Number(R(ctx.currentWeeks).add(ctx.weeksPerYear.mul(ordinaryYears)).floor());
  return { salary, maximum, enrollment, weeksAtRetirement: ordinary + m40Weeks };
}

/**
 * When the person reaches `years` against `until`. Only completed years and
 * months are known, so the birthday falls within the month (or the year,
 * without the months) that ends on `latest`.
 */
function reaches(ctx: Ley73Context, years: number, until: CivilDate): { status: 'yes' | 'maybe' | 'no'; earliest: string; latest: string } {
  const { years: y, months } = ctx.currentAge;
  const latest = addMonthsClamped(ctx.asOf, 12 * (years - y) - (months ?? 0));
  const earliest = addDays(addMonthsClamped(latest, months === null ? -12 : -1), 1);
  const end = toDayNumber(until);
  const status = toDayNumber(latest) <= end ? 'yes' : toDayNumber(earliest) <= end ? 'maybe' : 'no';
  return { status, earliest: formatISODate(earliest), latest: formatISODate(latest) };
}

/**
 * Conservación de derechos (LSS 1973 art. 182) and recognition of the earlier
 * weeks when contributions start again (art. 183). Never silent: without the
 * date of the baja, an estimate with no more contributions carries a warning.
 * Someone who turned 60 or 65 before the rights ended may have acquired the
 * pension even if it is claimed later: the notice says so, without deciding it.
 */
function checkConservation(
  ctx: Ley73Context,
  input: Ley73Input,
  m40: Ley73Result['modalidad40'],
  weeksAtRetirement: number,
  c: Collector,
): Ley73Result['conservation'] {
  const N = NOTICES[ctx.locale];
  const given = input.lastContributionDate !== undefined && input.lastContributionDate !== '';
  const stopped = ctx.weeksPerYear.isZero();
  const after = (a: CivilDate, b: CivilDate): boolean => toDayNumber(a) > toDayNumber(b);
  // First new contribution: today if the person keeps working (or already pays
  // Modalidad 40); otherwise the start of the Modalidad 40 period, if any.
  const newWeeks = weeksAtRetirement - ctx.currentWeeks;
  const contributing = !stopped && newWeeks > 0;
  let reentry: CivilDate | null = null;
  if (contributing || m40?.enrollment === 'before-2026-10-22') reentry = ctx.asOf;
  else if (m40) reentry = addDays(ctx.retirementDate, -7 * m40.weeks);

  if (!given) {
    if (contributing || m40?.enrollment === 'before-2026-10-22') return null;
    if (!stopped && ctx.currentWeeks < LEY73.minimumWeeks) return null;
    const days = conservationDays(ctx.currentWeeks);
    const until = addDays(ctx.asOf, days);
    const short = after(reentry ?? ctx.retirementDate, until) && reaches(ctx, LEY73.cesantiaAge, until).status === 'no';
    const code = !stopped ? 'conservation-no-weeks' : short ? 'conservation-short' : 'conservation-ask';
    c.notify(code, 'warning', N[code]({ until: formatISODate(until), days: int(days), weeks: int(ctx.currentWeeks) }));
    return null;
  }

  const baja = parseISODate(input.lastContributionDate ?? '');
  if (!baja) throw new PensionInputError('ley73.lastContributionDate', 'expected a valid date "YYYY-MM-DD"');
  if (after(baja, ctx.asOf)) throw new PensionInputError('ley73.lastContributionDate', 'must not be after the estimate date');
  const days = conservationDays(ctx.currentWeeks);
  const until = addDays(baja, days);
  const untilISO = formatISODate(until);
  const result = (coversRetirement: boolean): Ley73Result['conservation'] => ({
    lastContributionDate: formatISODate(baja),
    keptUntil: untilISO,
    days,
    coversRetirement,
  });

  /** Warns when 60 or 65 was, or may have been, reached before the rights ended. */
  const agesWithin = (): boolean => {
    if (ctx.currentWeeks < LEY73.minimumWeeks) return false;
    const [at60, at65] = [reaches(ctx, LEY73.cesantiaAge, until), reaches(ctx, LEY73.vejezAge, until)];
    if (at60.status === 'no') return false;
    const code = at60.status === 'yes' ? 'conservation-age-reached' : 'conservation-age-unclear';
    c.notify(
      code,
      'warning',
      N[code]({ until: untilISO, days: int(days), from: at60.earliest, d60: at60.latest, d65: at65.status === 'yes' ? at65.latest : '' }),
    );
    return true;
  };

  if (!reentry) {
    const covers = !after(ctx.retirementDate, until);
    if (!covers && agesWithin()) return result(false);
    const code = covers ? 'conservation-ok' : 'conservation-lost';
    c.notify(code, covers ? 'info' : 'warning', N[code]({ until: untilISO, days: int(days), weeks: int(ctx.currentWeeks) }));
    return result(covers);
  }
  if (m40?.enrollment === 'new') {
    const deadline = addMonthsClamped(baja, 12 * LEY97.modalidad40ApplicationYears);
    if (after(reentry, deadline)) c.notify('m40-late', 'warning', N['m40-late']({ until: formatISODate(deadline) }));
  }
  // Art. 183: up to three years away, or with the rights still alive, every week
  // counts at once; up to six years, after 26 new weeks; beyond, after 52.
  const alive = !after(reentry, until);
  const over = (years: number): boolean => after(reentry, addMonthsClamped(baja, 12 * years));
  const required = alive || !over(3) ? 0 : over(6) ? 52 : 26;
  const ok = newWeeks >= required;
  const code = ok ? 'conservation-reentry-ok' : 'conservation-reentry-short';
  c.notify(code, ok ? 'info' : 'warning', N[code]({ until: untilISO, required, weeks: int(ctx.currentWeeks), newWeeks: int(newWeeks) }));
  if (!ok) agesWithin();
  return result(ok);
}

/** Not a public option: only used to report the amount under the other order (see `limit-after-age`). */
type InternalOptions = Ley73Options & { readonly limitAfterAge?: boolean };

/**
 * Ley 73 estimate plus the amounts under the other readings of the points
 * still under debate that change it: the cap (10 or 25 times), the six-month
 * rule of art. 171, the unit of the art. 167 group and of the cap, the 11%
 * over the minimum and the order of the art. 169 limit.
 */
export function computeLey73(ctx: Ley73Context, input: Ley73Input, options: Ley73Options = {}): Ley73Result {
  const main = estimateLey73(ctx, input, options);
  if (!main.monthlyPension) return main;
  const N = NOTICES[ctx.locale];
  const mine = moneyToRational(main.monthlyPension);
  const capTimes = options.capTimes ?? 10;
  const ageRounding = options.ageRounding ?? 'completed-years';
  const read = (o: Pick<Ley73Alternative, 'capTimes' | 'ageRounding'>): Ley73Alternative | null => {
    const other = estimateLey73(ctx, input, { ...options, ...o }).monthlyPension;
    if (!other || other.centavos === main.monthlyPension?.centavos) return null;
    return { ...o, monthlyPension: other, difference: money(moneyToRational(other).sub(mine)) };
  };
  const otherCap = capTimes === 10 ? 25 : 10;
  const otherAge = ageRounding === 'completed-years' ? 'six-month-rule' : 'completed-years';
  const cap = read({ capTimes: otherCap, ageRounding });
  const age = read({ capTimes, ageRounding: otherAge });
  const both = cap && age ? read({ capTimes: otherCap, ageRounding: otherAge }) : null;
  const pick = (x: Ley73Alternative, first: boolean): { a: string; b: string } => {
    const [m, o] = [formatPesos(mine), x.monthlyPension.formatted];
    return first ? { a: m, b: o } : { a: o, b: m };
  };

  // The rest of the points, one at a time.
  const otherReadings: Ley73Reading[] = [];
  const amountOf = (o: InternalOptions): Rational => {
    const other = estimateLey73(ctx, input, { ...options, ...o }).monthlyPension;
    /* c8 ignore next */
    return other ? moneyToRational(other) : mine;
  };
  const report = (code: Ley73ReadingCode, value: Rational): void => {
    if (value.eq(mine) || otherReadings.some((o) => moneyToRational(o.monthlyPension).eq(value))) return;
    otherReadings.push({ code, monthlyPension: money(value), difference: money(value.sub(mine)) });
  };
  const uma = amountOf({ unit: 'uma', groupUnit: 'uma' });
  const split = amountOf({ unit: 'uma', groupUnit: 'minimum-wage' });
  const wages = amountOf({ unit: 'minimum-wage', groupUnit: 'minimum-wage' });
  report('unit-uma', uma);
  report('group-minimum-wage', split);
  report('unit-minimum-wage', wages);
  const unitMatters = otherReadings.length > 0;
  const eleven = options.elevenPercentOnMinimum ?? true;
  report(eleven ? 'minimum-without-11' : 'minimum-with-11', amountOf({ elevenPercentOnMinimum: !eleven }));
  const limitAfter = amountOf({ limitAfterAge: true });
  report('limit-after-age', limitAfter);

  const notices = [...main.notices];
  if (!limitAfter.eq(mine)) {
    notices.unshift({ code: 'reading-limit', level: 'warning', message: N['reading-limit']({ a: formatPesos(mine), b: formatPesos(limitAfter) }) });
  }
  if (cap) notices.unshift({ code: 'reading-cap', level: 'warning', message: N['reading-cap'](pick(cap, capTimes === 10)) });
  if (age) notices.unshift({ code: 'reading-age', level: 'warning', message: N['reading-age'](pick(age, ageRounding === 'completed-years')) });
  if (unitMatters) {
    const c = wages.eq(split) ? '' : formatPesos(wages);
    notices.unshift({ code: 'reading-unit', level: 'warning', message: N['reading-unit']({ a: formatPesos(uma), b: formatPesos(split), c }) });
  }
  return { ...main, notices, otherReadings, alternatives: [cap, age, both].filter((x): x is Ley73Alternative => x !== null) };
}

function estimateLey73(ctx: Ley73Context, input: Ley73Input, options: InternalOptions): Ley73Result {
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
  const amount = (li: LineItem): Rational => moneyToRational(li.amount);

  // ---------------------------------------------------------------- options
  const unit = oneOf(options.unit, ['uma', 'minimum-wage'] as const, 'options.ley73.unit', 'uma');
  const groupUnit = oneOf(options.groupUnit, ['uma', 'minimum-wage'] as const, 'options.ley73.groupUnit', unit);
  const capTimes = oneOf(options.capTimes, [10, 25] as const, 'options.ley73.capTimes', 10);
  const ageRounding = oneOf(
    options.ageRounding,
    ['completed-years', 'six-month-rule'] as const,
    'options.ley73.ageRounding',
    'completed-years',
  );
  const elevenOnMinimum = options.elevenPercentOnMinimum ?? true;

  const valueOf = (u: typeof unit): Rational => (u === 'uma' ? ctx.uma : ctx.minimumWage);
  const wordOf = (u: typeof unit): string => (u === 'uma' ? 'UMA' : W.minimumWage);

  // ---------------------------------------------------------------- salary and weeks
  const average250 = parsePositive(input.averageDailySalary, 'ley73.averageDailySalary').round(2);
  const registrable = ctx.uma.mul(R(LEY97.sbcCapTimes)).round(2);
  const lastSalary = parseAmount(input.modalidad40?.lastDailySalary, 'ley73.modalidad40.lastDailySalary', Rational.ZERO).round(2);
  for (const asked of [average250, lastSalary]) {
    if (asked.gt(registrable)) {
      c.notify('salary-over-25', 'warning', N['salary-over-25']({ asked: formatPesos(asked), cap: formatPesos(registrable) }));
    }
  }
  let average = average250;
  let weeks = ctx.weeksAtRetirement;
  let m40: Ley73Result['modalidad40'] = null;
  if (input.modalidad40) {
    const m40Weeks = Number(parseAmount(input.modalidad40.weeks, 'ley73.modalidad40.weeks', Rational.ZERO).floor());
    if (m40Weeks > 0) {
      const plan = modalidad40Plan(ctx, input.modalidad40, m40Weeks, c);
      const inAverage = Math.min(m40Weeks, LEY73.averageWeeks);
      average = plan.salary
        .mul(R(inAverage))
        .add(average250.mul(R(LEY73.averageWeeks - inAverage)))
        .div(R(LEY73.averageWeeks))
        .round(2);
      weeks = plan.weeksAtRetirement;
      const rate = modalidad40Rate(ctx.asOf.year, bandOf(plan.salary, ctx.minimumWage, ctx.uma));
      m40 = {
        weeks: m40Weeks,
        dailySalary: money(plan.salary),
        maximum: money(plan.maximum),
        enrollment: plan.enrollment,
        monthlyCost: money(monthlyOf(plan.salary).mul(rate).div(HUNDRED)),
        ratePercent: rate.toFixed(3),
      };
      c.notify(
        'm40-average',
        'info',
        N['m40-average']({
          weeks: int(m40Weeks),
          inAverage: int(inAverage),
          salary: formatPesos(plan.salary),
          before: formatPesos(average250),
          average: formatPesos(average),
        }),
      );
      c.notify('m40-requirements', 'info', N['m40-requirements']({ rate: rate.toFixed(3), year: ctx.asOf.year }));
    } else if (!lastSalary.isZero() || !parseAmount(input.modalidad40.dailySalary, 'ley73.modalidad40.dailySalary', Rational.ZERO).isZero() || input.modalidad40.enrollment === 'before-2026-10-22') {
      c.notify('m40-ignored', 'warning', N['m40-ignored']({}));
    }
  }

  // ---------------------------------------------------------------- age and requirements
  const age = ctx.retirementAge.years;
  const ageForTable = ageRounding === 'six-month-rule' && ctx.retirementAge.months >= 6 ? age + 1 : age;
  const weeksOk = weeks >= LEY73.minimumWeeks;
  const ageOk = age >= LEY73.cesantiaAge;
  const kind = !weeksOk || !ageOk ? null : age >= LEY73.vejezAge ? 'vejez' : 'cesantia';
  const requirements = {
    ageRequired: LEY73.cesantiaAge,
    ageAtRetirement: age,
    weeksRequired: LEY73.minimumWeeks,
    weeksAtRetirement: weeks,
    met: kind !== null,
  };

  // ---------------------------------------------------------------- cap and group
  const cap = valueOf(unit).mul(R(capTimes)).round(2);
  const capped = average.gt(cap);
  const base = capped ? cap : average;
  if (capped) {
    c.notify('cap-applied', 'warning', N['cap-applied']({ average: formatPesos(average), cap: formatPesos(cap), times: capTimes, unit: wordOf(unit) }));
  }
  const times = base.div(valueOf(groupUnit));
  const groupInfo = article167Group(times);
  const group = ARTICLE_167_TABLE[groupInfo.index] ?? ARTICLE_167_TABLE[0];
  /* c8 ignore next */
  if (!group) throw new Error('unreachable: empty art. 167 table');
  const basicRate = R(group.basicPercent).div(HUNDRED);
  const incRate = R(group.incrementPercent).div(HUNDRED);
  const incYears = incrementYears(weeks);
  // Each criterion says what it is about: the SCJN ruled on the cap, not on the group.
  const cited = [...CRITERIA.capCited, ...(unit === 'uma' ? [CRITERIA.capUmaCited] : [])].map((x) => `${W.capCriterion}: ${x} (${W.citedIn})`);
  const criteria = [
    ...(capTimes === 25 ? [`${W.capCriterion}: ${CRITERIA.capImss}`] : [...(unit === 'uma' ? [`${W.capCriterion}: ${CRITERIA.capRead}`] : []), ...cited]),
    ...(groupUnit === 'uma' ? [W.groupUmaCriterion] : []),
  ];
  const unitCode = unit === 'minimum-wage' && groupUnit === unit ? 'unit-minimum-wage' : groupUnit === 'uma' ? 'unit-uma' : 'unit-group-minimum-wage';
  c.notify(unitCode, 'info', N[unitCode]({}));
  if (capTimes === 25) c.notify('cap-25', 'warning', N['cap-25']({}));

  const salaryInfo: Ley73Result['salary'] = {
    average: money(average),
    cap: money(cap),
    base: money(base),
    times: times.toFixed(4),
    unit,
    groupUnit,
    group: { from: groupInfo.from, upTo: group.upTo, basicPercent: group.basicPercent, incrementPercent: group.incrementPercent },
  };

  if (!weeksOk) c.notify('weeks-short', 'warning', N['weeks-short']({ weeks: int(weeks), required: LEY73.minimumWeeks }));
  if (!ageOk) c.notify('age-short', 'warning', N['age-short']({ age, required: LEY73.cesantiaAge }));

  // ---------------------------------------------------------------- conservation of rights
  const conservation = checkConservation(ctx, input, m40, weeks, c);

  const unmet = (): Ley73Result => {
    c.notify('ley73-not-entitled', 'warning', N['ley73-not-entitled']({}));
    return {
      regime: 'ley73',
      kind: null,
      requirements,
      monthlyPension: null,
      items,
      notices: c.notices,
      salary: salaryInfo,
      increments: num(incYears),
      ageForTable,
      percentOfVejez: 0,
      conservation,
      modalidad40: m40,
      alternatives: [],
      otherReadings: [],
    };
  };
  if (kind === null) return unmet();

  // ---------------------------------------------------------------- cuantía básica and increments
  const baseStr = formatPesos(base);
  const basic = add({
    id: 'basic',
    label: L['basic'],
    kind: 'add',
    value: monthlyOf(base).mul(basicRate),
    formula: `${baseStr} × 365 × ${pct(group.basicPercent)} ÷ 12 (${times.toFixed(4)} ${wordOf(groupUnit)}: ${W.group} ${group.upTo === null ? `${groupInfo.from} ${W.andAbove}` : `${groupInfo.from} ${W.to} ${group.upTo}`})`,
    legalBasis: [BASIS.avg, BASIS.cap],
    criteria,
  });
  const excess = Math.max(0, weeks - LEY73.minimumWeeks);
  const increments = add({
    id: 'increments',
    label: L['increments'],
    kind: 'add',
    value: monthlyOf(base).mul(incRate).mul(incYears),
    formula: `(${int(weeks)} - 500) = ${int(excess)} ${W.weeks} = ${Math.floor(excess / 52)} × 52 + ${excess % 52} → ${num(incYears)}; ${baseStr} × 365 × ${num(incYears)} × ${pct(group.incrementPercent)} ÷ 12`,
    legalBasis: [BASIS.avg],
  });
  const pension = amount(basic).add(amount(increments));
  const pensionStr = formatPesos(pension);
  add({
    id: 'pension-base',
    label: L['pension-base'],
    kind: 'subtotal',
    value: pension,
    formula: `${formatPesos(amount(basic))} + ${formatPesos(amount(increments))}`,
    legalBasis: [BASIS.avg],
  });

  // ---------------------------------------------------------------- asignaciones familiares and ayuda asistencial
  const family = input.family ?? {};
  const spouse = family.spouse === true;
  const children = parseInteger(family.children, 'ley73.family.children', 0, 20, 0);
  const parentsIn = parseInteger(family.dependentParents, 'ley73.family.dependentParents', 0, 2, 0);
  const parents = spouse || children > 0 ? 0 : parentsIn;
  if (parentsIn > 0 && parents === 0) c.notify('parents-excluded', 'info', N['parents-excluded']({}));
  const familyItems: LineItem[] = [];
  const pctOf = (p: number, count = 1): Rational => R(p).mul(R(count)).div(HUNDRED).mul(pension);
  if (spouse) {
    familyItems.push(
      add({ id: 'spouse', label: L['spouse'], kind: 'add', value: pctOf(LEY73.spousePercent), formula: `15% × ${pensionStr}`, legalBasis: [BASIS.spouse] }),
    );
  }
  if (children > 0) {
    familyItems.push(
      add({
        id: 'children',
        label: L['children'],
        kind: 'add',
        value: pctOf(LEY73.childPercent, children),
        formula: `10% × ${children} × ${pensionStr}`,
        legalBasis: [BASIS.children],
      }),
    );
    c.notify('children-age', 'info', N['children-age']({}));
  }
  if (parents > 0) {
    familyItems.push(
      add({
        id: 'parents',
        label: L['parents'],
        kind: 'add',
        value: pctOf(LEY73.parentPercent, parents),
        formula: `10% × ${parents} × ${pensionStr}`,
        legalBasis: [BASIS.parents],
      }),
    );
  }
  const alone = !spouse && children === 0 && parents === 0;
  if (alone || parents === 1) {
    const p = alone ? LEY73.aloneAssistancePercent : LEY73.singleParentAssistancePercent;
    familyItems.push(
      add({
        id: 'assistance',
        label: L['assistance'],
        kind: 'add',
        value: pctOf(p),
        formula: `${p}% × ${pensionStr}`,
        legalBasis: [alone ? BASIS.alone : BASIS.singleParent],
      }),
    );
  }
  const care = parseAmount(input.careAssistancePercent, 'ley73.careAssistancePercent', Rational.ZERO);
  if (care.gt(R(LEY73.careAssistanceMaxPercent))) {
    throw new PensionInputError('ley73.careAssistancePercent', 'must be at most 20');
  }
  if (!care.isZero()) {
    if (alone || parents === 1) {
      c.notify('care-not-cumulative', 'warning', N['care-not-cumulative']({}));
    } else {
      familyItems.push(
        add({
          id: 'care-assistance',
          label: L['care-assistance'],
          kind: 'add',
          value: care.div(HUNDRED).mul(pension),
          formula: `${num(care)}% × ${pensionStr}`,
          legalBasis: [BASIS.care],
        }),
      );
      c.notify('care-dictamen', 'info', N['care-dictamen']({}));
    }
  }
  const withFamily = pension.add(Rational.sum(familyItems.map(amount)));

  // ---------------------------------------------------------------- art. 169 limit
  const salaryMonthly = monthlyOf(base).round(2);
  const limit = Rational.max(salaryMonthly, pension);
  let vejez = withFamily;
  if (withFamily.gt(limit)) {
    const adj = add({
      id: 'limit-169',
      label: L['limit-169'],
      kind: 'subtract',
      value: limit.sub(withFamily),
      formula: `${W.max}(${formatPesos(salaryMonthly)} = 100% ${W.ofAverage}, ${pensionStr}) - ${formatPesos(withFamily)}`,
      legalBasis: [BASIS.limit],
    });
    vejez = withFamily.add(amount(adj));
    c.notify('limit-169', 'info', N['limit-169']({ limit: formatPesos(limit) }));
  }
  add({
    id: 'vejez',
    label: L['vejez'],
    kind: 'subtotal',
    value: vejez,
    formula: familyItems.length > 0 || vejez.lt(withFamily) ? `${pensionStr} + ${W.familyAndLimit}` : pensionStr,
    legalBasis: [BASIS.avg, 'LSS 1973 art. 164', BASIS.limit],
  });

  // ---------------------------------------------------------------- cesantía
  let percentOfVejez = 100;
  let beforeMinimum = vejez;
  if (kind === 'cesantia') {
    c.notify('cesantia-unemployed', 'info', N['cesantia-unemployed']({ basis: W.unemployed73 }));
    if (ageForTable !== age) c.notify('six-month-rule', 'info', N['six-month-rule']({ age, used: ageForTable }));
    if (ageForTable < LEY73.vejezAge) {
      percentOfVejez = CESANTIA_PERCENT[ageForTable as 60 | 61 | 62 | 63 | 64];
      const cut = add({
        id: 'cesantia',
        label: L['cesantia'],
        kind: 'subtract',
        value: vejez.mul(R(percentOfVejez - 100)).div(HUNDRED),
        formula: `-${100 - percentOfVejez}% × ${formatPesos(vejez)} (${ageForTable} ${W.years} = ${percentOfVejez}%)`,
        legalBasis: [BASIS.cesantia],
      });
      beforeMinimum = vejez.add(amount(cut));
      if (options.limitAfterAge) {
        const share = R(percentOfVejez).div(HUNDRED);
        beforeMinimum = Rational.min(withFamily.mul(share), Rational.max(salaryMonthly, pension.mul(share))).round(2);
      }
    }
  }

  // ---------------------------------------------------------------- minimum pension
  const minimumMonthly = monthlyOf(ctx.minimumWage).round(2);
  let floored = beforeMinimum;
  let floorApplied = false;
  if (beforeMinimum.lt(minimumMonthly)) {
    floorApplied = true;
    const up = add({
      id: 'minimum',
      label: L['minimum'],
      kind: 'add',
      value: minimumMonthly.sub(beforeMinimum),
      formula: `${formatPesos(minimumMonthly)} (${formatPesos(ctx.minimumWage)} × 365 ÷ 12) - ${formatPesos(beforeMinimum)}`,
      legalBasis: [BASIS.minimum, BASIS.transitory2001a],
    });
    floored = beforeMinimum.add(amount(up));
    c.notify('minimum-applied', 'info', N['minimum-applied']({ minimum: formatPesos(minimumMonthly) }));
  }

  // ---------------------------------------------------------------- 11% increase (decree of 2001, reformed 2004)
  let total = floored;
  const eleven = floored.mul(R(LEY73.increaseFactor).sub(Rational.ONE)).round(2);
  const both = { a: formatPesos(floored.add(eleven)), b: formatPesos(floored) };
  if (!floorApplied || elevenOnMinimum) {
    const inc = add({
      id: 'increase-11',
      label: L['increase-11'],
      kind: 'add',
      value: eleven,
      formula: `11% × ${formatPesos(floored)}`,
      legalBasis: [BASIS.transitory2001b],
      criteria: [...CRITERIA.factor],
    });
    total = floored.add(amount(inc));
    if (floorApplied) c.notify('eleven-on-minimum', 'warning', N['eleven-on-minimum'](both));
  } else {
    c.notify('eleven-not-on-minimum', 'warning', N['eleven-not-on-minimum'](both));
  }

  if (ctx.publishedMinimumWage) {
    const next = monthlyOf(ctx.publishedMinimumWage.value).round(2);
    const factor = elevenOnMinimum ? R(LEY73.increaseFactor) : Rational.ONE;
    const nextTotal = next.mul(factor).round(2);
    if (nextTotal.gt(total)) {
      c.notify(
        'minimum-published',
        'warning',
        N['minimum-published']({
          date: ctx.publishedMinimumWage.from,
          value: formatPesos(ctx.publishedMinimumWage.value),
          minimum: formatPesos(nextTotal),
        }),
      );
    }
  }

  const totalItem = add({
    id: 'total',
    label: L[kind === 'vejez' ? 'total-vejez' : 'total-cesantia'],
    kind: 'total',
    value: total,
    formula: W.sumAbove,
    legalBasis: kind === 'vejez' ? ['LSS 1973 art. 138', BASIS.avg] : ['LSS 1973 art. 145', BASIS.cesantia],
  });
  add({
    id: 'aguinaldo',
    label: L['aguinaldo'],
    kind: 'info',
    section: 'reference',
    value: total,
    formula: W.oneMonthly,
    legalBasis: [BASIS.aguinaldo],
  });
  if (m40) {
    add({
      id: 'm40-cost',
      label: L['m40-cost'],
      kind: 'info',
      section: 'reference',
      value: moneyToRational(m40.monthlyCost),
      formula: `${formatPesos(moneyToRational(m40.dailySalary))} × 365 ÷ 12 × ${m40.ratePercent}% (${ctx.asOf.year})`,
      legalBasis: [BASIS.m40, ...(m40.enrollment === 'new' ? [BASIS.m40Agreement] : []), 'LSS 1997 art. 168', 'LSS 1997 art. 147', 'LSS 1997 art. 25'],
      estimate: true,
    });
  }

  c.notify('ley73-annual-update', 'info', N['ley73-annual-update']({}));
  c.notify('ley73-afore', 'info', N['ley73-afore']({}));

  return {
    regime: 'ley73',
    kind,
    requirements,
    monthlyPension: totalItem.amount,
    items,
    notices: c.notices,
    salary: salaryInfo,
    increments: num(incYears),
    ageForTable,
    percentOfVejez,
    conservation,
    modalidad40: m40,
    alternatives: [],
    otherReadings: [],
  };
}
