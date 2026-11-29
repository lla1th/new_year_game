import { test, expect, vi } from 'vitest';
import { existsSync } from 'node:fs';

test('loadData запрашивает только существующие файлы public/data', async () => {
  const asked: string[] = [];
  vi.stubGlobal('fetch', async (url: string) => {
    asked.push(url);
    const rel = url.replace(/^.*?data\//, 'data/');
    const ok = existsSync(new URL(`../../public/${rel}`, import.meta.url));
    return { ok, status: ok ? 200 : 404, json: async () => (rel.endsWith('assets.json') ? { entries: [] } : rel.includes('characters') ? { names: {}, portraits: {} } : {}) };
  });
  const { loadData } = await import('../../src/game/data/loadData');
  await expect(loadData()).resolves.toBeDefined();
  expect(asked.some(u => u.endsWith('rigs.json'))).toBe(true);
  vi.unstubAllGlobals();
});
