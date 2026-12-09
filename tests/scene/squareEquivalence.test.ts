import { expect, test } from 'vitest';
import { readJson } from '../levels/harness';
import { parseTiledMap } from '../../src/game/map/parseTiledMap';
import { compileScreen } from '../../src/game/scene/compile';
import squareScreen from '../../src/scenes/square/square';
import { hitTestHotspots } from '../../src/game/systems/hotspots';

const old = parseTiledMap(readJson('assets/maps/square.json'));
const { map } = compileScreen(squareScreen);
const byId = <T extends { id: string }>(l: T[]) => [...l].sort((a, b) => a.id.localeCompare(b.id));

test('карта площади нового формата совпадает с square.json', () => {
  expect({ ...map, hotspots: byId(map.hotspots) }).toEqual({ ...old, hotspots: byId(old.hotspots) });
});

test('спрайты идут в прежнем порядке (имена для катсцен)', () => {
  expect(map.sprites.map(s => s.name)).toEqual(old.sprites.map(s => s.name));
});

test('клик в любой точке экрана попадает в ту же зону, что раньше', () => {
  for (const flags of [new Set<string>(), new Set(['MIDNIGHT', 'FACTORY_DONE'])]) {
    const has = (f: string) => flags.has(f);
    for (let x = 0; x < 4320; x += 10) {
      for (let y = 0; y < 1080; y += 10) {
        const a = hitTestHotspots(map.hotspots, { x, y }, has)?.id ?? null;
        const b = hitTestHotspots(old.hotspots, { x, y }, has)?.id ?? null;
        if (a !== b) throw new Error(`(${x}, ${y}): ${a} вместо ${b}`);
      }
    }
  }
});
