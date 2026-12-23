/**
 * Second review of 2026-12-23. Each case carries the amount or date of the
 * review and the rule it rests on. Default amounts do not change: what was
 * missing is the warning, the amount under the other reading or the limit.
 */
import { describe, expect, it } from 'vitest';
import { PensionInputError, calculatePension, type Ley73Input, type Ley73Options, type Locale, type PensionInput } from '../src/index.ts';

interface Case {
  asOf?: string;
  age: number;
  months?: number;
  retire?: number;
  retireMonths?: number;
  weeks: number;
  perYear?: number;
  average?: number | string;
  baja?: string;
  ley73?: Partial<Ley73Input>;
  options?: Ley73Options;
  locale?: Locale;
}
const run = (k: Case, extra: Partial<PensionInput> = {}) =>
  calculatePension(
    {
      asOf: k.asOf ?? '2026-12-23',
      currentAge: k.months === undefined ? { years: k.age } : { years: k.age, months: k.months },
      retirementAge: { years: k.retire ?? k.age, months: k.retireMonths ?? (k.retire === undefined ? (k.months ?? 0) : 0) },
      weeks: { current: k.weeks, ...(k.perYear !== undefined && { perYear: k.perYear }) },
      registeredBefore1997: true,
      ...(k.average !== undefined && {
        ley73: { averageDailySalary: k.average, ...(k.baja !== undefined && { lastContributionDate: k.baja }), ...k.ley73 },
      }),
      ...(k.options && { options: { ley73: k.options } }),
      ...extra,
    },
    k.locale ? { locale: k.locale } : {},
  );
type Notices = readonly { code: string; level: string; message: string }[] | undefined;
const find = (n: Notices, code: string) => n?.find((x) => x.code === code);
const codes = (n: Notices): string[] => (n ?? []).map((x) => x.code);
const others = (r: ReturnType<typeof run>) => r.ley73?.otherReadings.map((o) => [o.code, o.monthlyPension.amount]);

describe('2. turning 60 or 65 while the rights were alive (LSS 1973 arts. 143, 145, 182)', () => {
  it('neither denies nor grants the pension of someone who turned 60 before the end', () => {
    const r = run({ age: 62, weeks: 520, perYear: 0, average: 850, baja: '2023-12-24' });
    expect(r.ley73?.conservation?.keptUntil).toBe('2026-06-21');
    expect(codes(r.ley73?.notices)).not.toContain('conservation-lost');
    const n = find(r.ley73?.notices, 'conservation-age-reached');
    expect(n?.level).toBe('warning');
    expect(n?.message).toContain('2026-06-21');
    expect(n?.message).toContain('60 años (hacia el 2024-12-23)');
    expect(n?.message).toMatch(/no afirma.*ni.*valid/is);
    expect(n?.message).toMatch(/aproximada/);
  });

  it('names both ages for 70 years, 1,500 weeks and a baja of 2015-01-01', () => {
    const r = run({ age: 70, weeks: 1500, perYear: 0, average: 850, baja: '2015-01-01' });
    const m = find(r.ley73?.notices, 'conservation-age-reached')?.message;
    expect(m).toContain('60 años (hacia el 2016-12-23)');
    expect(m).toContain('65 años (hacia el 2021-12-23)');
    const en = run({ age: 70, weeks: 1500, perYear: 0, average: 850, baja: '2015-01-01', locale: 'en' });
    expect(find(en.ley73?.notices, 'conservation-age-reached')?.message).toContain('age 65 (around 2021-12-23)');
  });

  it('says so when only the exact birthday decides', () => {
    // 520 weeks = 910 days: from 2022-01-01 to 2024-06-29. 62 years 5 months today: 60 between 2024-06-24 and 2024-07-23.
    const r = run({ age: 62, months: 5, weeks: 520, perYear: 0, average: 850, baja: '2022-01-01' });
    expect(r.ley73?.conservation?.keptUntil).toBe('2024-06-29');
    const n = find(r.ley73?.notices, 'conservation-age-unclear');
    expect(n?.level).toBe('warning');
    expect(n?.message).toMatch(/2024-06-24.*2024-07-23/s);
    // Without the months the birthday may be up to a year earlier.
    expect(codes(run({ age: 62, weeks: 520, perYear: 0, average: 850, baja: '2022-01-01' }).ley73?.notices)).toContain('conservation-age-unclear');
    expect(codes(run({ age: 62, months: 0, weeks: 520, perYear: 0, average: 850, baja: '2022-01-01' }).ley73?.notices)).toContain('conservation-lost');
  });

  it('keeps the loss when both ages come later, and adds the note when contributions start again too late', () => {
    expect(codes(run({ age: 61, weeks: 520, perYear: 0, average: 850, baja: '2018-01-01' }).ley73?.notices)).toContain('conservation-lost');
    const again = codes(run({ age: 69, months: 6, retire: 70, weeks: 520, perYear: 52, average: 850, baja: '2016-01-01' }).ley73?.notices);
    expect(again).toContain('conservation-reentry-short');
    expect(again).toContain('conservation-age-reached');
  });

  it('without the baja, does not say the rights end before the age when 60 comes first', () => {
    const r = codes(run({ age: 59, months: 0, retire: 65, weeks: 600, perYear: 0, average: 850 }).ley73?.notices);
    expect(r).toContain('conservation-ask');
    expect(r).not.toContain('conservation-short');
  });
});

