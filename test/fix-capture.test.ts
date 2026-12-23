/**
 * Audit 2026-12-23, finding 8: the page read "850,50" as 85,050, "15,5" as
 * 155 and "1.350" weeks as 1, dropped bad values of a shared link without a
 * word, and took a monthly salary as a daily one.
 */
import { describe, expect, it } from 'vitest';
import { calculatePension } from '../src/index.ts';
import { EXAMPLE, cleanState, decodeState, encodeState, linkProblems, readNumber, toInput } from '../web/src/state.ts';

describe('numbers typed by hand', () => {
  it.each([
    ['850', 'money', '850'],
    [' 850.5 ', 'money', '850.5'],
    ['$1,234.50', 'money', '1234.50'],
    ['$ 850', 'money', '850'],
    ['1,234,567.89', 'money', '1234567.89'],
    ['1,350', 'integer', '1350'],
    ['1350', 'integer', '1350'],
    ['', 'integer', ''],
    ['1.350294', 'decimal', '1.350294'],
    ['1.350', 'decimal', '1.350'],
    ['3%', 'decimal', '3'],
  ] as const)('reads %j (%s) as %j', (raw, kind, value) => {
    expect(readNumber(raw, kind)).toBe(value);
  });

  it.each([
    ['850,50', 'money'],
    ['15,5', 'decimal'],
    ['1.350', 'money'],
    ['1.350', 'integer'],
    ['1350.5', 'integer'],
    ['1,35', 'integer'],
    ['12,3456', 'money'],
    ['1.234,50', 'money'],
    ['-5', 'money'],
    ['1 350', 'integer'],
    ['12abc', 'money'],
    ['1e3', 'money'],
  ] as const)('rejects %j (%s) instead of guessing', (raw, kind) => {
    expect(readNumber(raw, kind)).toBeNull();
  });
});

describe('form with errors', () => {
  it('names every field it could not read', () => {
    const { errors, clean } = cleanState({ ...EXAMPLE, avg73: '850,50', weeks: '1.350', rcv: '$650,000' });
    expect(errors).toEqual(['weeks', 'avg73']);
    expect(clean.rcv).toBe('650000');
    expect(cleanState(EXAMPLE)).toEqual({ clean: EXAMPLE, errors: [] });
  });

  it('asks for the weeks a year and for the Modalidad 40 weeks instead of assuming zero', () => {
    expect(cleanState({ ...EXAMPLE, perYear: '' }).errors).toEqual(['perYear']);
    expect(cleanState({ ...EXAMPLE, m40Salary: '900' }).errors).toEqual(['m40Weeks']);
  });

  it('warns when a daily salary can only be a monthly one', () => {
    // 25,500 a day is over 25 UMA (2,932.75), the most that can be registered (LSS 1997 art. 28).
    const r = calculatePension(toInput({ ...EXAMPLE, avg73: '25500', lifetime: '21000', sbc: '27000' }));
    expect(r.ley73?.notices.find((n) => n.code === 'salary-over-25')?.message).toMatch(/mensual/);
    expect(r.ley97?.notices.filter((n) => n.code === 'salary-over-25' || n.code === 'sbc-capped')).toHaveLength(2);
    expect(r.ley97?.notices.find((n) => n.code === 'sbc-capped')?.message).toMatch(/mensual/);
    const ok = calculatePension(toInput(EXAMPLE));
    expect(ok.ley73?.notices.some((n) => n.code === 'salary-over-25')).toBe(false);
    const last = calculatePension(toInput({ ...EXAMPLE, m40Weeks: '52', m40Salary: '900', m40Last: '27000' }));
    expect(last.ley73?.notices.find((n) => n.code === 'salary-over-25')?.message).toContain('$27,000.00');
  });
});

describe('shared links', () => {
  it('keeps a value it cannot read, so the form shows the error', () => {
    const s = decodeState('?e=58&r=60&s=1,350&sp=850,50&a=1', '2026-12-23');
    expect(s).toMatchObject({ weeks: '1,350', avg73: '850,50' });
    expect(s && cleanState(s).errors).toEqual(['avg73']);
  });

  it('lists the dates and codes it cannot read', () => {
    expect(linkProblems('?e=58&s=1350&b=2024-1-1&f=hoy&u=x&t=99')).toEqual(['f', 'b', 'u', 't']);
    expect(linkProblems(`?${encodeState({ ...EXAMPLE, cap: '25', zone: 'zlfn', baja: '2020-01-01' }, 'en')}`)).toEqual([]);
    expect(linkProblems('?b=2024-02-31')).toEqual(['b']);
  });
});
