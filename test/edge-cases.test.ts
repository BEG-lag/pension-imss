import { describe, expect, it } from 'vitest';
import {
  PensionInputError,
  annuityFactor,
  article167Group,
  bandOf,
  calculatePension,
  conservationDays,
  cuotaSocialPerDay,
  guaranteedPensionRow,
  incrementYears,
  modalidad40Rate,
  q,
  Rational,
  type PensionInput,
} from '../src/index.ts';

const AS_OF = '2026-11-17';
const UMA = q('117.31');
const SM = q('315.04');

const base73: PensionInput = {
  asOf: AS_OF,
  currentAge: { years: 63 },
  retirementAge: { years: 63 },
  weeks: { current: 1200 },
  registeredBefore1997: true,
  ley73: { averageDailySalary: 900 },
};

const base97: PensionInput = {
  asOf: AS_OF,
  currentAge: { years: 50 },
  retirementAge: { years: 65 },
  weeks: { current: 700 },
  ley97: { lifetimeAverageDailySalary: 400, balance: { rcv: 300000 } },
};

const codes = (notices: readonly { code: string }[] | undefined): string[] => (notices ?? []).map((n) => n.code);

function fieldOf(fn: () => unknown): string {
  try {
    fn();
  } catch (e) {
    if (e instanceof PensionInputError) return e.field;
    throw e;
  }
  return '(no error)';
}

describe('input validation', () => {
  it('names the offending field', () => {
    expect(fieldOf(() => calculatePension({ ...base73, asOf: '2026-02-30' }))).toBe('asOf');
    expect(fieldOf(() => calculatePension({ ...base73, currentAge: { years: 14 } }))).toBe('currentAge.years');
    expect(fieldOf(() => calculatePension({ ...base73, currentAge: { years: 60, months: 12 } }))).toBe('currentAge.months');
    expect(fieldOf(() => calculatePension({ ...base73, retirementAge: { years: 62 } }))).toBe('retirementAge');
    expect(fieldOf(() => calculatePension({ ...base73, weeks: { current: -1 } }))).toBe('weeks.current');
    expect(fieldOf(() => calculatePension({ ...base73, weeks: { current: 6000 } }))).toBe('weeks.current');
    expect(fieldOf(() => calculatePension({ ...base73, weeks: { current: 600, perYear: 53 } }))).toBe('weeks.perYear');
    expect(fieldOf(() => calculatePension({ ...base73, weeks: { current: 'abc' } }))).toBe('weeks.current');
    expect(fieldOf(() => calculatePension({ ...base73, ley73: { averageDailySalary: 0 } }))).toBe('ley73.averageDailySalary');
    expect(fieldOf(() => calculatePension({ ...base73, ley73: { averageDailySalary: 900, careAssistancePercent: 25 } }))).toBe(
      'ley73.careAssistancePercent',
    );
    expect(fieldOf(() => calculatePension({ ...base73, ley73: { averageDailySalary: 900, family: { children: 1.5 } } }))).toBe(
      'ley73.family.children',
    );
    expect(fieldOf(() => calculatePension({ ...base73, ley73: { averageDailySalary: 900, lastContributionDate: '2026-13-01' } }))).toBe(
      'ley73.lastContributionDate',
    );
    expect(fieldOf(() => calculatePension({ ...base73, ley73: { averageDailySalary: 900, lastContributionDate: '2027-01-01' } }))).toBe(
      'ley73.lastContributionDate',
    );
    expect(fieldOf(() => calculatePension({ ...base97, ley97: { lifetimeAverageDailySalary: 400, assumptions: { realReturnPercent: 25 } } }))).toBe(
      'ley97.assumptions.realReturnPercent',
    );
    expect(fieldOf(() => calculatePension({ ...base97, ley97: { lifetimeAverageDailySalary: 400, assumptions: { payoutYears: 0 } } }))).toBe(
      'ley97.assumptions.payoutYears',
    );
    expect(fieldOf(() => calculatePension({ ...base97, indicators: { umaDaily: 0 } }))).toBe('indicators.umaDaily');
    expect(fieldOf(() => calculatePension({ ...base97, indicators: { minimumWageDaily: 0 } }))).toBe('indicators.minimumWageDaily');
    expect(fieldOf(() => calculatePension({ ...base97, indicators: { guaranteedPensionFactor: 0 } }))).toBe(
      'indicators.guaranteedPensionFactor',
    );
  });

  it('guards enumerated options and required objects for untyped callers', () => {
    const bad = (o: unknown): PensionInput => ({ ...base73, options: { ley73: o as never } });
    expect(fieldOf(() => calculatePension(bad({ unit: 'peso' })))).toBe('options.ley73.unit');
    expect(fieldOf(() => calculatePension(bad({ capTimes: 15 })))).toBe('options.ley73.capTimes');
    expect(fieldOf(() => calculatePension(bad({ ageRounding: 'round' })))).toBe('options.ley73.ageRounding');
    expect(fieldOf(() => calculatePension({ ...base97, ley97: { lifetimeAverageDailySalary: 400, zone: 'sur' as never } }))).toBe('ley97.zone');
    expect(fieldOf(() => calculatePension({ ...base73, weeks: undefined as never }))).toBe('weeks');
    expect(fieldOf(() => calculatePension({ ...base73, currentAge: undefined as never }))).toBe('currentAge');
    expect(new PensionInputError('x', 'y').message).toBe('x: y');
  });

  it('requires overrides outside the bundled tables', () => {
    expect(fieldOf(() => calculatePension({ ...base73, asOf: '2015-06-01' }))).toBe('indicators.umaDaily');
    expect(fieldOf(() => calculatePension({ ...base73, asOf: '2028-01-15' }))).toBe('indicators.minimumWageDaily');
    const r = calculatePension({ ...base73, asOf: '2027-06-01', indicators: { umaDaily: '121.00', minimumWageDaily: '350.00' } });
    expect(r.indicators.uma).toMatchObject({ overridden: true, source: null });
    expect(codes(r.notices)).toEqual(expect.arrayContaining(['uma-override', 'minimum-wage-override']));
  });
});