describe('3. unit of the art. 167 group, apart from the cap of art. 33', () => {
  const base: Case = { asOf: '2026-12-01', age: 60, weeks: 1350, perYear: 0, average: 850, ley73: { family: { spouse: true } } };

  it('shows both amounts even when the cap does not bind, keeping the UMA', () => {
    const r = run(base);
    expect(r.ley73?.monthlyPension?.amount).toBe('13223.83');
    expect(others(r)).toEqual([['group-minimum-wage', '15541.12']]);
    const n = r.ley73?.notices[0];
    expect(n?.code).toBe('reading-unit');
    expect(n?.level).toBe('warning');
    expect(n?.message).toMatch(/\$13,223\.83.*\$15,541\.12/s);
    expect(n?.message).toContain('[SUPUESTO]');
    expect(n?.message).toMatch(/1\/2023.*no menciona/s);
  });

  it('splits the unit of the group from the unit of the cap', () => {
    const only = run({ ...base, options: { groupUnit: 'minimum-wage' } }).ley73;
    expect(only?.monthlyPension?.amount).toBe('15541.12');
    expect(only?.salary.unit).toBe('uma');
    expect(only?.salary.groupUnit).toBe('minimum-wage');
    expect(only?.salary.cap.amount).toBe('1173.10');
    expect(codes(only?.notices)).toContain('unit-group-minimum-wage');
    expect(only?.otherReadings[0]).toMatchObject({ code: 'unit-uma', monthlyPension: { amount: '13223.83' } });
  });

  it('adds the third combination when the cap binds too', () => {
    const r = run({ ...base, average: 1500 });
    const split = run({ ...base, average: 1500, options: { groupUnit: 'minimum-wage' } }).ley73?.monthlyPension?.amount;
    const all = run({ ...base, average: 1500, options: { unit: 'minimum-wage' } }).ley73?.monthlyPension?.amount;
    expect(split).not.toBe(all);
    expect(others(r)).toEqual([
      ['group-minimum-wage', split],
      ['unit-minimum-wage', all],
    ]);
    expect(find(r.ley73?.notices, 'reading-unit')?.message).toContain(
      run({ ...base, average: 1500, options: { unit: 'minimum-wage' } }).ley73?.monthlyPension?.formatted,
    );
  });

  it('does not credit the SCJN with the group, in either language', () => {
    for (const locale of ['es', 'en'] as const) {
      const r = run({ ...base, locale }).ley73;
      expect(find(r?.notices, 'unit-uma')?.message).toMatch(/\[(SUPUESTO|ASSUMPTION)\]/);
      const criteria = r?.items.find((i) => i.id === 'basic')?.criteria ?? [];
      expect(criteria.some((c) => /art\. 167.*\[(SUPUESTO|ASSUMPTION)\]/.test(c))).toBe(true);
      expect(criteria.filter((c) => c.includes('1/2023')).every((c) => /^(Tope|Cap)/.test(c))).toBe(true);
    }
  });

  it('says what the Segunda Sala decided about the 25 times (paragraphs 173 to 176)', () => {
    const m = find(run({ ...base, average: 1500 }).ley73?.notices, 'reading-cap')?.message;
    expect(m).toMatch(/1\/2023/);
    expect(m).toMatch(/art\. 28/);
  });
});

describe('4. no future weeks and no baja: conservation was not checked (art. 182)', () => {
  it('asks for the date at 62 today, claiming at 62 with the initial 52 weeks a year', () => {
    const r = run({ age: 62, weeks: 600, average: 400 });
    expect(r.ley73?.monthlyPension?.amount).toBe('10636.54');
    const n = find(r.ley73?.notices, 'conservation-no-weeks');
    expect(n?.level).toBe('warning');
    expect(n?.message).toMatch(/fecha de tu última baja/);
    expect(codes(run({ age: 61, retire: 62, weeks: 600, average: 400 }).ley73?.notices)).not.toContain('conservation-no-weeks');
  });

  it('checks the date by itself when no whole week will be added', () => {
    const r = run({ age: 61, months: 11, retire: 62, weeks: 600, perYear: 5, average: 400, baja: '2010-01-01' });
    expect(r.weeksAtRetirement).toBe(600);
    expect(r.ley73?.conservation?.coversRetirement).toBe(false);
    expect(codes(r.ley73?.notices)).toContain('conservation-lost');
  });
});

