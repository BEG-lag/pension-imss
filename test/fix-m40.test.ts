/**
 * Audit 2026-12-23, findings 2, 3 and 5: Modalidad 40 under the agreement
 * ACDO.AS2.HCT.101026/302.P.DG (DOF 2026-10-21, in force 2026-10-22, read at
 * https://sidof.segob.gob.mx/notas/5801708), weeks counted twice, and the
 * conservation of rights (LSS 1973 arts. 182 and 183).
 */
import { describe, expect, it } from 'vitest';
import { PensionInputError, calculatePension, type Ley73Input, type PensionInput } from '../src/index.ts';

const AS_OF = '2026-12-01';
type M40 = NonNullable<Ley73Input['modalidad40']>;
type Case = { from: number; to: number; weeks: number; perYear?: number; average: number; spouse?: boolean; m40?: M40; baja?: string; cap?: 10 | 25; asOf?: string };

const input = (c: Case): PensionInput => ({
  asOf: c.asOf ?? AS_OF,
  currentAge: { years: c.from },
  retirementAge: { years: c.to },
  weeks: { current: c.weeks, perYear: c.perYear ?? 52 },
  registeredBefore1997: true,
  ley73: {
    averageDailySalary: c.average,
    family: { spouse: c.spouse ?? false },
    ...(c.m40 && { modalidad40: c.m40 }),
    ...(c.baja && { lastContributionDate: c.baja }),
  },
  ...(c.cap && { options: { ley73: { capTimes: c.cap } } }),
});
const run = (c: Case) => calculatePension(input(c)).ley73;
const codes = (r: ReturnType<typeof run>): string[] => (r?.notices ?? []).map((n) => n.code);
const level = (r: ReturnType<typeof run>, code: string): string | undefined => r?.notices.find((n) => n.code === code)?.level;
function errorOf(c: Case): string {
  try {
    run(c);
  } catch (e) {
    if (e instanceof PensionInputError) return e.field;
    throw e;
  }
  return '(no error)';
}

describe('Modalidad 40: new enrollments since 2026-10-22', () => {
  // Average and last salary 500; the highest salary allowed is 500 + 117.31 = 617.31.
  // 260 weeks (all 250 of the average): 1,000 + 260 = 1,260 weeks at 60.
  const base: Case = { from: 55, to: 60, weeks: 1000, perYear: 0, average: 500 };
  const at25: M40 = { weeks: 260, dailySalary: 2932.75 };

  it('caps the salary at the last one plus one UMA (it used 2,932.75 and gave 16,995.02)', () => {
    const r = run({ ...base, m40: { ...at25, enrollment: 'new', lastDailySalary: 500 } });
    expect(r?.modalidad40).toMatchObject({ dailySalary: { amount: '617.31' }, maximum: { amount: '617.31' }, enrollment: 'new' });
    expect(r?.salary.average.amount).toBe('617.31');
    expect(level(r, 'm40-salary-over-new-limit')).toBe('warning');
    // The formula gives less than one minimum wage, so the minimum applies.
    expect(r?.monthlyPension?.amount).toBe('10636.54');
    const before = run({ ...base, m40: { ...at25, enrollment: 'before-2026-10-22' } });
    expect(before?.modalidad40?.dailySalary.amount).toBe('2932.75');
    expect(before?.monthlyPension?.amount).toBe('16995.02');
  });

  it('treats an enrollment as new unless told otherwise, and needs the last salary', () => {
    expect(errorOf({ ...base, m40: at25 })).toBe('ley73.modalidad40.lastDailySalary');
    expect(run({ ...base, m40: { ...at25, lastDailySalary: 500 } })?.modalidad40?.enrollment).toBe('new');
    // Before the agreement took effect, the previous rule.
    expect(run({ ...base, asOf: '2026-10-21', m40: at25 })?.modalidad40?.enrollment).toBe('before-2026-10-22');
    expect(errorOf({ ...base, asOf: '2026-10-22', m40: at25 })).toBe('ley73.modalidad40.lastDailySalary');
    expect(errorOf({ ...base, m40: { ...at25, enrollment: 'later' as never } })).toBe('ley73.modalidad40.enrollment');
  });

  it('raises a salary below the last one, and never goes over 25 UMA or under one minimum wage', () => {
    const low = run({ ...base, m40: { weeks: 52, dailySalary: 400, lastDailySalary: 500 } });
    expect(low?.modalidad40?.dailySalary.amount).toBe('500.00');
    expect(level(low, 'm40-salary-raised')).toBe('warning');
    const high = run({ ...base, m40: { weeks: 52, dailySalary: 5000, lastDailySalary: 2900 } });
    expect(high?.modalidad40?.dailySalary.amount).toBe('2932.75'); // 2,900 + 117.31 = 3,017.31 > 25 UMA
    expect(codes(high)).toContain('m40-salary-capped');
    const floor = run({ ...base, m40: { weeks: 52, dailySalary: 200, lastDailySalary: 150 } });
    expect(floor?.modalidad40?.dailySalary.amount).toBe('315.04');
  });

  it('says that the rule is temporary and what the press reports, without confirming it', () => {
    const r = run({ ...base, m40: { ...at25, lastDailySalary: 500 } });
    const n = r?.notices.find((x) => x.code === 'm40-new');
    expect(n?.level).toBe('warning');
    expect(n?.message).toMatch(/temporal/);
    expect(n?.message).toMatch(/22 de octubre de 2026/);
    expect(n?.message).toMatch(/amparo.*sin confirmar/s);
    const b = run({ ...base, m40: { ...at25, enrollment: 'before-2026-10-22' } });
    expect(level(b, 'm40-before')).toBe('warning');
  });
});

