/**
 * Second review of 2026-12-23, web layer: numbers with a comma where none
 * belongs, data behind "#", a page that asks the network first and what the
 * screen says about each reading.
 */
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';
import { calculatePension } from '../src/index.ts';
import { isUiKey, t } from '../web/src/i18n.ts';
import {
  EXAMPLE,
  cleanState,
  decodeState,
  emptyState,
  encodeState,
  isExample,
  linkProblems,
  linkState,
  pageUrl,
  readNumber,
  toInput,
} from '../web/src/state.ts';

const html = readFileSync(new URL('../web/index.html', import.meta.url), 'utf8');
const read = (name: string): string => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');

describe('5. a comma in a rate or a factor is not a thousands mark', () => {
  it('rejects 1,350 as a factor, a rate or weeks a year, and keeps it in pesos and weeks', () => {
    expect(readNumber('1,350', 'decimal')).toBeNull();
    expect(readNumber('1,350', 'money')).toBe('1350');
    expect(readNumber('1,350', 'integer')).toBe('1350');
    expect(cleanState({ ...EXAMPLE, pgFactor: '1,350', csFactor: '1,350', realReturn: '1,350' }).errors).toEqual(['realReturn', 'csFactor', 'pgFactor']);
    expect(t('es', 'error.number')).toMatch(/factores.*sin coma/s);
  });
});

describe('B. service worker', () => {
  type Handler = (event: Record<string, unknown>) => void;
  interface Reply {
    ok: boolean;
    from: string;
    clone: () => unknown;
  }
  const reply = (from: string, ok = true): Reply => ({ ok, from, clone: () => ({ from }) });
  const HOME = 'https://beg-lag.github.io/pension-imss/';
  function load(names: string[], network: () => Promise<Reply>, saved?: Reply, open = `${HOME}?e=58&s=1350`) {
    const handlers: Record<string, Handler> = {};
    const log = { deleted: [] as string[], fetched: [] as unknown[][], put: 0, navigated: [] as string[] };
    const client = {
      url: open,
      navigate: (url: string) => {
        log.navigated.push(url);
        return Promise.resolve(null);
      },
    };
    const cache = {
      match: () => Promise.resolve(saved),
      put: () => {
        log.put++;
        return Promise.resolve();
      },
      addAll: () => Promise.resolve(),
    };
    runInNewContext(read('web/public/sw.js'), {
      URL,
      Promise,
      caches: {
        keys: () => Promise.resolve(names),
        delete: (k: string) => Promise.resolve(log.deleted.push(k)),
        open: () => Promise.resolve(cache),
      },
      fetch: (...a: unknown[]) => {
        log.fetched.push(a);
        return network();
      },
      self: {
        location: { origin: 'https://beg-lag.github.io' },
        clients: { claim: () => Promise.resolve(), matchAll: () => Promise.resolve([client]) },
        skipWaiting: () => undefined,
        addEventListener: (name: string, fn: Handler) => (handlers[name] = fn),
      },
    });
    const send = async (name: string, event: Record<string, unknown> = {}): Promise<unknown> => {
      let done: unknown;
      const keep = (p: unknown): void => {
        done = p;
      };
      handlers[name]?.({ ...event, waitUntil: keep, respondWith: keep });
      return await done;
    };
    return { send, log };
  }
  const visit = { request: { method: 'GET', mode: 'navigate', url: 'https://beg-lag.github.io/pension-imss/?e=58&s=1350' } };
  const online = (): Promise<Reply> => Promise.resolve(reply('network'));

  it('asks the network first for the page, even with a saved copy, and never sends the old query', async () => {
    const { send, log } = load([], online, reply('saved'));
    expect(await send('fetch', visit)).toMatchObject({ from: 'network' });
    expect(log.fetched).toEqual([['./index.html', { cache: 'no-cache' }]]);
    expect(log.put).toBe(1);
  });

  it('uses the saved copy without a connection or when the server fails', async () => {
    const offline = (): Promise<Reply> => Promise.reject(new Error('offline'));
    expect(await load([], offline, reply('saved')).send('fetch', visit)).toMatchObject({ from: 'saved' });
    expect(await load([], () => Promise.resolve(reply('error 500', false)), reply('saved')).send('fetch', visit)).toMatchObject({ from: 'saved' });
    await expect(load([], offline).send('fetch', visit)).rejects.toThrow('offline');
  });

  it('deletes only its own caches and reloads once, only over a version that served the old copy', async () => {
    const names = ['pension-imss-abc123', 'pension-imss-r2-dev', 'finiquito-mx-1', 'pension-imss2-x'];
    const first = load(names, online);
    await first.send('activate');
    expect(first.log.deleted).toEqual(['pension-imss-abc123']);
    expect(first.log.navigated).toEqual([visit.request.url]);
    const later = load(['pension-imss-r2-old', 'pension-imss-r2-dev', 'finiquito-mx-1'], online);
    await later.send('activate');
    expect(later.log.deleted).toEqual(['pension-imss-r2-old']);
    expect(later.log.navigated).toEqual([]);
    const fresh = load(['pension-imss-r2-dev'], online);
    await fresh.send('activate');
    expect(fresh.log.navigated).toEqual([]);
  });

  it('the single reload also works when the address already has a #', async () => {
    // Going to the same address with "#" only scrolls: data after "#" stays and the query changes.
    for (const [open, target] of [
      [`${HOME}#e=58&s=1350`, `${HOME}?recarga#e=58&s=1350`],
      [`${HOME}?e=58&s=1350#result`, `${HOME}?e=58&s=1350`],
      // The old page wrote its example before the "#" of a new link.
      [`${HOME}?e=58&s=1350#e=61&s=900`, `${HOME}?recarga#e=61&s=900`],
    ] as const) {
      const page = load(['pension-imss-abc123'], online, undefined, open);
      await page.send('activate');
      expect(page.log.navigated).toEqual([target]);
    }
    // The page reads the data and writes the address again without the mark.
    const url = new URL(`${HOME}?recarga#e=61&s=900`);
    const link = linkState(url.hash, url.search);
    expect(link).toBe('e=61&s=900');
    expect(linkProblems(link)).toEqual([]);
    expect(pageUrl(url.pathname, link)).toBe('/pension-imss/#e=61&s=900');
    expect(decodeState(linkState('', '?recarga'), '2026-01-01')).toBeNull();
  });

  it('the build fills in the version and the files', () => {
    expect(read('web/public/sw.js')).toContain("const VERSION = 'pension-imss-r2-dev';");
    expect(read('vite.config.ts')).toContain("\"const VERSION = 'pension-imss-r2-dev';\"");
    expect(read('vite.config.ts')).toContain('pension-imss-r2-${version}');
  });
});