describe('Ley 73 eligibility and options', () => {
  it('needs a registration before July 1997', () => {
    const r = calculatePension({ ...base73, registeredBefore1997: false });
    expect(r.ley73).toBeNull();
    expect(r.ley73Available).toBe(false);
    expect(codes(r.notices)).toContain('ley73-not-available');
  });

  it('denies the pension below 500 weeks or below 60', () => {
    const weeks = calculatePension({ ...base73, weeks: { current: 499 } });
    expect(weeks.ley73?.monthlyPension).toBeNull();
    expect(codes(weeks.ley73?.notices)).toEqual(expect.arrayContaining(['weeks-short', 'ley73-not-entitled']));
    const age = calculatePension({ ...base73, currentAge: { years: 59 }, retirementAge: { years: 59 } });
    expect(age.ley73?.kind).toBeNull();
    expect(codes(age.ley73?.notices)).toContain('age-short');
  });

  it('applies the six-month rule only when asked', () => {
    const at = (rounding?: 'six-month-rule'): number | undefined =>
      calculatePension({
        ...base73,
        currentAge: { years: 62, months: 7 },
        retirementAge: { years: 62, months: 7 },
        ...(rounding ? { options: { ley73: { ageRounding: rounding } } } : {}),
      }).ley73?.percentOfVejez;
    expect(at()).toBe(85);
    expect(at('six-month-rule')).toBe(90);
    // 64 years and 6 months counts as 65: no reduction, still a cesantía pension.
    const r = calculatePension({
      ...base73,
      currentAge: { years: 64, months: 6 },
      retirementAge: { years: 64, months: 6 },
      options: { ley73: { ageRounding: 'six-month-rule' } },
    });
    expect(r.ley73?.kind).toBe('cesantia');
    expect(r.ley73?.percentOfVejez).toBe(100);
    expect(r.ley73?.items.some((i) => i.id === 'cesantia')).toBe(false);
    expect(codes(r.ley73?.notices)).toContain('six-month-rule');
  });

  it('builds the asignaciones familiares by family situation', () => {
    const fam = (family: NonNullable<NonNullable<PensionInput['ley73']>['family']>, care?: number): string[] =>
      (
        calculatePension({ ...base73, ley73: { averageDailySalary: 900, family, ...(care ? { careAssistancePercent: care } : {}) } }).ley73
          ?.items ?? []
      ).map((i) => i.id);
    expect(fam({})).toContain('assistance');
    expect(fam({ dependentParents: 2 })).toEqual(expect.arrayContaining(['parents']));
    expect(fam({ dependentParents: 2 })).not.toContain('assistance');
    expect(fam({ dependentParents: 1 })).toEqual(expect.arrayContaining(['parents', 'assistance']));
    expect(fam({ spouse: true, dependentParents: 2 })).not.toContain('parents');
    expect(fam({ spouse: true }, 20)).toContain('care-assistance');
    expect(fam({}, 20)).not.toContain('care-assistance');
    const r = calculatePension({ ...base73, ley73: { averageDailySalary: 900, family: { children: 1, dependentParents: 1 } } });
    expect(codes(r.ley73?.notices)).toEqual(expect.arrayContaining(['parents-excluded', 'children-age']));
    const alone = calculatePension({ ...base73, ley73: { averageDailySalary: 900, careAssistancePercent: 10 } });
    expect(codes(alone.ley73?.notices)).toContain('care-not-cumulative');
  });

  it('cites the minimum-wage reading when chosen', () => {
    const r = calculatePension({ ...base73, options: { ley73: { unit: 'minimum-wage' } } });
    expect(codes(r.ley73?.notices)).toContain('unit-minimum-wage');
    expect(r.ley73?.items.find((i) => i.id === 'basic')?.criteria).toEqual([
      'Tope del art. 33: 2a./J. 85/2010 (reg. 164218) (citado en el AD 1/2023)',
      'Tope del art. 33: 2a./J. 164/2019 (10a.) (reg. 2021504) (citado en el AD 1/2023)',
      'Tope del art. 33: 2a./J. 14/2021 (11a.) (reg. 2023912) (citado en el AD 1/2023)',
    ]);
  });

  it('caps the Modalidad 40 salary at 25 UMA and ignores zero weeks', () => {
    const r = calculatePension({
      ...base73,
      currentAge: { years: 62 }, // 52 weeks until retirement at 63
      ley73: { averageDailySalary: 900, modalidad40: { weeks: 52, dailySalary: 5000, enrollment: 'before-2026-10-22' } },
    });
    expect(r.ley73?.modalidad40?.dailySalary.amount).toBe('2932.75');
    expect(codes(r.ley73?.notices)).toContain('m40-salary-capped');
    const none = calculatePension({ ...base73, ley73: { averageDailySalary: 900, modalidad40: { weeks: 0, dailySalary: 2000 } } });
    expect(none.ley73?.modalidad40).toBeNull();
  });

  it('checks the reentry of art. 183 while contributing', () => {
    // Baja 2020-01-01, 1,200 weeks: rights until 2025-10-01. Reentry on 2026-11-17, more than six years
    // later: 52 new weeks, and 260 are projected.
    const r = calculatePension({
      ...base73,
      currentAge: { years: 58 },
      ley73: { averageDailySalary: 900, lastContributionDate: '2020-01-01' },
    });
    expect(r.ley73?.conservation?.coversRetirement).toBe(true);
    expect(codes(r.ley73?.notices).filter((c) => c.startsWith('conservation'))).toEqual(['conservation-reentry-ok']);
  });
});

