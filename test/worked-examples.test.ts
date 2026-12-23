/**
 * Hand-checked worked examples. Each computation is written out in the
 * comments so a reviewer can redo it with a pencil (or a spreadsheet).
 *
 * Conventions (see README, "Rounding"):
 *   - Salaries rounded to centavos; each line item rounded once, half away from zero.
 *   - Percentages apply to the rounded subtotal shown above them.
 *   - Estimate date 2026-11-17: UMA 117.31, general minimum wage 315.04,
 *     pensión garantizada factor 143.042 / 105.934 = 1.350294...
 */
import { describe, expect, it } from 'vitest';
import { calculatePension, type Ley73Result, type Ley97Result, type PensionInput } from '../src/index.ts';

function amounts(r: Ley73Result | Ley97Result | null): Record<string, string> {
  return Object.fromEntries((r?.items ?? []).map((i) => [i.id, i.amount.amount]));
}

const AS_OF = '2026-11-17';

describe('Example A: Ley 73 cesantía at 60 compared with Ley 97 (README example)', () => {
  // Age 58 today, retires at 60 (2028-11-17). 1,350 weeks + 52 x 2 = 1,454 weeks.
  // Ley 73, average of the last 250 weeks $850.00, spouse. Default options:
  // unit UMA, cap 10 x 117.31 = 1,173.10 (not reached).
  //   times = 850 / 117.31 = 7.2458 -> group "6.01 en adelante": 13.00% and 2.450%     (art. 167)
  //   increments: 1,454 - 500 = 954 = 18 x 52 + 18; 18 is in 13..26 -> 18.5          (art. 167 a)
  //   cuantía básica = 850 x 365 x 13% / 12 = 40,332.50 / 12 = 3,361.0417 -> 3,361.04
  //   incrementos    = 850 x 365 x 18.5 x 2.45% / 12 = 140,620.8125 / 12 -> 11,718.40
  //   pensión        = 3,361.04 + 11,718.40 = 15,079.44
  //   cónyuge 15%    = 2,261.916 -> 2,261.92                                         (art. 164 fr. I)
  //   límite 100% del salario: 850 x 365 / 12 = 25,854.17 > 17,341.36, no cut         (art. 169)
  //   cesantía at 60 = 75%: -25% x 17,341.36 = -4,335.34 -> 13,006.02                 (art. 171)
  //   mínima 315.04 x 365 / 12 = 9,582.47 < 13,006.02, no top-up                       (art. 168)
  //   11% x 13,006.02 = 1,430.6622 -> 1,430.66                                         (decreto 2001/2004)
  //   TOTAL = 14,436.68
  //
  // Ley 97: lifetime average $700 (5.967 UMA -> row "5.0 UMA en adelante"), SBC $900
  // (7.67 UMA -> band "4.01 UMA en adelante"), RCV balance $650,000.
  // The employer rate follows the calendar year (transitorio Segundo of 2020), so each
  // 12-month period from November 17 is split at January 1 by days:
  //   2026-11-17 to 2027-11-17: (45 x 7.513% + 320 x 8.603%) / 365 = 8.4686%
  //   2027-11-17 to 2028-11-17: (45 x 8.603% + 321 x 9.694%) / 366 = 9.5599%
  //   900 x 365 = 328,500; x (2% + 8.4686% + 1.125%) = 38,085.03; x (2% + 9.5599% + 1.125%) = 41,669.77
  //   balance = (650,000 x 1.03 + 38,085.03) x 1.03 + 41,669.77 = 770,482.35
  //   retiro programado, 25 years at 3%: factor 0.03 x 1.03^25 / (1.03^25 - 1) = 0.057428
  //     770,482.35 x 0.057428... / 12 = 3,687.26
  //   pensión garantizada 2028 requires 925 weeks; 1,454 -> column 11 (1,175 o más)
  //     row 5.0+ UMA, age 60: 7,829 x 1.350294 = 10,571.45 > 3,687.26 -> complement 6,884.19
  //   TOTAL = 10,571.45; Ley 73 pays 3,865.23 more.
  const input: PensionInput = {
    asOf: AS_OF,
    currentAge: { years: 58 },
    retirementAge: { years: 60 },
    weeks: { current: 1350 },
    registeredBefore1997: true,
    ley73: { averageDailySalary: '850', family: { spouse: true } },
    ley97: { lifetimeAverageDailySalary: '700', currentDailySalary: '900', balance: { rcv: '650000' } },
  };
  const r = calculatePension(input);

  it('derives dates, weeks and indicators', () => {
    expect(r.retirementDate).toBe('2028-11-17');
    expect(r.weeksAtRetirement).toBe(1454);
    expect(r.indicators.uma.daily.amount).toBe('117.31');
    expect(r.indicators.minimumWage.daily.amount).toBe('315.04');
    expect(r.indicators.guaranteedPensionFactor?.value).toBe('1.350294');
  });

  it('computes every Ley 73 line', () => {
    expect(r.ley73?.kind).toBe('cesantia');
    expect(r.ley73?.salary.times).toBe('7.2458');
    expect(r.ley73?.salary.group).toMatchObject({ basicPercent: '13.00', incrementPercent: '2.450', upTo: null });
    expect(r.ley73?.increments).toBe('18.5');
    expect(amounts(r.ley73)).toEqual({
      basic: '3361.04',
      increments: '11718.40',
      'pension-base': '15079.44',
      spouse: '2261.92',
      vejez: '17341.36',
      cesantia: '-4335.34',
      'increase-11': '1430.66',
      total: '14436.68',
      aguinaldo: '14436.68',
    });
  });

  it('computes the Ley 97 projection and the guaranteed pension', () => {
    expect(r.ley97?.kind).toBe('cesantia');
    expect(r.ley97?.requirements).toMatchObject({ weeksRequired: 925, weeksAtRetirement: 1454, met: true });
    expect(r.ley97?.projection.map((p) => [p.year, p.employerCvPercent, p.contributions.amount])).toEqual([
      [2026, '8.469', '38085.03'],
      [2027, '9.560', '41669.77'],
    ]);
    expect(amounts(r.ley97)).toEqual({
      'balance-current': '650000.00',
      contributions: '79754.80',
      returns: '40727.55',
      'balance-projected': '770482.35',
      'programmed-withdrawal': '3687.26',
      'guaranteed-complement': '6884.19',
      total: '10571.45',
      'guaranteed-pension': '10571.45',
    });
    expect(r.ley97?.guaranteedPension).toMatchObject({ base: 7829, row: 4, column: 10, age: 60 });
  });

  it('compares both regimes', () => {
    expect(r.comparison).toEqual({ higher: 'ley73', difference: expect.objectContaining({ amount: '3865.23' }) as unknown });
  });
});

