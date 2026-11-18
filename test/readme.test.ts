/**
 * Every number in the READMEs must come from running the code.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { calculatePension, MINIMUM_WAGES, UMA_VALUES } from '../src/index.ts';
import { README_EXAMPLE_INPUT, exampleMarkdown, extractBlock, README_FILES, replaceBlock } from '../scripts/readme-example.ts';

const docs = {
  en: readFileSync(README_FILES.en, 'utf8'),
  es: readFileSync(README_FILES.es, 'utf8'),
};
const rules = readFileSync(new URL('../docs/reglas.md', import.meta.url), 'utf8');

const DISCLAIMER = 'Estimación informativa. No constituye asesoría legal, financiera ni de inversión. Confirma con el IMSS, tu AFORE o un abogado.';

describe('README', () => {
  it.each(['en', 'es'] as const)('the %s worked example matches the code output', (locale) => {
    expect(extractBlock(docs[locale])).toBe(exampleMarkdown(locale));
  });

  it('the quickstart snippets show real output', () => {
    for (const locale of ['en', 'es'] as const) {
      const r = calculatePension(README_EXAMPLE_INPUT, { locale });
      const basic = r.ley73?.items[0];
      expect(basic?.id).toBe('basic');
      expect(docs[locale]).toContain(`ley73?.monthlyPension?.formatted; // '${r.ley73?.monthlyPension?.formatted ?? ''}'`);
      expect(docs[locale]).toContain(`ley97?.monthlyPension?.formatted; // '${r.ley97?.monthlyPension?.formatted ?? ''}'`);
      expect(docs[locale]).toContain(`label: '${basic?.label ?? ''}'`);
      expect(docs[locale]).toContain(`formula: '${basic?.formula ?? ''}'`);
      expect(docs[locale]).toContain(`centavos: ${String(basic?.amount.centavos)}`);
      expect(docs[locale]).toContain(`formatted: '${r.comparison?.difference.formatted ?? ''}'`);
    }
  });

  it('the data tables in both READMEs and the rule book match the bundled official values', () => {
    for (const doc of [...Object.values(docs), rules]) {
      for (const mw of MINIMUM_WAGES) expect(doc).toContain(mw.general);
      for (const uma of UMA_VALUES) expect(doc).toContain(uma.daily);
    }
  });

  it('carries the disclaimer and cross-links both languages', () => {
    for (const doc of [...Object.values(docs), rules]) expect(doc).toContain(DISCLAIMER);
    expect(docs.en).toContain('href="README.es.md"');
    expect(docs.es).toContain('href="README.md"');
    expect(docs.en).not.toContain('TEST_COUNT');
    expect(docs.es).not.toContain('TEST_COUNT');
  });

  it('replaceBlock only touches the generated region', () => {
    const doc = docs.en;
    expect(replaceBlock(doc, exampleMarkdown('en'))).toBe(doc);
    expect(() => replaceBlock('no markers', 'x')).toThrow();
    expect(extractBlock('no markers')).toBeNull();
  });
});