describe('Ley 73 helpers', () => {
  it('counts increments with half and full fractions (art. 167)', () => {
    expect(incrementYears(400).toString()).toBe('0');
    expect(incrementYears(512).toString()).toBe('0');
    expect(incrementYears(513).toString()).toBe('1/2');
    expect(incrementYears(526).toString()).toBe('1/2');
    expect(incrementYears(527).toString()).toBe('1');
    expect(incrementYears(552).toString()).toBe('1');
    expect(incrementYears(565).toString()).toBe('3/2');
  });

  it('places salaries in the art. 167 groups (rounded to 2 decimals)', () => {
    expect(article167Group(q('1'))).toEqual({ index: 0, from: '0.00' });
    expect(article167Group(q('1.004'))).toEqual({ index: 0, from: '0.00' });
    expect(article167Group(q('1.005'))).toEqual({ index: 1, from: '1.01' });
    expect(article167Group(q('6.00'))).toEqual({ index: 20, from: '5.76' });
    expect(article167Group(q('6.01'))).toEqual({ index: 21, from: '6.01' });
    expect(article167Group(q('25'))).toEqual({ index: 21, from: '6.01' });
  });

  it('rounds conservation days like the IMSS (fraction .6 or more goes up, minimum 364)', () => {
    expect(conservationDays(1490)).toBe(2607); // 2,607.5
    expect(conservationDays(1491)).toBe(2609); // 2,609.25: .25 goes down
    expect(conservationDays(1489)).toBe(2606); // 2,605.75: .75 goes up
    expect(conservationDays(100)).toBe(364);
  });

  it('adds every Modalidad 40 component', () => {
    expect(modalidad40Rate(2026, 7).toFixed(3)).toBe('14.438');
    expect(modalidad40Rate(2030, 7).toFixed(3)).toBe('18.800');
    expect(modalidad40Rate(2026, 0).toFixed(3)).toBe('10.075');
  });
});