describe('Example B: Ley 73 vejez, single, raised to the minimum pension', () => {
  // Age 65, 600 weeks, average $300 (2.5574 UMA -> 2.56 -> group 2.51-2.75: 30.48%, 1.958%).
  //   increments: 100 = 1 x 52 + 48; 48 > 26 -> 2
  //   cuantía básica = 300 x 365 x 30.48% / 12 = 33,375.60 / 12 = 2,781.30
  //   incrementos    = 300 x 365 x 2 x 1.958% / 12 = 4,288.02 / 12 = 357.335 -> 357.34 (half away from zero)
  //   pensión        = 3,138.64
  //   ayuda asistencial 15% (no spouse, children or parents) = 470.796 -> 470.80   (art. 164 fr. IV)
  //   vejez          = 3,609.44 (limit 9,125.00 not reached)
  //   mínima         = 315.04 x 365 / 12 = 9,582.4667 -> 9,582.47; top-up 5,973.03 (art. 168)
  //   11% x 9,582.47 = 1,054.0717 -> 1,054.07
  //   TOTAL = 10,636.54 (1 minimum wage x 365 / 12 x 1.11, the IMSS minimum for 2026)
  const r = calculatePension({
    asOf: AS_OF,
    currentAge: { years: 65 },
    retirementAge: { years: 65 },
    weeks: { current: 600 },
    registeredBefore1997: true,
    ley73: { averageDailySalary: 300 },
  });

  it('applies the minimum and then the 11%', () => {
    expect(r.ley73?.kind).toBe('vejez');
    expect(amounts(r.ley73)).toEqual({
      basic: '2781.30',
      increments: '357.34',
      'pension-base': '3138.64',
      assistance: '470.80',
      vejez: '3609.44',
      minimum: '5973.03',
      'increase-11': '1054.07',
      total: '10636.54',
      aguinaldo: '10636.54',
    });
    expect(r.ley73?.notices.map((n) => n.code)).toContain('eleven-on-minimum');
  });

  it('without the 11% on the minimum (literal reading) pays one minimum wage', () => {
    const lit = calculatePension({
      asOf: AS_OF,
      currentAge: { years: 65 },
      retirementAge: { years: 65 },
      weeks: { current: 600 },
      registeredBefore1997: true,
      ley73: { averageDailySalary: 300 },
      options: { ley73: { elevenPercentOnMinimum: false } },
    });
    expect(lit.ley73?.monthlyPension?.amount).toBe('9582.47');
    expect(lit.ley73?.items.some((i) => i.id === 'increase-11')).toBe(false);
  });
});

