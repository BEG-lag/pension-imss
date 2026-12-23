/**
 * Audit 2026-12-23, findings 1, 6 and 9 (Ley 97): the complement of the Fondo
 * de Pensiones para el Bienestar, the 5% employer housing contribution and
 * the employer rate by calendar year.
 */
import { describe, expect, it } from 'vitest';
import { calculatePension, type Ley97Input, type PensionInput } from '../src/index.ts';

const AS_OF = '2026-12-01';
type Case = { from?: number; to?: number; weeks?: number; perYear?: number; before97?: boolean; asOf?: string } & Ley97Input;
const input = ({ from = 65, to = 65, weeks = 1200, perYear = 0, before97 = false, asOf = AS_OF, ...ley97 }: Case): PensionInput => ({
  asOf,
  currentAge: { years: from },
  retirementAge: { years: to },
  weeks: { current: weeks, perYear },
  registeredBefore1997: before97,
  ley97,
});
const run = (c: Case) => calculatePension(input(c)).ley97;
const notice = (r: ReturnType<typeof run>, code: string) => r?.notices.find((n) => n.code === code);

describe('Fondo de Pensiones para el Bienestar', () => {
  // https://www.imss.gob.mx/pensiones/fondo-pensiones-bienestar (read 2026-12-23):
  // complement = min(average SBC of the last 52 weeks x 30.4, 17,885.85 in 2026) - pension.
  const base: Case = { lifetimeAverageDailySalary: 588.35, currentDailySalary: 588.35, balance: { rcv: 400000 } };

  it('shows the complement apart, never added to the pension', () => {
    // 588.35 x 30.4 = 17,885.84; 17,885.84 - 11,127.77 = 6,758.07.
    const r = run(base);
    expect(r?.monthlyPension?.amount).toBe('11127.77');
    expect(r?.bienestarComplement).toMatchObject({
      upTo: { amount: '6758.07' },
      reference: { amount: '17885.84' },
      cap: { amount: '17885.85' },
      capYear: 2026,
      recentDailySalary: { amount: '588.35' },
      assumedSalary: true,
    });
    expect(r?.items.find((i) => i.id === 'fpb-complement')).toMatchObject({ section: 'reference', kind: 'info', amount: { amount: '6758.07' } });
    expect(r?.items.filter((i) => i.section === 'monthly').some((i) => i.id === 'fpb-complement')).toBe(false);
  });

  it('uses the salary and the cap, whichever is lower', () => {
    // 400 x 30.4 = 12,160.00 - 8,092.31 = 4,067.69.
    expect(run({ lifetimeAverageDailySalary: 400, currentDailySalary: 400, balance: { rcv: 300000 } })?.bienestarComplement).toMatchObject({
      upTo: { amount: '4067.69' }, reference: { amount: '12160.00' },
    });
    // 800 x 30.4 = 24,320.00 > 17,885.85; - 11,127.77 = 6,758.08.
    expect(run({ ...base, lifetimeAverageDailySalary: 800, currentDailySalary: 800 })?.bienestarComplement?.upTo.amount).toBe('6758.08');
  });

  it('takes the salary of the last 52 weeks when given, and says so when it assumes the current one', () => {
    const given = run({ ...base, currentDailySalary: 800, lastYearDailySalary: 400 });
    expect(given?.bienestarComplement).toMatchObject({ reference: { amount: '12160.00' }, assumedSalary: false });
    expect(notice(given, 'fpb')?.message).not.toContain('No capturaste');
    const assumed = notice(run(base), 'fpb');
    expect(assumed?.level).toBe('warning');
    expect(assumed?.message).toContain('No capturaste');
    expect(assumed?.message).toMatch(/Modalidad 40/);
    expect(assumed?.message).toMatch(/excedentes/);
  });

  it('is only for vejez, first contributions since 1997-07-01 and pensions below the salary', () => {
    const at64 = run({ ...base, from: 64, to: 64 });
    expect(at64?.kind).toBe('cesantia');
    expect(at64?.bienestarComplement).toBeNull();
    expect(notice(at64, 'fpb-age')).toBeDefined();
    const before = run({ ...base, before97: true });
    expect(before?.bienestarComplement).toBeNull();
    expect(notice(before, 'fpb-before-1997')).toBeDefined();
    const rich = run({ ...base, balance: { rcv: 6_000_000 } });
    expect(rich?.bienestarComplement).toBeNull();
    expect(notice(rich, 'fpb-none')).toBeDefined();
    expect(run({ ...base, weeks: 600 })?.bienestarComplement).toBeNull(); // no pension, no complement
  });

  it('marks the cap of 2027 as a data gap and does not invent one before the Fondo', () => {
    const r = run({ ...base, asOf: '2027-01-15' });
    expect(r?.bienestarComplement).toMatchObject({ cap: { amount: '17885.85' }, capYear: 2026 });
    expect(notice(r, 'fpb-cap-outdated')?.message).toContain('BRECHA DE DATO');
    expect(notice(run(base), 'fpb-cap-outdated')).toBeUndefined();
    const past = run({ ...base, asOf: '2023-06-01' });
    expect(past?.bienestarComplement).toBeNull();
    expect(notice(past, 'fpb-no-cap')).toBeDefined();
    expect(run({ ...base, asOf: '2025-06-01' })?.bienestarComplement?.cap.amount).toBe('17364.90');
  });
});