describe('Ley 97 cases', () => {
  it('projects contributions while working and requires weeks by year', () => {
    const r = calculatePension(base97);
    expect(r.retirementDate).toBe('2041-11-17');
    expect(r.ley97?.requirements).toMatchObject({ weeksRequired: 1000, weeksAtRetirement: 1480, met: true });
    expect(r.ley97?.projection).toHaveLength(15);
    // SBC 400 = 3.41 UMA (band 3.01 to 3.50 UMA): 9.573% from 2030.
    expect(r.ley97?.projection[14]?.employerCvPercent).toBe('9.573');
    expect(codes(r.ley97?.notices)).toEqual(expect.arrayContaining(['projection', 'cuota-social', 'weeks-required']));
  });

  it('includes the cuota social below 4 UMA and none above', () => {
    expect(cuotaSocialPerDay(2026, SM, SM, UMA).toString()).toBe('43/4'); // 10.75 at the minimum wage
    expect(cuotaSocialPerDay(2026, q(400), SM, UMA).toFixed(2)).toBe('7.00'); // 3.41 UMA
    expect(cuotaSocialPerDay(2026, q(450), SM, UMA).toFixed(2)).toBe('6.25'); // 3.84 UMA
    expect(cuotaSocialPerDay(2026, q(500), SM, UMA).isZero()).toBe(true); // 4.26 UMA
    expect(cuotaSocialPerDay(2023, q(500), q('207.44'), q('103.74')).toFixed(2)).toBe('2.45'); // 4.82 UMA in 2023
    expect(cuotaSocialPerDay(2023, q(800), q('207.44'), q('103.74')).isZero()).toBe(true); // 7.71 UMA
    expect(cuotaSocialPerDay(2022, SM, SM, UMA).isZero()).toBe(true);
  });

  it('assigns contribution bands', () => {
    expect(bandOf(SM, SM, UMA)).toBe(0);
    expect(bandOf(q('318'), SM, UMA)).toBe(4); // 2.71 UMA
    expect(bandOf(q('175.97'), q('100'), UMA)).toBe(1); // 1.50005 UMA rounds to 1.50
    expect(bandOf(q('177'), q('100'), UMA)).toBe(2); // 1.5089 UMA rounds to 1.51
    expect(bandOf(q('170'), q('100'), UMA)).toBe(1);
    expect(bandOf(q('469.24'), SM, UMA)).toBe(6); // 4.00 UMA
    expect(bandOf(q('470'), SM, UMA)).toBe(7);
  });

  it('places the lifetime average in the guaranteed pension rows', () => {
    expect([1.5, 1.994, 1.995, 2.99, 3, 4.5, 9].map((t) => guaranteedPensionRow(q(t)))).toEqual([0, 0, 1, 1, 2, 3, 4]);
  });

  it('annuity factor: zero rate divides evenly', () => {
    expect(annuityFactor(q(0), 20).toString()).toBe('1/20');
    expect(annuityFactor(q('0.03'), 25).toFixed(6)).toBe('0.057428');
  });

  it('caps the salario base de cotización at 25 UMA and floors it at the minimum wage', () => {
    const high = calculatePension({ ...base97, ley97: { lifetimeAverageDailySalary: 400, currentDailySalary: 9000 } });
    expect(high.ley97?.projection[0]?.dailySalary.amount).toBe('2932.75');
    expect(codes(high.ley97?.notices)).toContain('sbc-capped');
    const low = calculatePension({ ...base97, ley97: { lifetimeAverageDailySalary: 100, currentDailySalary: 100 } });
    expect(low.ley97?.projection[0]?.dailySalary.amount).toBe('315.04');
  });

  it('uses the border minimum wage for the zlfn band', () => {
    const r = calculatePension({ ...base97, ley97: { lifetimeAverageDailySalary: 440.87, currentDailySalary: 440.87, zone: 'zlfn' } });
    expect(r.ley97?.projection[0]?.employerCvPercent).toBe('3.150');
  });

  it('adds voluntary contributions and salary growth', () => {
    const plain = calculatePension(base97).ley97?.balance.projected.centavos ?? 0;
    const more = calculatePension({
      ...base97,
      ley97: { ...base97.ley97, lifetimeAverageDailySalary: 400, voluntaryMonthly: 1000, assumptions: { salaryGrowthPercent: 1 } },
    }).ley97?.balance.projected.centavos ?? 0;
    expect(more).toBeGreaterThan(plain);
  });

  it('handles a final partial year', () => {
    const r = calculatePension({ ...base97, currentAge: { years: 64, months: 6 } });
    expect(r.ley97?.projection.map((p) => p.fraction)).toEqual(['0.5']);
  });

  it('explains when the age is below 60', () => {
    const r = calculatePension({ ...base97, retirementAge: { years: 55 } });
    expect(r.ley97?.monthlyPension).toBeNull();
    expect(r.ley97?.lumpSum).toBeNull();
    expect(codes(r.ley97?.notices)).toContain('ley97-age-short');
  });

  it('does not model retirements before the 2020 reform', () => {
    const r = calculatePension({ ...base97, asOf: '2019-06-01', currentAge: { years: 65 }, retirementAge: { years: 65 } });
    expect(r.ley97).toBeNull();
    expect(codes(r.notices)).toContain('ley97-pre-reform');
  });

  it('flags contribution years before 2023', () => {
    const r = calculatePension({ ...base97, asOf: '2022-03-01', currentAge: { years: 63 } });
    expect(codes(r.ley97?.notices)).toContain('pre-2023');
    // 306 days of 2022 at 3.150% and 59 of 2023 at 4.241% (400 / 96.22 = 4.16 UMA).
    expect(r.ley97?.projection[0]?.employerCvPercent).toBe('3.326');
  });

  it('shows the printed guaranteed pension when no INPC factor is bundled, or uses an override', () => {
    const at2025 = { ...base97, asOf: '2025-06-01', currentAge: { years: 65 }, weeks: { current: 1000 } };
    const r = calculatePension(at2025);
    expect(r.indicators.guaranteedPensionFactor).toBeNull();
    expect(r.ley97?.guaranteedPension?.factor).toBe('1.000000');
    expect(codes(r.ley97?.notices)).toContain('pg-not-updated');
    const o = calculatePension({ ...at2025, indicators: { guaranteedPensionFactor: '1.30' } });
    expect(o.indicators.guaranteedPensionFactor).toEqual({ value: '1.300000', overridden: true, outdated: false });
    expect(codes(o.notices)).toContain('pg-override');
  });

  it('a large balance pays more than the guaranteed pension', () => {
    const r = calculatePension({ ...base97, currentAge: { years: 65 }, weeks: { current: 1500 }, ley97: { lifetimeAverageDailySalary: 400, balance: { rcv: 5_000_000 } } });
    expect(r.ley97?.items.some((i) => i.id === 'guaranteed-complement')).toBe(false);
    expect(r.ley97?.items.find((i) => i.id === 'total')?.estimate).toBe(true);
  });
});

