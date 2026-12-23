import { describe, expect, it } from 'vitest';
import { LABELS, NOTICES, WORDS } from '../src/messages.ts';

const EM_DASH = String.fromCharCode(0x2014);
const PARAMS = {
  date: '2026-11-17',
  year: 2028,
  value: '$1.00',
  diff: '$10.00',
  times: 10,
  average: '$2,500.00',
  cap: '$1,173.10',
  unit: 'UMA',
  weeks: '1,454',
  required: 500,
  age: 59,
  until: '2021-12-21',
  days: '2,607',
  inAverage: '104',
  salary: '$2,932.75',
  rate: '14.438',
  limit: '$9,582.47',
  minimum: '$9,582.47',
  pg: '$3,919.90',
  asked: '$2,932.75',
  last: '$500.00',
  newWeeks: '40',
  medical: 1,
  a: '$14,436.68',
  b: '$15,399.13',
  upto: '$6,758.07',
  reference: '$17,885.84',
  pension: '$11,127.77',
  assumed: 1,
  r: '3',
  g: '0',
  rp: '3',
  c: '$16,000.00',
  from: '2024-06-24',
  d60: '2024-07-23',
  d65: '2029-07-23',
  basis: 'LSS 1997 art. 154',
  used: '$440.87',
  before: 2026,
  weeksBefore: '875',
  weeksAfter: '900',
};

describe('messages', () => {
  it('has the same keys in both languages', () => {
    expect(Object.keys(LABELS.en).sort()).toEqual(Object.keys(LABELS.es).sort());
    expect(Object.keys(WORDS.en).sort()).toEqual(Object.keys(WORDS.es).sort());
    expect(Object.keys(NOTICES.en).sort()).toEqual(Object.keys(NOTICES.es).sort());
  });

  it('renders every notice with its parameters and without the em-dash', () => {
    for (const locale of ['es', 'en'] as const) {
      for (const [code, template] of Object.entries(NOTICES[locale])) {
        const text = template(PARAMS);
        expect(text.length, `${locale}:${code}`).toBeGreaterThan(20);
        expect(text, `${locale}:${code}`).not.toMatch(/undefined|NaN|\$\{/);
        expect(text.includes(EM_DASH)).toBe(false);
      }
      for (const text of [...Object.values(LABELS[locale]), ...Object.values(WORDS[locale])]) {
        expect(text.includes(EM_DASH)).toBe(false);
      }
    }
  });

  it('mentions medical care in the denial notice only with 750 weeks', () => {
    expect(NOTICES.es.negativa({ ...PARAMS, medical: 0 })).not.toContain('750');
    expect(NOTICES.en.negativa({ ...PARAMS, medical: 1 })).toContain('750');
  });
});