describe('current salary below the minimum wage', () => {
  it('is raised to the minimum wage (LSS 1997 art. 28) with a warning, not in silence', () => {
    const r = run({ lifetimeAverageDailySalary: 300, currentDailySalary: 300, balance: { rcv: 200000 } });
    expect(r?.bienestarComplement?.recentDailySalary.amount).toBe('315.04');
    expect(notice(r, 'sbc-raised')?.level).toBe('warning');
    expect(notice(r, 'sbc-raised')?.message).toContain('$300.00');
    expect(notice(run({ lifetimeAverageDailySalary: 300, balance: { rcv: 200000 } }), 'sbc-raised')?.message).toContain('$300.00');
    expect(notice(run({ lifetimeAverageDailySalary: 315.04, currentDailySalary: 315.04 }), 'sbc-raised')).toBeUndefined();
  });
});

describe('5% employer housing contribution (Ley del INFONAVIT art. 29 fr. II)', () => {
  // 35 to 65, SBC 600, 500 weeks, RCV 200,000 and housing 150,000.
  const base: Case = {
    from: 35, to: 65, weeks: 500, perYear: 52,
    lifetimeAverageDailySalary: 600, currentDailySalary: 600, balance: { rcv: 200000, housing: 150000 },
  };

  it('is left out by default, with a visible warning', () => {
    const r = run(base);
    expect(r?.items.some((i) => i.id === 'housing-contributions')).toBe(false);
    expect(notice(r, 'housing-not-projected')?.level).toBe('warning');
    expect(notice(run({ ...base, from: 65, weeks: 1500 }), 'housing-not-projected')).toBeUndefined();
  });

  it('adds it as its own line when asked', () => {
    const off = run(base);
    const on = run({ ...base, employerHousing: true });
    // 600 x 365 x 5% = 10,950.00 a year, 30 years; at 3%: 10,950 x (1.03^30 - 1) / 0.03 = 520,950.80.
    expect(on?.items.find((i) => i.id === 'housing-contributions')).toMatchObject({ amount: { amount: '328500.00' }, estimate: true });
    expect(on?.balance.housingContributions.amount).toBe('328500.00');
    expect(((on?.balance.projected.centavos ?? 0) - (off?.balance.projected.centavos ?? 0)) / 100).toBeCloseTo(520950.8, 1);
    expect(notice(on, 'housing-not-projected')).toBeUndefined();
    expect(notice(on, 'housing-projected')?.level).toBe('warning');
    const balance = (on?.items ?? []).filter((i) => i.section === 'balance' && i.kind === 'add').reduce((s, i) => s + i.amount.centavos, 0);
    expect(on?.balance.projected.centavos).toBe(balance);
  });
});

describe('employer rate by calendar year (2020 decree, transitorio Segundo)', () => {
  it('splits a 12-month period at January 1', () => {
    // 2026-11-17 to 2027-11-17: 45 days of 2026 (7.513%) and 320 of 2027 (8.603%):
    //   (45 x 7.513 + 320 x 8.603) / 365 = 8.468616...%
    const r = run({ from: 58, to: 60, asOf: '2026-11-17', perYear: 52, lifetimeAverageDailySalary: 700, currentDailySalary: 900 });
    const p = r?.projection[0];
    expect(p).toMatchObject({ year: 2026, from: '2026-11-17', to: '2027-11-17', employerCvPercent: '8.469' });
    // 328,500 x (2% + 8.468616...% + 1.125%) = 38,085.03
    expect(p?.contributions.amount).toBe('38085.03');
  });

  it('keeps the rate of the year when the period is a calendar year', () => {
    const r = run({ from: 63, asOf: '2027-01-01', perYear: 52, lifetimeAverageDailySalary: 700, currentDailySalary: 900 });
    expect(r?.projection.map((p) => p.employerCvPercent)).toEqual(['8.603', '9.694']);
  });

  it('gives the 2030 rate from 2030 on, and splits a final partial year', () => {
    // 184 days of 2029 (10.784%) and 181 of 2030 (11.875%): 11.325%.
    const indicators = { umaDaily: '117.31', minimumWageDaily: '315.04' };
    const i = input({ from: 62, asOf: '2029-07-01', perYear: 52, lifetimeAverageDailySalary: 700, currentDailySalary: 900 });
    const r = calculatePension({ ...i, retirementAge: { years: 64, months: 1 }, indicators }).ley97;
    expect(r?.projection.map((p) => [p.employerCvPercent, p.fraction, p.to])).toEqual([
      ['11.325', '1', '2030-07-01'],
      ['11.875', '1', '2031-07-01'],
      ['11.875', '0.0833', '2031-08-01'],
    ]);
  });
});