describe('comparison and locale', () => {
  it('reports which regime pays more, or that both pay the same', () => {
    // Ley 73: average 300, 1,500 weeks, age 65, alone -> raised to the minimum: 10,636.54.
    // Ley 97: row 2.0-2.99 UMA, age 65+, column 11 -> 4,870 x factor; a factor of
    // 1,063,654 / 487,000 makes the guaranteed pension exactly 10,636.54 as well.
    const input = (factor: Rational): PensionInput => ({
      asOf: AS_OF,
      currentAge: { years: 65 },
      retirementAge: { years: 65 },
      weeks: { current: 1500 },
      registeredBefore1997: true,
      ley73: { averageDailySalary: 300 },
      ley97: { lifetimeAverageDailySalary: 300 },
      indicators: { guaranteedPensionFactor: factor },
    });
    const equal = calculatePension(input(Rational.of(1063654, 487000)));
    expect(equal.ley73?.monthlyPension?.amount).toBe('10636.54');
    expect(equal.ley97?.monthlyPension?.amount).toBe('10636.54');
    expect(equal.comparison).toEqual({ higher: 'equal', difference: expect.objectContaining({ amount: '0.00' }) as unknown });
    expect(codes(equal.notices)).toContain('compare-equal');
    const more97 = calculatePension(input(q(3)));
    expect(more97.comparison?.higher).toBe('ley97');
    expect(codes(more97.notices)).toContain('compare-ley97');
  });

  it('writes everything in English when asked, with the same amounts', () => {
    const input: PensionInput = { ...base73, ley97: { lifetimeAverageDailySalary: 400, balance: { rcv: 300000 } } };
    const es = calculatePension(input);
    const en = calculatePension(input, { locale: 'en' });
    expect(en.locale).toBe('en');
    expect(en.ley73?.items.map((i) => i.amount)).toEqual(es.ley73?.items.map((i) => i.amount));
    expect(en.ley73?.items.find((i) => i.id === 'basic')?.label).toBe('Basic amount (cuantía básica)');
    expect(en.notices.map((n) => n.code)).toEqual(es.notices.map((n) => n.code));
    expect(en.notices.every((n) => !n.message.includes('Ley 73 da'))).toBe(true);
  });
});
