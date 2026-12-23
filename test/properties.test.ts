/**
 * Property-based tests: invariants that must hold for every input, checked
 * on random cases with fast-check.
 */
import { describe, expect, it } from 'vitest';
import fc from 'fast-check';
import { article167Group, calculatePension, q, type LineItem, type PensionInput, type PensionResult } from '../src/index.ts';

const AS_OF = '2026-11-17';
const MINIMUM_MONTHLY = 958247; // 315.04 x 365 / 12 = 9,582.47, in centavos

const arb = fc.record({
  current: fc.integer({ min: 40, max: 70 }),
  extra: fc.integer({ min: 0, max: 10 }),
  months: fc.integer({ min: 0, max: 11 }),
  weeks: fc.integer({ min: 300, max: 2600 }),
  perYear: fc.constantFrom(0, 26, 52),
  salary: fc.integer({ min: 20_000, max: 400_000 }), // $200.00 to $4,000.00 a day
  lifetime: fc.integer({ min: 20_000, max: 300_000 }),
  balance: fc.integer({ min: 0, max: 300_000_000 }), // up to $3,000,000.00
  spouse: fc.boolean(),
  children: fc.integer({ min: 0, max: 3 }),
  parents: fc.integer({ min: 0, max: 2 }),
  unit: fc.constantFrom('uma', 'minimum-wage' as const),
  cap: fc.constantFrom(10, 25 as const),
  m40: fc.option(fc.integer({ min: 1, max: 300 }), { nil: undefined }),
});

type Arb = typeof arb extends fc.Arbitrary<infer T> ? T : never;

/** Modalidad 40 weeks that fit before retirement (an estimate with more is rejected). */
const fits = (a: Arb, retire: number): number => Math.min(a.m40 ?? 0, 52 * (retire - a.current));

function toInput(a: Arb, o: { weeks?: number; retire?: number; salary?: number; perYear?: number; m40?: number } = {}): PensionInput {
  const m40 = o.m40 ?? fits(a, o.retire ?? Math.max(a.current + a.extra, 60));
  return {
    asOf: AS_OF,
    currentAge: { years: a.current, months: a.months },
    retirementAge: { years: o.retire ?? Math.max(a.current + a.extra, 60), months: a.months },
    weeks: { current: o.weeks ?? a.weeks, perYear: o.perYear ?? a.perYear },
    registeredBefore1997: true,
    ley73: {
      averageDailySalary: ((o.salary ?? a.salary) / 100).toFixed(2),
      family: { spouse: a.spouse, children: a.children, dependentParents: a.parents },
      ...(m40 === 0 ? {} : { modalidad40: { weeks: m40, dailySalary: '2500', enrollment: 'before-2026-10-22' } }),
    },
    ley97: {
      lifetimeAverageDailySalary: (a.lifetime / 100).toFixed(2),
      currentDailySalary: ((o.salary ?? a.salary) / 100).toFixed(2),
      balance: { rcv: (a.balance / 100).toFixed(2) },
    },
    options: { ley73: { unit: a.unit, capTimes: a.cap } },
  };
}

const cents = (i: LineItem): number => i.amount.centavos;

function monthly73(r: PensionResult): number {
  return r.ley73?.monthlyPension?.centavos ?? 0;
}

function monthly97(r: PensionResult): number {
  return r.ley97?.monthlyPension?.centavos ?? 0;
}