describe('Example C: the debatable cap (10 x UMA, 25 x UMA, 10 x minimum wage)', () => {
  // Age 65, 2,000 weeks, average $2,500, spouse.
  //   increments: 1,500 = 28 x 52 + 44 -> 29 (44 > 26)
  // Default (10 UMA): cap 1,173.10 -> base 1,173.10, 10.0000 UMA, group 6.01+ (13%, 2.45%)
  //   básica  = 1,173.10 x 365 x 13% / 12 = 55,663.595 / 12 = 4,638.6329 -> 4,638.63
  //   increm. = 1,173.10 x 365 x 29 x 2.45% / 12 = 304,222.95575 / 12 -> 25,351.91
  //   pensión 29,990.54; cónyuge 4,498.581 -> 4,498.58; vejez 34,489.12
  //   11% = 3,793.8032 -> 3,793.80; TOTAL 38,282.92
  // 25 UMA (IMSS criterion) or 10 minimum wages: cap 2,932.75 or 3,150.40 -> base 2,500
  //   básica  = 2,500 x 365 x 13% / 12 = 118,625 / 12 = 9,885.4167 -> 9,885.42
  //   increm. = 2,500 x 365 x 29 x 2.45% / 12 = 648,331.25 / 12 = 54,027.6042 -> 54,027.60
  //   pensión 63,913.02; cónyuge 9,586.953 -> 9,586.95; vejez 73,499.97
  //   11% = 8,084.9967 -> 8,085.00; TOTAL 81,584.97
  const base: PensionInput = {
    asOf: AS_OF,
    currentAge: { years: 65 },
    retirementAge: { years: 65 },
    weeks: { current: 2000 },
    registeredBefore1997: true,
    ley73: { averageDailySalary: '2500', family: { spouse: true } },
  };

  it('caps at 10 UMA by default and explains why', () => {
    const r = calculatePension(base);
    expect(r.ley73?.salary).toMatchObject({ cap: { amount: '1173.10' }, base: { amount: '1173.10' }, times: '10.0000', unit: 'uma' });
    expect(r.ley73?.monthlyPension?.amount).toBe('38282.92');
    const codes = r.ley73?.notices.map((n) => n.code);
    expect(codes).toContain('cap-applied');
    expect(codes).toContain('unit-uma');
    expect(r.ley73?.items.find((i) => i.id === 'basic')?.criteria).toContain(
      'Tope del art. 33: Amparo directo 1/2023, Segunda Sala, 19-04-2023 (precedente obligatorio)',
    );
  });

  it('25 UMA and 10 minimum wages give the uncapped pension', () => {
    const imss = calculatePension({ ...base, options: { ley73: { capTimes: 25 } } });
    expect(imss.ley73?.salary.cap.amount).toBe('2932.75');
    expect(imss.ley73?.monthlyPension?.amount).toBe('81584.97');
    expect(imss.ley73?.notices.map((n) => n.code)).toContain('cap-25');
    const mw = calculatePension({ ...base, options: { ley73: { unit: 'minimum-wage' } } });
    expect(mw.ley73?.salary.cap.amount).toBe('3150.40');
    expect(mw.ley73?.salary.times).toBe('7.9355');
    expect(mw.ley73?.monthlyPension?.amount).toBe('81584.97');
  });
});

