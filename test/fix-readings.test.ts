/**
 * Audit 2026-12-23, finding 7: criteria not validated yet. The default does
 * not change, but the amount under the other reading is always shown when it
 * matters: the cap of 10 or 25 times (LSS 1973 art. 33 and 2a./J. 164/2019
 * against the IMSS press release 064/2020) and the six-month rule (last
 * paragraph of art. 171).
 */
import { describe, expect, it } from 'vitest';
import { calculatePension, type Ley73Options, type PensionInput } from '../src/index.ts';

const at = (average: number, years: number, months: number, spouse: boolean, ley73: Ley73Options = {}) => {
  const input: PensionInput = {
    asOf: '2026-12-01',
    currentAge: { years, months },
    retirementAge: { years, months },
    weeks: { current: 1454 },
    registeredBefore1997: true,
    ley73: { averageDailySalary: average, family: { spouse } },
    options: { ley73 },
  };
  return calculatePension(input).ley73;
};
const alt = (r: ReturnType<typeof at>) => r?.alternatives.map((a) => [a.capTimes, a.ageRounding, a.monthlyPension.amount]);

describe('cap of 10 or 25 times', () => {
  it('shows the amount with 25 when the cap of 10 binds, keeping 10 by default', () => {
    const r = at(1500, 60, 0, true);
    expect(r?.monthlyPension?.amount).toBe('19924.31');
    expect(alt(r)).toEqual([[25, 'completed-years', '25476.50']]);
    expect(alt(at(2932.75, 60, 0, true))).toEqual([[25, 'completed-years', '49810.79']]);
    const n = r?.notices.find((x) => x.code === 'reading-cap');
    expect(n?.level).toBe('warning');
    expect(n?.message).toMatch(/\$19,924\.31.*\$25,476\.50/s);
    expect(n?.message).toContain('2a./J. 164/2019');
  });

  it('shows the amount with 10 when 25 is chosen, and nothing when the cap does not bind', () => {
    expect(alt(at(1500, 60, 0, true, { capTimes: 25 }))).toEqual([[10, 'completed-years', '19924.31']]);
    expect(alt(at(850, 60, 0, true))).toEqual([]);
  });
});

describe('six-month rule', () => {
  it('shows the amount with one more year from six months on', () => {
    const r = at(850, 60, 7, false);
    expect(r?.monthlyPension?.amount).toBe('14436.68');
    expect(alt(r)).toEqual([[10, 'six-month-rule', '15399.13']]);
    const n = r?.notices.find((x) => x.code === 'reading-age');
    expect(n?.level).toBe('warning');
    expect(n?.message).toMatch(/art\. 171/);
    expect(alt(at(850, 64, 7, false))).toEqual([[10, 'six-month-rule', '19248.91']]);
    expect(at(850, 64, 7, false)?.monthlyPension?.amount).toBe('18286.46');
    expect(alt(at(850, 60, 5, false))).toEqual([]);
    expect(alt(at(850, 65, 7, false))).toEqual([]);
  });

  it('combines both readings when both matter', () => {
    const r = at(1500, 60, 7, true);
    expect(r?.alternatives.map((a) => [a.capTimes, a.ageRounding])).toEqual([
      [25, 'completed-years'],
      [10, 'six-month-rule'],
      [25, 'six-month-rule'],
    ]);
    expect(at(1500, 60, 7, true, { capTimes: 25, ageRounding: 'six-month-rule' })?.monthlyPension?.amount).toBe(
      r?.alternatives[2]?.monthlyPension.amount,
    );
  });

  it('says nothing when the minimum pension makes both readings equal', () => {
    expect(alt(at(320, 60, 7, false))).toEqual([]);
  });
});