describe('5. factors out of any reasonable range', () => {
  const ley97 = { lifetimeAverageDailySalary: 400, balance: { rcv: 100000 } };
  const field = (extra: Partial<PensionInput>): string => {
    try {
      run({ age: 65, weeks: 1200 }, extra);
    } catch (e) {
      if (e instanceof PensionInputError) return e.field;
      throw e;
    }
    return 'ok';
  };
  it('rejects 1350 and 1,350 instead of paying $10,569,150.00 a month', () => {
    for (const v of ['1350', '1,350', '3.01', '0.99']) {
      expect(field({ ley97, indicators: { guaranteedPensionFactor: v } }), v).toBe('indicators.guaranteedPensionFactor');
      expect(field({ ley97: { ...ley97, assumptions: { cuotaSocialFactor: v } } }), v).toBe('ley97.assumptions.cuotaSocialFactor');
    }
    expect(field({ ley97, indicators: { guaranteedPensionFactor: '1.350' } })).toBe('ok');
    expect(field({ ley97: { ...ley97, assumptions: { cuotaSocialFactor: '1.35' } } })).toBe('ok');
  });
});

describe('6. a birthday around January 1 (2020 decree, transitorio Cuarto)', () => {
  const ley97 = { lifetimeAverageDailySalary: 400, balance: { rcv: 100000 } };
  it('gives both results with 880 weeks: 875 in 2026, 900 in 2027', () => {
    const r = run({ age: 59, months: 11, retire: 60, weeks: 880, perYear: 0 }, { ley97 }).ley97;
    expect(r?.requirements.weeksRequired).toBe(900);
    expect(r?.monthlyPension).toBeNull();
    const n = r?.notices[0];
    expect(n?.code).toBe('year-change');
    expect(n?.level).toBe('warning');
    const before = run({ asOf: '2026-12-31', age: 60, weeks: 880, perYear: 0 }, { ley97 }).ley97?.monthlyPension?.formatted;
    expect(before).toBeDefined();
    for (const x of ['875', '900', '2026', '2027', before ?? '', r?.lumpSum?.formatted ?? '']) expect(n?.message).toContain(x);
  });
  it('is silent when the year does not change the result or the date is not in doubt', () => {
    const has = (k: Case): boolean => codes(run(k, { ley97 }).ley97?.notices).includes('year-change');
    expect(has({ age: 59, months: 11, retire: 60, weeks: 1400, perYear: 0 })).toBe(false);
    expect(has({ age: 59, months: 6, retire: 60, weeks: 880, perYear: 0 })).toBe(false);
    expect(has({ age: 60, weeks: 880, perYear: 0 })).toBe(false);
    expect(has({ age: 59, months: 11, retire: 60, weeks: 1000, perYear: 0 })).toBe(true); // another column of the table
    expect(has({ age: 59, retire: 60, weeks: 895, perYear: 0 })).toBe(true); // months not given: up to a year earlier
  });
});

describe('7. the 11% over the minimum pension (2004 decree, incisos a and b)', () => {
  it('warns with both amounts and claims no IMSS practice without a source', () => {
    const r = run({ age: 65, weeks: 500, perYear: 0, average: 400 }).ley73;
    expect(r?.monthlyPension?.amount).toBe('10636.54');
    const n = find(r?.notices, 'eleven-on-minimum');
    expect(n?.level).toBe('warning');
    expect(n?.message).toMatch(/\$10,636\.54.*\$9,582\.47/s);
    expect(n?.message).not.toMatch(/como lo hace el IMSS/);
    expect(r?.otherReadings).toMatchObject([{ code: 'minimum-without-11', monthlyPension: { amount: '9582.47' } }]);
    const off = run({ age: 65, weeks: 500, perYear: 0, average: 400, options: { elevenPercentOnMinimum: false } }).ley73;
    expect(off?.monthlyPension?.amount).toBe('9582.47');
    expect(find(off?.notices, 'eleven-not-on-minimum')?.message).toMatch(/\$10,636\.54.*\$9,582\.47/s);
    expect(find(off?.notices, 'eleven-not-on-minimum')?.message).not.toMatch(/IMSS sí lo aplica/);
  });
});

describe('8. cesantía asks for no paid work (LSS 1973 arts. 143 and 145 fr. III; LSS 1997 art. 154)', () => {
  it('says so in both regimes, and not for vejez', () => {
    const ley97 = { lifetimeAverageDailySalary: 400 };
    const r = run({ age: 62, weeks: 1400, average: 850 }, { ley97 });
    expect(find(r.ley73?.notices, 'cesantia-unemployed')?.message).toMatch(/143.*145/s);
    expect(find(r.ley97?.notices, 'cesantia-unemployed')?.message).toMatch(/154/);
    const v = run({ age: 65, weeks: 1400, average: 850 }, { ley97 });
    expect([...codes(v.ley73?.notices), ...codes(v.ley97?.notices)]).not.toContain('cesantia-unemployed');
  });
});

