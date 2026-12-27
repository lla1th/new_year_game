import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, test } from 'vitest';
import { animConfigs } from '../../src/game/assets/anims';
import { npcAnimKey } from '../../src/game/systems/npcAnim';
import { LEVELS } from '../../src/game/levels';
import { DISTRICT_ORDER } from '../../src/game/data/types';
import { assetsForLevel, audioUrls, dataPath, isPicture, parseManifest } from '../../src/game/assets/manifest';

/** В сборке картинки грузятся без проверки HEAD-запросом (loadLevelAssets): файл обязан быть на месте. */
describe('файлы манифеста', () => {
  const manifest = parseManifest(JSON.parse(readFileSync(new URL('../../public/data/assets.json', import.meta.url), 'utf8')));
  const file = (p: string) => existsSync(new URL(`../../public/assets/${p}`, import.meta.url));

  test('Белопер отдыхает между глотками, сохраняя скорость жеста и речи', () => {
    const animations = manifest.entries.flatMap(animConfigs);
    const tea = animations.find(a => a.key === 'beloper_tea_idle_loop')!;
    expect(tea.frames.map(f => f.frame)).toEqual([0, 1, 2, 3, 4, 5, 6, 7]);
    expect(tea.frameRate).toBe(6);
    expect(tea.frames[0].duration).toBeGreaterThanOrEqual(2000);
    expect(tea.frames.slice(1).every(f => f.duration === undefined)).toBe(true);
    const talk = animations.find(a => a.key === 'beloper_tea_talk_loop')!;
    expect(talk.frames.every(f => f.duration === undefined)).toBe(true);
  });

  test('фоны, смена освещения и все состояния спрайтов доступны при прямом входе в район', () => {
    const missing: string[] = [];
    for (const level of DISTRICT_ORDER) {
      const assets = assetsForLevel(manifest, level).filter(e => isPicture(e.kind));
      const loaded = new Set(assets.map(e => e.key));
      const animations = new Set(assets.flatMap(animConfigs).map(a => a.key));
      for (const [screen, script] of Object.entries(LEVELS[level].screens)) {
        const map = script.mapData;
        if (!map) throw new Error(`Нет встроенной карты ${level}.${screen}`);
        // Как в LevelScene.buildScene: покадровая анимация заменяет статическую текстуру.
        for (const sprite of map.sprites) {
          if (sprite.anim && !animations.has(npcAnimKey(sprite, 'idle'))) missing.push(`${level}.${screen}: ${sprite.anim} idle`);
        }
        const textures = [map.background, map.backgroundIf?.key,
          ...map.sprites.flatMap(sprite => [
            animations.has(npcAnimKey(sprite, 'idle')) ? undefined : sprite.texture, sprite.thawedTexture,
          ])];
        for (const key of new Set(textures)) {
          if (key && !loaded.has(key)) missing.push(`${level}.${screen}: ${key}`);
        }
      }
    }
    expect(missing).toEqual([]);
  });

  test('каждый звук доступен в обоих форматах для браузеров', () => {
    const missing = manifest.entries.filter(e => e.kind === 'audio')
      .flatMap(e => audioUrls(e.path)).filter(path => !file(path));
    expect(missing).toEqual([]);
  });

  test('у каждой картинки есть файл (и JSON у атласа)', () => {
    const missing = manifest.entries
      .filter(e => isPicture(e.kind))
      .filter(e => !file(e.path) || ((e.kind === 'atlas' || e.kind === 'aseprite') && !file(dataPath(e))))
      .map(e => `${e.key}: ${e.path}`);
    expect(missing).toEqual([]);
  });
});
