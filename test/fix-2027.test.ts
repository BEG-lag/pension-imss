/**
 * Audit 2026-12-23, finding 4: from 2027-01-01 the estimator had no minimum
 * wage and the web page silently went back to 2026-12-31.
 *
 * Minimum wage 2027: 348.12 general, 462.91 ZLFN (CONASAMI, DOF 2026-12-21,
 * read at https://sidof.segob.gob.mx/notas/5808309). Weeks: transitorio
 * Cuarto of the 2020 decree, 750 + 25 x 6 = 900 in 2027. The UMA 2027 takes
 * effect on 2027-02-01 and is not published yet.
 */
import { describe, expect, it } from 'vitest';
import { calculatePension, minimumWageOn, type PensionInput } from '../src/index.ts';

const ley97 = (asOf: string, weeks: number): PensionInput => ({
  asOf,
  currentAge: { years: 62 },
  retirementAge: { years: 62 },
  weeks: { current: weeks },
  ley97: { lifetimeAverageDailySalary: 600, currentDailySalary: 600, balance: { rcv: 300000 } },
});
const ley73Min = (asOf: string): PensionInput => ({
  asOf,
  currentAge: { years: 65 },
  retirementAge: { years: 65 },
  weeks: { current: 600 },
  registeredBefore1997: true,
  ley73: { averageDailySalary: 300 },
});
const codes = (r: { notices: readonly { code: string }[] } | null): string[] => (r?.notices ?? []).map((n) => n.code);

describe('values of 2027', () => {
  it('bundles the 2027 minimum wage of both areas', () => {
    expect(minimumWageOn('2027-01-01')).toMatchObject({ general: '348.12', zlfn: '462.91' });
    expect(minimumWageOn('2027-12-31')?.source.dofDate).toBe('2026-12-21');
    expect(minimumWageOn('2028-01-01')).toBeUndefined();
  });

  it('requires 900 weeks in 2027: 880 weeks no longer give a pension', () => {
    expect(calculatePension(ley97('2026-12-31', 880)).ley97?.monthlyPension?.amount).toBe('8011.29');
    const r = calculatePension(ley97('2027-01-15', 880));
    expect(r.ley97?.requirements).toMatchObject({ weeksRequired: 900, met: false });
    expect(r.ley97?.lumpSum?.amount).toBe('300000.00');
  });

  it('uses the 2026 UMA without a warning until 2027-01-31', () => {
    // Minimum pension: 348.12 x 365 / 12 = 10,588.65; x 1.11 = 11,753.40.
    const r = calculatePension(ley73Min('2027-01-31'));
    expect(r.ley73?.monthlyPension?.amount).toBe('11753.40');
    expect(r.indicators.uma.outdated).toBe(false);
    expect(codes(r)).not.toContain('uma-outdated');
  });

  it('warns from 2027-02-01 that the UMA is still the 2026 one', () => {
    const r = calculatePension(ley73Min('2027-03-01'));
    expect(r.asOf).toBe('2027-03-01');
    expect(r.ley73?.monthlyPension?.amount).toBe('11753.40');
    expect(r.indicators.uma).toMatchObject({ daily: { amount: '117.31' }, outdated: true });
    const n = r.notices.find((x) => x.code === 'uma-outdated');
    expect(n?.level).toBe('warning');
    expect(n?.message).toContain('BRECHA DE DATO');
    expect(codes(calculatePension({ ...ley73Min('2027-03-01'), indicators: { umaDaily: 121 } }))).not.toContain('uma-outdated');
  });

  it('keeps the last INPC factor of the guaranteed pension, with a warning, instead of 2020 pesos', () => {
    const r = calculatePension(ley97('2027-03-01', 900));
    expect(r.indicators.guaranteedPensionFactor?.value).toBe('1.350294');
    expect(r.notices.find((n) => n.code === 'pg-outdated')?.level).toBe('warning');
    expect(codes(r.ley97)).not.toContain('pg-not-updated');
  });

  it('stops with a clear error once no minimum wage is published', () => {
    expect(() => calculatePension(ley73Min('2028-01-01'))).toThrow(/minimumWageDaily.*2028-01-01/);
    // One year after the last UMA expires, not even with a manual minimum wage.
    expect(() => calculatePension({ ...ley73Min('2028-02-01'), indicators: { minimumWageDaily: 380 } })).toThrow(/umaDaily/);
  });

  it('shows the 2027 minimum pension to someone who retires in 2027', () => {
    const r = calculatePension({ ...ley73Min('2026-12-23'), currentAge: { years: 64, months: 11 } });
    expect(r.retirementDate).toBe('2027-01-23');
    expect(r.ley73?.monthlyPension?.amount).toBe('10636.54');
    const n = r.ley73?.notices.find((x) => x.code === 'minimum-published');
    expect(n?.level).toBe('warning');
    expect(n?.message).toContain('$11,753.40');
    expect(codes(calculatePension(ley73Min('2026-12-23')).ley73)).not.toContain('minimum-published');
  });
});