describe('Example D: art. 169 limit, cesantía at 62 and the minimum pension', () => {
  // Unit minimum wage, average $315.04 (exactly 1 SM -> group "hasta 1": 80%, 0.563%),
  // 2,060 weeks (1,560 = 30 x 52 -> 30 increments), spouse and two children, age 62.
  //   salary a month = 315.04 x 365 / 12 = 9,582.4667
  //   básica  = 9,582.4667 x 80%            = 7,665.9733 -> 7,665.97
  //   increm. = 9,582.4667 x 30 x 0.563%    = 1,618.4786 -> 1,618.48
  //   pensión = 9,284.45; cónyuge 15% = 1,392.6675 -> 1,392.67; hijos 10% x 2 = 1,856.89
  //   with allowances 12,534.01 > limit max(9,582.47, 9,284.45) = 9,582.47 -> -2,951.54   (art. 169)
  //   vejez = 9,582.47; cesantía 62 = 85%: -15% x 9,582.47 = -1,437.3705 -> -1,437.37
  //   8,145.10 < minimum 9,582.47 -> top-up 1,437.37; 11% -> 1,054.07; TOTAL 10,636.54
  const r = calculatePension({
    asOf: AS_OF,
    currentAge: { years: 62 },
    retirementAge: { years: 62 },
    weeks: { current: 2060 },
    registeredBefore1997: true,
    ley73: { averageDailySalary: '315.04', family: { spouse: true, children: 2 } },
    options: { ley73: { unit: 'minimum-wage' } },
  });

  it('limits the pension with allowances to 100% of the salary', () => {
    expect(amounts(r.ley73)).toEqual({
      basic: '7665.97',
      increments: '1618.48',
      'pension-base': '9284.45',
      spouse: '1392.67',
      children: '1856.89',
      'limit-169': '-2951.54',
      vejez: '9582.47',
      cesantia: '-1437.37',
      minimum: '1437.37',
      'increase-11': '1054.07',
      total: '10636.54',
      aguinaldo: '10636.54',
    });
    expect(r.ley73?.percentOfVejez).toBe(85);
  });
});

describe('Example E: Ley 97 pension denied for lack of weeks', () => {
  // Age 60 in 2026 (875 weeks required), 800 weeks, balance $310,000 + housing $90,000.
  // No projection (retires today): lump sum = 400,000.00 (art. 154, third paragraph);
  // 800 >= 750 keeps medical care (art. 154, fourth paragraph).
  const r = calculatePension({
    asOf: AS_OF,
    currentAge: { years: 60 },
    retirementAge: { years: 60 },
    weeks: { current: 800 },
    ley97: { lifetimeAverageDailySalary: 400, balance: { rcv: 310000, housing: 90000 } },
  });

  it('returns the balance in one payment', () => {
    expect(r.ley97?.kind).toBeNull();
    expect(r.ley97?.monthlyPension).toBeNull();
    expect(r.ley97?.lumpSum?.amount).toBe('400000.00');
    const negativa = r.ley97?.notices.find((n) => n.code === 'negativa');
    expect(negativa?.message).toContain('750 semanas');
    expect(r.ley97?.notices.map((n) => n.code)).toContain('housing');
  });
});

describe('Example F: Ley 97 guaranteed pension in the transition', () => {
  // Age 65 in 2026: 875 weeks required; 900 weeks -> column (900 - 875) / 25 = 1 ("1,025").
  // Lifetime average $200 = 1.70 UMA -> row "1 SM a 1.99 UMA"; age 65+ -> 2,903.
  //   PG = 2,903 x 143.042 / 105.934 = 415,250.926 / 105.934 = 3,919.8985 -> 3,919.90
  // Fondo de Pensiones para el Bienestar, apart: the SBC is at least the minimum wage,
  //   min(315.04 x 30.4, 17,885.85) = 9,577.22 - 3,919.90 = 5,657.32
  // Balance $200,000, payout 85 - 65 = 20 years at 3%: factor 0.067216
  //   200,000 x 0.0672157... / 12 = 1,120.26 -> complement 2,799.64
  const r = calculatePension({
    asOf: AS_OF,
    currentAge: { years: 65 },
    retirementAge: { years: 65 },
    weeks: { current: 900 },
    ley97: { lifetimeAverageDailySalary: 200, balance: { rcv: 200000 } },
  });

  it('pays the guaranteed pension of the transitional column', () => {
    expect(r.ley97?.kind).toBe('vejez');
    expect(r.ley97?.guaranteedPension).toMatchObject({ base: 2903, row: 0, column: 1, age: 65 });
    expect(amounts(r.ley97)).toEqual({
      'balance-current': '200000.00',
      contributions: '0.00',
      returns: '0.00',
      'balance-projected': '200000.00',
      'programmed-withdrawal': '1120.26',
      'guaranteed-complement': '2799.64',
      total: '3919.90',
      'guaranteed-pension': '3919.90',
      'fpb-complement': '5657.32',
    });
    expect(r.ley97?.assumptions.payoutYears).toBe(20);
  });
});