describe('invariants', () => {
  it('every table adds up: rows to subtotals, subtotals to the total', () => {
    fc.assert(
      fc.property(arb, (a) => {
        const r = calculatePension(toInput(a));
        for (const regime of [r.ley73, r.ley97]) {
          if (!regime) continue;
          let running = 0;
          for (const i of regime.items.filter((x) => x.section === 'monthly')) {
            if (i.kind === 'add') expect(cents(i)).toBeGreaterThanOrEqual(0);
            if (i.kind === 'subtract') expect(cents(i)).toBeLessThanOrEqual(0);
            if (i.kind === 'add' || i.kind === 'subtract') running += cents(i);
            else if (i.kind === 'subtotal' || i.kind === 'total') expect(cents(i)).toBe(running);
          }
          const bal = regime.items.filter((x) => x.section === 'balance' && x.kind === 'add').reduce((s, x) => s + cents(x), 0);
          const projected = regime.items.find((x) => x.id === 'balance-projected');
          if (projected) expect(cents(projected)).toBe(bal);
          if (regime.monthlyPension) expect(regime.monthlyPension.centavos).toBeGreaterThan(0);
        }
      }),
      { numRuns: 300 },
    );
  });

  it('a Ley 73 pension is never below one minimum wage a month, times 1.11 by default', () => {
    fc.assert(
      fc.property(arb, (a) => {
        const r = calculatePension(toInput(a));
        if (r.ley73?.monthlyPension) expect(r.ley73.monthlyPension.centavos).toBeGreaterThanOrEqual(Math.round(MINIMUM_MONTHLY * 1.11) - 1);
      }),
      { numRuns: 300 },
    );
  });

  it('more weeks never lower either pension', () => {
    fc.assert(
      fc.property(arb, fc.integer({ min: 1, max: 400 }), (a, more) => {
        const lo = calculatePension(toInput(a));
        const hi = calculatePension(toInput(a, { weeks: a.weeks + more }));
        expect(monthly73(hi)).toBeGreaterThanOrEqual(monthly73(lo));
        expect(monthly97(hi)).toBeGreaterThanOrEqual(monthly97(lo));
      }),
      { numRuns: 300 },
    );
  });

  it('retiring later never lowers the pension while contributing 52 weeks a year', () => {
    // With fewer than 25 weeks a year the Ley 97 guaranteed pension can drop: the
    // weeks required rise by 25 a year until 2031 (transitorio Cuarto), so a later
    // retirement can fall into a lower column. That is the statute, not a bug.
    fc.assert(
      fc.property(arb, (a) => {
        const at = Math.max(a.current, 60);
        const m40 = fits(a, at); // the same Modalidad 40 plan in both
        const lo = calculatePension(toInput(a, { retire: at, perYear: 52, m40 }));
        const hi = calculatePension(toInput(a, { retire: at + 1, perYear: 52, m40 }));
        expect(monthly73(hi)).toBeGreaterThanOrEqual(monthly73(lo));
        expect(monthly97(hi)).toBeGreaterThanOrEqual(monthly97(lo));
      }),
      { numRuns: 300 },
    );
  });

  it('within an art. 167 group, a higher average salary never lowers the Ley 73 pension', () => {
    fc.assert(
      fc.property(arb, fc.integer({ min: 1, max: 5000 }), (a, more) => {
        const input = toInput({ ...a, m40: undefined });
        const hiInput = toInput({ ...a, m40: undefined }, { salary: a.salary + more });
        const lo = calculatePension(input);
        const hi = calculatePension(hiInput);
        const unit = q(a.unit === 'uma' ? '117.31' : '315.04');
        const sameGroup =
          article167Group(q(lo.ley73?.salary.base.amount ?? '0').div(unit)).index ===
          article167Group(q(hi.ley73?.salary.base.amount ?? '0').div(unit)).index;
        if (sameGroup) expect(monthly73(hi)).toBeGreaterThanOrEqual(monthly73(lo));
      }),
      { numRuns: 300 },
    );
  });

  it('a larger AFORE balance never lowers the Ley 97 pension', () => {
    fc.assert(
      fc.property(arb, fc.integer({ min: 1, max: 100_000_000 }), (a, more) => {
        const lo = calculatePension(toInput(a));
        const hi = calculatePension(toInput({ ...a, balance: a.balance + more }));
        expect(monthly97(hi)).toBeGreaterThanOrEqual(monthly97(lo));
        expect(hi.ley97?.balance.projected.centavos ?? 0).toBeGreaterThan(lo.ley97?.balance.projected.centavos ?? 0);
      }),
      { numRuns: 200 },
    );
  });

  it('the language changes the words, never the amounts', () => {
    fc.assert(
      fc.property(arb, (a) => {
        const es = calculatePension(toInput(a));
        const en = calculatePension(toInput(a), { locale: 'en' });
        expect(en.ley73?.items.map(cents)).toEqual(es.ley73?.items.map(cents));
        expect(en.ley97?.items.map(cents)).toEqual(es.ley97?.items.map(cents));
      }),
      { numRuns: 100 },
    );
  });
});

describe('a documented feature of the 1990 table', () => {
  it('art. 167 is not monotonic at group boundaries', () => {
    // 6.00 UMA = 703.86 is in group 5.76-6.00 (13.62% + 2.433% a year); 6.01 UMA = 705.03
    // jumps to 13.00% + 2.450%. With 1,540 weeks (20 increments):
    //   703.86 x (13.62 + 20 x 2.433)% = 703.86 x 62.28% = 438.36 a day
    //   705.03 x (13.00 + 20 x 2.450)% = 705.03 x 62.00% = 437.12 a day
    // The 1973 text guaranteed at least the amount of the previous group; the 1990
    // reform dropped that sentence, so a slightly higher salary can pay slightly less.
    const at = (salary: string): number =>
      calculatePension({
        asOf: AS_OF,
        currentAge: { years: 65 },
        retirementAge: { years: 65 },
        weeks: { current: 1540 },
        registeredBefore1997: true,
        ley73: { averageDailySalary: salary, family: { spouse: true } },
      }).ley73?.monthlyPension?.centavos ?? 0;
    expect(at('705.03')).toBeLessThan(at('703.86'));
  });
});
