/**
 * Audit 2026-12-23: the page shares its origin (beg-lag.github.io) with other
 * tools, and its service worker deleted their caches too.
 */
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';

describe('service worker', () => {
  it('deletes only its own old caches when it activates', async () => {
    const stores = ['pension-imss-r2-dev', 'pension-imss-abc123', 'finiquito-mx-1', 'plazos-mx-v2'];
    const handlers: Record<string, (e: { waitUntil: (p: Promise<unknown>) => void }) => void> = {};
    runInNewContext(readFileSync(new URL('../web/public/sw.js', import.meta.url), 'utf8'), {
      self: {
        addEventListener: (name: string, fn: (typeof handlers)[string]) => {
          handlers[name] = fn;
        },
        skipWaiting: () => Promise.resolve(),
        clients: { claim: () => Promise.resolve(), matchAll: () => Promise.resolve([]) },
      },
      caches: {
        keys: () => Promise.resolve([...stores]),
        delete: (k: string) => Promise.resolve(stores.splice(stores.indexOf(k), 1).length > 0),
      },
    });
    let done: Promise<unknown> = Promise.resolve();
    handlers['activate']?.({
      waitUntil: (p) => {
        done = p;
      },
    });
    await done;
    expect(stores).toEqual(['pension-imss-r2-dev', 'finiquito-mx-1', 'plazos-mx-v2']);
  });
});
