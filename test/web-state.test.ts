import { describe, expect, it } from 'vitest';
import { calculatePension } from '../src/index.ts';
import {
  EXAMPLE,
  LAST_BUNDLED_DATE,
  cleanState,
  decodeLocale,
  decodeState,
  defaultAsOf,
  emptyState,
  encodeState,
  exampleState,
  regimesOf,
  toInput,
  type FormState,
} from '../web/src/state.ts';

describe('shareable URL state', () => {
  it('round-trips the example and omits defaults', () => {
    const query = encodeState(EXAMPLE, 'es');
    expect(query).toBe('f=2026-11-17&e=58&r=60&s=1350&sp=850&sv=700&sb=900&af=650000&a=1&c=1');
    expect(decodeState(`?${query}`, '2026-01-01')).toEqual(EXAMPLE);
  });

  it('round-trips every field and option', () => {
    const s: FormState = {
      ...EXAMPLE,
      ageMonths: '4',
      retireMonths: '6',
      perYear: '0',
      children: '2',
      parents: '1',
      care: '20',
      m40Weeks: '104',
      m40Salary: '2932.75',
      m40Last: '900',
      m40Enrollment: 'before-2026-10-22',
      baja: '2024-03-15',
      lastYear: '880.5',
      housing: '90000',
      employerHousing: true,
      voluntary: '1500.50',
      voluntaryMonthly: '500',
      zone: 'zlfn',
      realReturn: '4.5',
      growth: '1',
      payoutYears: '22',
      payoutRate: '2',
      csFactor: '1.3',
      unit: 'minimum-wage',
      cap: '25',
      ageRounding: 'six-month-rule',
      eleven: false,
      uma: '120',
      mw: '330',
      pgFactor: '1.4',
    };
    const query = encodeState(s, 'en');
    expect(query).toContain('lang=en');
    expect(decodeState(`?${query}`, '2026-01-01')).toEqual(s);
    expect(decodeLocale(`?${query}`)).toBe('en');
    expect(decodeLocale('?lang=xx')).toBe('es');
  });

  it('never takes a bad number, date or code as valid', () => {
    const s = decodeState('?e=58&s=<script>&sp=12abc&f=hoy&b=2024-1-1&u=x&t=99', '2026-05-05');
    expect(s).toMatchObject({ age: '58', weeks: '<script>', avg73: '12abc', asOf: '2026-05-05', baja: '', unit: 'uma', cap: '10' });
    expect(s && cleanState(s).errors).toEqual(['weeks', 'avg73']);
    expect(s && encodeState(cleanState(s).clean, 'es')).toBe('f=2026-05-05&e=58');
    expect(decodeState('?lang=en', '2026-05-05')).toBeNull();
  });

  it('defaults the estimate date to today and never goes back to the bundled tables', () => {
    // The minimum wage runs to 2027-12-31 and the UMA to 2027-01-31.
    expect(LAST_BUNDLED_DATE).toBe('2027-01-31');
    expect(defaultAsOf(new Date(2026, 4, 9))).toBe('2026-05-09');
    expect(defaultAsOf(new Date(2027, 2, 1))).toBe('2027-03-01');
    expect(defaultAsOf(new Date(2031, 0, 1))).toBe('2031-01-01');
    expect(exampleState('2027-03-01')).toEqual({ ...EXAMPLE, asOf: '2027-03-01' });
  });
});

describe('form to library input', () => {
  it('the example computes both regimes like the README example', () => {
    const r = calculatePension(toInput(EXAMPLE));
    expect(r.ley73?.monthlyPension?.amount).toBe('14436.68');
    expect(r.ley97?.monthlyPension?.amount).toBe('10571.45');
  });

  it('only estimates the regimes with enough data', () => {
    const empty = emptyState('2026-11-17');
    expect(regimesOf(empty)).toEqual({ ley73: false, ley97: false });
    expect(regimesOf({ ...empty, avg73: '500' })).toEqual({ ley73: false, ley97: false });
    expect(regimesOf({ ...empty, before97: true, avg73: '500', lifetime: '400' })).toEqual({ ley73: true, ley97: true });
    const input = toInput({ ...empty, age: '60', weeks: '900', lifetime: '400', perYear: '' });
    expect(input.ley73).toBeUndefined();
    expect(input.weeks).toEqual({ current: '900', perYear: '0' });
    expect(input.ley97?.balance).toEqual({});
  });

  it('passes options, Modalidad 40 and overrides through', () => {
    const input = toInput({ ...EXAMPLE, m40Weeks: '52', m40Salary: '', baja: '2025-01-01', cap: '25', uma: '120', pgFactor: '1.2' });
    expect(input.ley73?.modalidad40).toEqual({ weeks: '52', dailySalary: '0', enrollment: 'new' });
    expect(toInput({ ...EXAMPLE, m40Weeks: '52', m40Salary: '900', m40Last: '850' }).ley73?.modalidad40).toMatchObject({ lastDailySalary: '850' });
    expect(input.ley73?.lastContributionDate).toBe('2025-01-01');
    expect(input.options?.ley73).toMatchObject({ capTimes: 25, unit: 'uma' });
    expect(input.indicators).toEqual({ umaDaily: '120', guaranteedPensionFactor: '1.2' });
  });
});