describe('C. the data stays behind # and never reaches the server', () => {
  it('writes the state after #, with nothing before it', () => {
    const url = new URL(pageUrl('/pension-imss/', encodeState(EXAMPLE, 'es')), 'https://beg-lag.github.io');
    expect(url.search).toBe('');
    expect(url.pathname).toBe('/pension-imss/');
    expect(decodeState(linkState(url.hash, url.search), '2026-01-01')).toEqual(EXAMPLE);
  });

  it('still opens old links with ?, and # wins when both exist', () => {
    const old = `?${encodeState(EXAMPLE, 'es')}`;
    expect(decodeState(linkState('', old), '2026-01-01')).toEqual(EXAMPLE);
    expect(decodeState(linkState('#result', old), '2026-01-01')).toEqual(EXAMPLE);
    expect(decodeState(linkState('#e=61&s=900', old), '2026-01-01')).toMatchObject({ age: '61', weeks: '900' });
    expect(linkState('#lang=en', '')).toBe('lang=en');
    expect(linkState('', '')).toBe('');
  });

  it('a reload keeps what could not be read and a form still incomplete', () => {
    const bad = { ...EXAMPLE, avg73: '850,50', pgFactor: '1,350' };
    expect(decodeState(encodeState(bad, 'es'), '2026-01-01')).toEqual(bad);
    const started = { ...emptyState('2026-12-23'), avg73: '900' };
    expect(decodeState(encodeState(started, 'es'), '2026-01-01')).toEqual(started);
    expect(decodeState('utm_source=x', '2026-01-01')).toBeNull();
  });

  it('the page never writes the state before #', () => {
    const main = read('web/src/main.ts');
    expect(main).not.toMatch(/pathname\}\?/);
    expect(main).toMatch(/addEventListener\('hashchange'/);
  });

  it('says where the data goes, on the page and in both README', () => {
    expect(t('es', 'footer.privacy')).toMatch(/después de #.*no envía/s);
    expect(t('en', 'footer.privacy')).toMatch(/after #.*does not send/s);
    for (const f of ['README.md', 'README.es.md']) expect(read(f)).not.toContain('`?f=');
  });
});

describe('the sample-data note', () => {
  it('what the page hides stays hidden, whatever display its class sets', () => {
    const css = read('web/src/styles.css');
    expect(html).toMatch(/class="example-note"/);
    expect(css).toMatch(/\.example-note \{\s*display: flex/);
    expect(css).toMatch(/\[hidden\] \{\s*display: none !important;/);
  });

  it('comes back when the sample itself is reloaded, and not with other data', () => {
    const reloaded = decodeState(encodeState(EXAMPLE, 'en'), '2026-01-01');
    expect(reloaded && isExample(reloaded)).toBe(true);
    expect(isExample({ ...EXAMPLE, asOf: '2026-12-23' })).toBe(true);
    expect(isExample({ ...EXAMPLE, avg73: '851' })).toBe(false);
    expect(isExample(emptyState('2026-12-23'))).toBe(false);
  });
});

describe('3, 7, 8, 9 and 12. what the form and the link carry', () => {
  it('chooses the unit of the group apart from the cap, and shares it', () => {
    const s = { ...EXAMPLE, unit: 'group-minimum-wage' } as const;
    expect(toInput(s).options?.ley73).toMatchObject({ unit: 'uma', groupUnit: 'minimum-wage' });
    expect(toInput({ ...EXAMPLE, unit: 'minimum-wage' }).options?.ley73).toMatchObject({ unit: 'minimum-wage', groupUnit: 'minimum-wage' });
    const link = encodeState(s, 'es');
    expect(link).toContain('u=g');
    expect(linkProblems(link)).toEqual([]);
    expect(decodeState(link, '2026-01-01')).toEqual(s);
    expect(calculatePension(toInput(s)).ley73?.monthlyPension?.amount).toBe('16510.42');
    expect(html).toContain('<option value="group-minimum-wage"');
  });

  it('labels: the SCJN ruled on the cap only; no IMSS practice without a source; net return', () => {
    for (const l of ['es', 'en'] as const) {
      expect(t(l, 'unit.uma')).not.toMatch(/SCJN/);
      expect(t(l, 'form.unit.hint')).toMatch(/1\/2023/);
      expect(t(l, 'form.unit.hint')).toMatch(/\[(SUPUESTO|ASSUMPTION)\]/);
      expect(t(l, 'form.eleven')).not.toMatch(/IMSS/);
      expect(t(l, 'form.realReturn')).toMatch(/neto de comisiones|net of fees/);
    }
  });

  it('a last salary without Modalidad 40 weeks reaches the library, which warns', () => {
    const r = calculatePension(toInput({ ...EXAMPLE, m40Last: '900' }));
    expect(r.ley73?.notices.map((n) => n.code)).toContain('m40-ignored');
    expect(toInput(EXAMPLE).ley73?.modalidad40).toBeUndefined();
  });

  it('months left blank are not zero months', () => {
    expect(toInput(EXAMPLE).currentAge).toEqual({ years: 58 });
    expect(toInput({ ...EXAMPLE, ageMonths: '0' }).currentAge).toEqual({ years: 58, months: 0 });
  });

  it('the HTML and the Spanish dictionary say the same', () => {
    const plain = (s: string): string => s.replace(/\s+/g, ' ').trim();
    const found = [...html.matchAll(/data-i18n="([^"]+)"[^>]*>([^<]*)</g)];
    expect(found.length).toBeGreaterThan(80);
    for (const [, key = '', text = ''] of found) {
      expect(isUiKey(key), key).toBe(true);
      if (isUiKey(key)) expect(plain(text), key).toBe(t('es', key));
    }
  });
});
