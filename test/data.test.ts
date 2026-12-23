/**
 * Integrity checks of the bundled official values and statutory tables.
 * The checks encode structural facts of the official tables, so a typo in a
 * transcription breaks a test.
 */
import { describe, expect, it } from 'vitest';
import {
  ARTICLE_167_TABLE,
  CESANTIA_PERCENT,
  CUOTA_SOCIAL,
  EMPLOYER_CV_RATES,
  GUARANTEED_PENSION_TABLE,
  GUARANTEED_PENSION_UPDATES,
  INPC_VALUES,
  LAW_SOURCES,
  MINIMUM_WAGES,
  UMA_VALUES,
  employerCvRate,
  guaranteedPensionUpdateOn,
  inpcOf,
  minimumWageOn,
  q,
  umaOn,
  weeksRequiredIn,
} from '../src/index.ts';
import { addDays, addMonthsClamped, daysInYear, formatISODate, fromDayNumber, isLeapYear, parseISODate, toDayNumber } from '../src/dates.ts';

describe('UMA and minimum wage tables', () => {
  it('are contiguous, ordered and sourced', () => {
    for (const table of [UMA_VALUES, MINIMUM_WAGES]) {
      for (let i = 0; i < table.length; i++) {
        const e = table[i];
        expect(e?.source.url).toMatch(/^https?:\/\//);
        const next = table[i + 1];
        if (e && next) {
          const end = parseISODate(e.to);
          expect(end).not.toBeNull();
          if (end) expect(formatISODate(addDays(end, 1))).toBe(next.from);
        }
      }
    }
  });

  it('UMA monthly = daily x 30.4 and annual = monthly x 12 (INEGI rule)', () => {
    for (const u of UMA_VALUES) {
      expect(q(u.daily).mul(q('30.4')).round(2).eq(q(u.monthly))).toBe(true);
      expect(q(u.monthly).mul(q(12)).eq(q(u.annual))).toBe(true);
    }
  });

  it('looks values up by date', () => {
    expect(umaOn('2026-01-31')?.daily).toBe('113.14');
    expect(umaOn('2026-02-01')?.daily).toBe('117.31');
    expect(umaOn('2016-01-27')).toBeUndefined();
    expect(minimumWageOn('2017-11-30')?.general).toBe('80.04');
    expect(minimumWageOn('2017-12-01')?.general).toBe('88.36');
    expect(minimumWageOn('2026-06-30')).toMatchObject({ general: '315.04', zlfn: '440.87' });
    expect(minimumWageOn('2027-01-01')).toMatchObject({ general: '348.12', zlfn: '462.91' });
    expect(minimumWageOn('2028-01-01')).toBeUndefined();
    expect(umaOn('2027-02-01')).toBeUndefined();
  });

  it('bundles the INPC values of the guaranteed pension update', () => {
    expect(INPC_VALUES.map((e) => e.month)).toEqual(['2019-12', '2025-12']);
    // December 2019 is the average of the two biweekly indices published by INEGI.
    expect(q('105.763').add(q('106.105')).div(q(2)).eq(q(inpcOf('2019-12')?.value ?? '0'))).toBe(true);
    for (const u of GUARANTEED_PENSION_UPDATES) {
      expect(inpcOf(u.inpcFrom)).toBeDefined();
      expect(inpcOf(u.inpcTo)).toBeDefined();
    }
    expect(guaranteedPensionUpdateOn('2026-11-17')?.inpcTo).toBe('2025-12');
    expect(guaranteedPensionUpdateOn('2026-01-31')).toBeUndefined();
    expect(inpcOf('2020-12')).toBeUndefined();
  });

  it('lists every legal source with a link and a date', () => {
    for (const s of LAW_SOURCES) {
      expect(s.url).toMatch(/^https:\/\//);
      expect(parseISODate(s.date)).not.toBeNull();
    }
  });
});

describe('Ley 73 tables', () => {
  it('art. 167: 22 groups in steps of 0.25, basic % falling and increments rising', () => {
    expect(ARTICLE_167_TABLE).toHaveLength(22);
    ARTICLE_167_TABLE.forEach((g, i) => {
      if (i < 21) expect(g.upTo).toBe((1 + i * 0.25).toFixed(2));
      else expect(g.upTo).toBeNull();
      const prev = ARTICLE_167_TABLE[i - 1];
      if (prev) {
        expect(q(g.basicPercent).lt(q(prev.basicPercent))).toBe(true);
        expect(q(g.incrementPercent).gt(q(prev.incrementPercent))).toBe(true);
      }
    });
    expect(ARTICLE_167_TABLE[0]).toEqual({ upTo: '1.00', basicPercent: '80.00', incrementPercent: '0.563' });
    expect(ARTICLE_167_TABLE[21]).toEqual({ upTo: null, basicPercent: '13.00', incrementPercent: '2.450' });
  });

  it('art. 171: 75% at 60 rising 5 points a year to 95% at 64', () => {
    expect(CESANTIA_PERCENT).toEqual({ 60: 75, 61: 80, 62: 85, 63: 90, 64: 95 });
  });
});

describe('Ley 97 tables (2020 reform)', () => {
  it('weeks: 750 in 2021, +25 a year, 1,000 from 2031', () => {
    expect([2021, 2022, 2026, 2030, 2031, 2040].map(weeksRequiredIn)).toEqual([750, 775, 875, 975, 1000, 1000]);
    expect(() => weeksRequiredIn(2020)).toThrow(RangeError);
  });

  it('employer cuota: 3.150% until 2022, gradual to 2030, then the art. 168 table', () => {
    expect(employerCvRate(2021, 7)).toBe('3.150');
    expect(employerCvRate(2026, 7)).toBe('7.513');
    expect(employerCvRate(2045, 7)).toBe('11.875');
    expect(() => employerCvRate(2026, 9)).toThrow(RangeError);
    for (const row of Object.values(EMPLOYER_CV_RATES)) expect(row).toHaveLength(8);
    // Each band rises (or stays) every year and the minimum-wage band never moves.
    for (let band = 0; band < 8; band++) {
      for (let y = 2024; y <= 2030; y++) {
        expect(q(employerCvRate(y, band)).gte(q(employerCvRate(y - 1, band)))).toBe(true);
      }
    }
    expect(employerCvRate(2030, 0)).toBe('3.150');
    expect(CUOTA_SOCIAL).toEqual(['10.75', '10.00', '9.25', '8.50', '7.75', '7.00', '6.25']);
  });

  it('pensión garantizada: 5 rows x 6 ages x 11 columns, increasing everywhere', () => {
    expect(GUARANTEED_PENSION_TABLE).toHaveLength(5);
    GUARANTEED_PENSION_TABLE.forEach((row, r) => {
      expect(row).toHaveLength(6);
      row.forEach((ages, a) => {
        expect(ages).toHaveLength(11);
        ages.forEach((v, c) => {
          if (c > 0) expect(v).toBeGreaterThan(ages[c - 1] ?? Infinity);
          if (a > 0) expect(v).toBeGreaterThan(row[a - 1]?.[c] ?? Infinity);
          if (r > 0) expect(v).toBeGreaterThan(GUARANTEED_PENSION_TABLE[r - 1]?.[a]?.[c] ?? Infinity);
        });
      });
    });
  });

  it('pensión garantizada: the 65+ row equals the 60 row two columns to the right', () => {
    // A structural property of the official table: being 5 years older is worth exactly
    // 50 weeks. It checks the transcription of every row.
    for (const row of GUARANTEED_PENSION_TABLE) {
      for (let c = 0; c <= 8; c++) expect(row[5]?.[c]).toBe(row[0]?.[c + 2]);
    }
  });

  it('pensión garantizada: first and last cells as printed', () => {
    expect(GUARANTEED_PENSION_TABLE[0]?.[0]?.[0]).toBe(2622);
    expect(GUARANTEED_PENSION_TABLE[4]?.[5]?.[10]).toBe(8241);
  });
});

describe('civil dates', () => {
  it('round-trips day numbers and handles leap years', () => {
    for (const iso of ['1970-01-01', '2000-02-29', '2024-12-31', '2100-03-01']) {
      const d = parseISODate(iso);
      expect(d).not.toBeNull();
      if (d) expect(formatISODate(fromDayNumber(toDayNumber(d)))).toBe(iso);
    }
    expect(isLeapYear(2000)).toBe(true);
    expect(isLeapYear(2100)).toBe(false);
    expect(daysInYear(2024)).toBe(366);
    expect(parseISODate('2025-02-29')).toBeNull();
    expect(parseISODate('2025-13-01')).toBeNull();
    expect(parseISODate('nope')).toBeNull();
    const jan31 = parseISODate('2024-01-31');
    if (jan31) {
      expect(formatISODate(addMonthsClamped(jan31, 1))).toBe('2024-02-29');
      expect(formatISODate(addDays(jan31, -31))).toBe('2023-12-31');
    }
  });
});