describe('9. the assumed return is net of AFORE fees', () => {
  it('says so in the projection warning', () => {
    const ley97 = { lifetimeAverageDailySalary: 400 };
    expect(find(run({ age: 60, retire: 65, weeks: 900 }, { ley97 }).ley97?.notices, 'projection')?.message).toMatch(/neto de comisiones/);
    expect(find(run({ age: 60, retire: 65, weeks: 900, locale: 'en' }, { ley97 }).ley97?.notices, 'projection')?.message).toMatch(/net of fees/);
  });
});

describe('11, 12 and 13. data given and not used', () => {
  const ley97 = { lifetimeAverageDailySalary: 400 };
  it('11. warns that Ley 73 is missing for someone registered before July 1997', () => {
    const r = run({ age: 65, weeks: 1400 }, { ley97 });
    expect(find(r.notices, 'ley73-missing')?.level).toBe('warning');
    expect(codes(run({ age: 65, weeks: 1400, average: 850 }, { ley97 }).notices)).not.toContain('ley73-missing');
    expect(codes(run({ age: 65, weeks: 1400 }, { ley97, registeredBefore1997: false }).notices)).not.toContain('ley73-missing');
  });

  it('12. warns that a last salary without Modalidad 40 weeks is not used', () => {
    const m40 = (o: object) => run({ age: 60, weeks: 1400, average: 850, ley73: { modalidad40: { weeks: 0, dailySalary: 0, ...o } } }).ley73;
    expect(find(m40({ lastDailySalary: 900 })?.notices, 'm40-ignored')?.level).toBe('warning');
    expect(m40({ lastDailySalary: 900 })?.modalidad40).toBeNull();
    expect(codes(m40({ enrollment: 'before-2026-10-22' })?.notices)).toContain('m40-ignored');
    expect(codes(m40({})?.notices)).not.toContain('m40-ignored');
  });

  it('13. says which minimum wage the border zone uses with a manual one', () => {
    const at = (asOf: string, zone: 'general' | 'zlfn', manual = true) =>
      run({ asOf, age: 60, retire: 65, weeks: 900 }, { ley97: { ...ley97, zone }, indicators: { umaDaily: 120, ...(manual && { minimumWageDaily: 320 }) } });
    const official = find(at('2026-12-23', 'zlfn').notices, 'border-official');
    expect(official?.level).toBe('warning');
    expect(official?.message).toContain('$440.87');
    expect(official?.message).toContain('$320.00');
    expect(find(at('2028-03-01', 'zlfn').notices, 'border-manual')?.message).toContain('$320.00');
    expect(codes(at('2026-12-23', 'general').notices).filter((c) => c.startsWith('border'))).toEqual([]);
    expect(codes(at('2026-12-23', 'zlfn', false).notices).filter((c) => c.startsWith('border'))).toEqual([]);
  });
});

describe('14. the minimum conservation is 364 days in the IMSS procedure', () => {
  it('does not call it 12 months', () => {
    const r = run({ age: 60, weeks: 1350, perYear: 0, average: 850, baja: '2025-01-01' }).ley73;
    const m = find(r?.notices, 'conservation-ok')?.message;
    expect(m).toMatch(/364 días/);
    expect(m).toMatch(/9220-003-330/);
    expect(m).not.toMatch(/mínimo 12 meses/);
  });
});

describe('15. order of the art. 169 limit and the art. 171 percentage', () => {
  // 850 x 365 / 12: 3,361.04 + 18,369.39 (29 increments) = 21,730.43; spouse and two children, 29,336.08.
  // Limit first: 25,854.17 x 75% x 1.11 = 21,523.60. Percentage first: 29,336.08 x 75% = 22,002.06, under the limit, x 1.11 = 24,422.29.
  it('shows both amounts when it matters', () => {
    const k: Case = { age: 60, weeks: 2000, perYear: 0, average: 850, ley73: { family: { spouse: true, children: 2 } } };
    const r = run(k);
    expect(r.ley73?.monthlyPension?.amount).toBe('21523.60');
    expect(others(r)).toContainEqual(['limit-after-age', '24422.29']);
    expect(find(r.ley73?.notices, 'reading-limit')?.message).toMatch(/\$21,523\.60.*\$24,422\.29/s);
    expect(codes(run({ ...k, age: 65 }).ley73?.notices)).not.toContain('reading-limit');
    expect(codes(run({ ...k, ley73: {} }).ley73?.notices)).not.toContain('reading-limit');
  });
});