describe('Example G: Modalidad 40 for Ley 73', () => {
  // Enrolled before 2026-10-22, so up to 25 UMA (see test/fix-m40.test.ts for new enrollments).
  // Age 58, retires at 60, stops working today (0 weeks a year) with 1,100 weeks and an
  // average of $600; pays 104 weeks of Modalidad 40 at 25 UMA = 2,932.75.
  //   new average = (104 x 2,932.75 + 146 x 600) / 250 = 392,606 / 250 = 1,570.424 -> 1,570.42
  //   weeks = 1,100 + 104 = 1,204 -> 704 = 13 x 52 + 28 -> 14 increments (28 > 26)
  //   default cap 10 UMA = 1,173.10 -> base 1,173.10 (Modalidad 40 above 10 UMA does not count)
  //   básica  = 1,173.10 x 365 x 13% / 12 -> 4,638.63
  //   increm. = 1,173.10 x 365 x 14 x 2.45% / 12 = 146,866.2545 / 12 = 12,238.8545 -> 12,238.85
  //   pensión 16,877.48; ayuda asistencial 15% = 2,531.622 -> 2,531.62; vejez 19,409.10
  //   cesantía 60: -25% x 19,409.10 = -4,852.275 -> -4,852.28 -> 14,556.82
  //   11% = 1,601.2502 -> 1,601.25; TOTAL 16,158.07
  // Cost in 2026 (band 4.01+ UMA): 2% + 7.513% + 1.125% + 1.75% + 0.625% + 1.05% + 0.375% = 14.438%
  //   2,932.75 x 365 / 12 x 14.438% = 89,204.4792 x 0.14438 = 12,879.3427 -> 12,879.34
  const r = calculatePension({
    asOf: AS_OF,
    currentAge: { years: 58 },
    retirementAge: { years: 60 },
    weeks: { current: 1100, perYear: 0 },
    registeredBefore1997: true,
    ley73: { averageDailySalary: 600, modalidad40: { weeks: 104, dailySalary: 2932.75, enrollment: 'before-2026-10-22' } },
  });

  it('raises the average and adds the weeks', () => {
    expect(r.ley73?.salary.average.amount).toBe('1570.42');
    expect(r.ley73?.requirements.weeksAtRetirement).toBe(1204);
    expect(r.ley73?.increments).toBe('14');
    expect(r.ley73?.modalidad40).toMatchObject({ weeks: 104, ratePercent: '14.438', monthlyCost: { amount: '12879.34' } });
    expect(amounts(r.ley73)).toMatchObject({ basic: '4638.63', increments: '12238.85', total: '16158.07', 'm40-cost': '12879.34' });
  });

  it('with the 25 UMA criterion the Modalidad 40 salary counts in full', () => {
    const imss = calculatePension({
      asOf: AS_OF,
      currentAge: { years: 58 },
      retirementAge: { years: 60 },
      weeks: { current: 1100, perYear: 0 },
      registeredBefore1997: true,
      ley73: { averageDailySalary: 600, modalidad40: { weeks: 104, dailySalary: 2932.75, enrollment: 'before-2026-10-22' } },
      options: { ley73: { capTimes: 25 } },
    });
    expect(imss.ley73?.salary.base.amount).toBe('1570.42');
    expect(Number(imss.ley73?.monthlyPension?.amount)).toBeGreaterThan(Number(r.ley73?.monthlyPension?.amount));
  });
});

describe('Conservación de derechos (art. 182 LSS 1973), IMSS method', () => {
  // Procedimiento 9220-003-330: 1,490 weeks x 7 = 10,430 days / 4 = 2,607.5 -> 2,607
  // (the procedure prints 1,409 weeks, but its own arithmetic, 10,430 days, is 1,490 x 7);
  // baja 2014-11-01 + 2,607 days = 2021-12-21.
  const input = (months: number): PensionInput => ({
    asOf: '2021-06-01',
    currentAge: { years: 59, months },
    retirementAge: { years: 60 },
    weeks: { current: 1490, perYear: 0 },
    registeredBefore1997: true,
    ley73: { averageDailySalary: 500, lastContributionDate: '2014-11-01' },
  });

  it('reproduces the IMSS example', () => {
    // Turns 60 on 2021-12-01, before the rights expire.
    const r = calculatePension(input(6));
    expect(r.ley73?.conservation).toEqual({
      lastContributionDate: '2014-11-01',
      keptUntil: '2021-12-21',
      days: 2607,
      coversRetirement: true,
    });
    expect(r.ley73?.notices.map((n) => n.code)).toContain('conservation-ok');
  });

  it('warns when the age is reached after the rights expire', () => {
    // Turns 60 on 2022-06-01, after 2021-12-21.
    const r = calculatePension(input(0));
    expect(r.ley73?.conservation?.coversRetirement).toBe(false);
    expect(r.ley73?.notices.find((n) => n.code === 'conservation-lost')?.level).toBe('warning');
  });
});
