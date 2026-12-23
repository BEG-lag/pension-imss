/**
 * Audit 2026-12-23: every warning is shown next to the amounts, before the
 * breakdown. Runs the real renderer on a minimal stand-in for the DOM.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { calculatePension, type Locale } from '../src/index.ts';
import { renderResult } from '../web/src/render.ts';
import { EXAMPLE, toInput, type FormState } from '../web/src/state.ts';

class El {
  readonly children: (El | string)[] = [];
  readonly attrs: Record<string, string> = {};
  readonly tag: string;
  constructor(tag: string) {
    this.tag = tag;
  }
  setAttribute(k: string, v: string): void {
    this.attrs[k] = v;
  }
  append(...c: (El | string)[]): void {
    this.children.push(...c);
  }
  get text(): string {
    return this.children.map((c) => (typeof c === 'string' ? c : c.text)).join(' ');
  }
  all(cls: string): El[] {
    const own = (this.attrs['class'] ?? '').split(' ').includes(cls) ? [this as El] : [];
    return [...own, ...this.children.flatMap((c) => (typeof c === 'string' ? [] : c.all(cls)))];
  }
}

beforeAll(() => {
  vi.stubGlobal('document', {
    createElement: (tag: string) => new El(tag),
    createTextNode: (t: string) => t,
    createDocumentFragment: () => new El('#fragment'),
  });
});
afterAll(() => {
  vi.unstubAllGlobals();
});

const show = (o: Partial<FormState>, locale: Locale = 'es'): El => {
  const s = { ...EXAMPLE, ...o };
  return renderResult(calculatePension(toInput(s), { locale }), s, locale, 'http://localhost/') as unknown as El;
};

describe('result page', () => {
  it('puts the warnings between the amounts and the breakdown', () => {
    const page = show({ age: '65', retire: '65', perYear: '0', before97: false, sbc: '588.35', lifetime: '588.35', rcv: '400000', weeks: '1200' });
    const order = page.children.map((c) => (typeof c === 'string' ? '' : (c.attrs['aria-labelledby'] ?? c.attrs['class'] ?? '')));
    expect(order.indexOf('notes-warnings')).toBeGreaterThan(order.findIndex((c) => c.startsWith('cards')));
    expect(order.indexOf('notes-warnings')).toBeLessThan(order.indexOf('title-ley97'));
    const [warnings, ...rest] = page.all('notices');
    expect(warnings?.text).toContain('Fondo de Pensiones para el Bienestar podría pagarte hasta $6,758.07');
    expect(rest.flatMap((n) => n.all('warning'))).toEqual([]);
    expect(page.all('card-ley97')[0]?.text).toMatch(/\$11,127\.77.*Aparte, hasta \$6,758\.07/s);
  });

  it('shows the other readings in the Ley 73 card', () => {
    const both = show({ age: '60', ageMonths: '7', retire: '60', retireMonths: '7', weeks: '1454', avg73: '1500' });
    const card = both.all('card-ley73')[0]?.text ?? '';
    expect(card).toContain('(tope de 25 veces)');
    expect(card).toContain('(regla de los seis meses)');
    expect(card).toContain('(tope de 25 veces, regla de los seis meses)');
    const age = show({ age: '60', ageMonths: '7', retire: '60', retireMonths: '7', weeks: '1454' }, 'en');
    expect(age.all('card-ley73')[0]?.text).toContain('Under another reading: $15,399.13');
    expect(age.all('card-ley73')[0]?.text).toContain('(six-month rule)');
    expect(show({}).all('card-ley73')[0]?.text).not.toContain('Con otro criterio');
  });

  it('counts the Modalidad 40 weeks once in the facts and marks an old UMA', () => {
    const page = show({ asOf: '2027-03-01', m40Weeks: '104', m40Salary: '900', m40Last: '850' });
    expect(page.all('facts')[0]?.text).toContain('1,454');
    expect(page.all('facts')[0]?.text).toContain('(última publicada)');
    expect(page.all('notices')[0]?.text).toMatch(/Ley 73[^.]*\. /);
  });
});