describe('Modalidad 40: weeks are counted once', () => {
  // 58 to 60 with 1,350 weeks, average 850, spouse. 104 weeks of Modalidad 40 fill the two years.
  const base: Case = { from: 58, to: 60, weeks: 1350, average: 850, spouse: true };
  const m40 = (weeks: number): M40 => ({ weeks, dailySalary: 1173.1, enrollment: 'before-2026-10-22' });

  it('replaces the ordinary weeks of the same period (it counted 1,558 and gave 18,124.19)', () => {
    // Average (104 x 1,173.10 + 146 x 850) / 250 = 984.41; weeks 1,350 + 104 = 1,454.
    //   984.41 x 365 / 12 x 13% = 3,892.52; x 2.45% x 18.5 = 13,571.42; pension 17,463.94
    //   spouse 15% = 2,619.59; vejez 20,083.53; cesantía at 60: -5,020.88 = 15,062.65; 11% = 1,656.89
    const r = run({ ...base, m40: m40(104) });
    expect(r?.requirements.weeksAtRetirement).toBe(1454);
    expect(r?.salary.average.amount).toBe('984.41');
    expect(r?.monthlyPension?.amount).toBe('16719.54');
  });

  it('keeps the ordinary weeks before Modalidad 40', () => {
    // 52 of 104 weeks in Modalidad 40; the other 52 at 26 a year give 26.
    expect(run({ ...base, perYear: 26, m40: m40(52) })?.requirements.weeksAtRetirement).toBe(1350 + 26 + 52);
    expect(run({ ...base, m40: m40(52) })?.requirements.weeksAtRetirement).toBe(1454);
  });

  it('rejects more weeks than there are until retirement (260 in two years gave 24,109.01)', () => {
    expect(errorOf({ ...base, m40: m40(260) })).toBe('ley73.modalidad40.weeks');
    expect(errorOf({ ...base, m40: m40(105) })).toBe('ley73.modalidad40.weeks');
    expect(errorOf({ ...base, from: 60, m40: m40(1) })).toBe('ley73.modalidad40.weeks');
  });

  it('says that the Ley 97 estimate leaves Modalidad 40 out', () => {
    const i = input({ ...base, m40: m40(104) });
    const r = calculatePension({ ...i, ley97: { lifetimeAverageDailySalary: 700 } });
    expect(r.notices.map((n) => n.code)).toContain('m40-not-in-ley97');
    expect(calculatePension(i).notices.map((n) => n.code)).not.toContain('m40-not-in-ley97');
  });
});

describe('conservation of rights without silence (arts. 182 and 183)', () => {
  it('warns when contributions stopped and no baja date was given', () => {
    // 600 weeks x 7 / 4 = 1,050 days: even with a baja today they end in 2029, ten years before turning 60.
    const r = run({ from: 50, to: 60, weeks: 600, perYear: 0, average: 700 });
    expect(r?.monthlyPension?.amount).toBe('10636.54');
    expect(level(r, 'conservation-short')).toBe('warning');
    expect(r?.notices.find((n) => n.code === 'conservation-short')?.message).toContain('2029-10-16');
    // 2,000 weeks would last more than the two years left, but only the date can tell.
    expect(level(run({ from: 58, to: 60, weeks: 2000, perYear: 0, average: 700 }), 'conservation-ask')).toBe('warning');
    expect(codes(run({ from: 58, to: 60, weeks: 2000, average: 700 })).some((c) => c.startsWith('conservation'))).toBe(false);
  });

  it('checks the date also with Modalidad 40', () => {
    // Baja 2014-01-01, 1,000 weeks: 1,750 days, until 2018-10-17. Five years to enroll ended in 2019 (LSS 1997 art. 219).
    const late = run({
      from: 58, to: 60, weeks: 1000, perYear: 0, average: 700, baja: '2014-01-01',
      m40: { weeks: 40, dailySalary: 700, lastDailySalary: 700 },
    });
    expect(level(late, 'm40-late')).toBe('warning');
    expect(level(late, 'conservation-reentry-short')).toBe('warning'); // more than six years: 52 weeks (art. 183 fr. III)
    expect(late?.conservation?.coversRetirement).toBe(false);
  });

  it('counts the weeks that art. 183 asks for after the reentry', () => {
    // 600 weeks: 1,050 days. Baja 2022-12-01, rights until 2025-10-16; reentry on 2026-12-01, four years later: 26 weeks.
    const four = (weeks: number, perYear: number) =>
      run({ from: 59, to: 60, weeks: 600, perYear, average: 700, baja: '2022-12-01', ...(weeks && { m40: { weeks, dailySalary: 700, lastDailySalary: 700 } }) });
    expect(level(four(26, 0), 'conservation-reentry-ok')).toBe('info');
    expect(level(four(25, 0), 'conservation-reentry-short')).toBe('warning');
    expect(level(four(0, 52), 'conservation-reentry-ok')).toBe('info');
    // Two years away: every week is recognized at once (fr. I).
    expect(level(run({ from: 59, to: 60, weeks: 52, perYear: 10, average: 700, baja: '2024-12-02' }), 'conservation-reentry-short')).toBeUndefined();
    // Rights still alive on the reentry (last paragraph).
    expect(level(run({ from: 59, to: 60, weeks: 1490, perYear: 10, average: 700, baja: '2022-12-01' }), 'conservation-reentry-ok')).toBe('info');
  });
});
