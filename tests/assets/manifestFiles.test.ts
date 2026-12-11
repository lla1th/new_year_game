import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { dataPath, isPicture, parseManifest } from '../../src/game/assets/manifest';

/** В сборке картинки грузятся без проверки HEAD-запросом (loadLevelAssets): файл обязан быть на месте. */
const KNOWN_MISSING = new Set(['bg_stub']);   // экран-заглушка района: все районы уже настоящие

describe('файлы манифеста', () => {
  const manifest = parseManifest(JSON.parse(readFileSync(new URL('../../public/data/assets.json', import.meta.url), 'utf8')));
  const file = (p: string) => existsSync(new URL(`../../public/assets/${p}`, import.meta.url));

  test('у каждой картинки есть файл (и JSON у атласа)', () => {
    const missing = manifest.entries
      .filter(e => isPicture(e.kind) && !KNOWN_MISSING.has(e.key))
      .filter(e => !file(e.path) || ((e.kind === 'atlas' || e.kind === 'aseprite') && !file(dataPath(e))))
      .map(e => `${e.key}: ${e.path}`);
    expect(missing).toEqual([]);
  });
});
