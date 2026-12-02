import { test, expect } from 'vitest';
import { ru } from '../levels/harness';
import { LEVELS } from '../../src/game/levels';
import type { ItemId, LevelId, SpeakerId } from '../../src/game/data/types';

/**
 * Главные жители района × предметы, которые по цепочке (спека §2.2) могут лежать в инвентаре, пока район открыт и
 * житель доступен. На каждый «не тот» предмет — личная реплика `react.<speaker>.<ITEM>` или свой `onItem` в скрипте.
 */
const COMMON: ItemId[] = ['ITEM_LOUPE', 'ITEM_COCOA'];
export const EXPECTED_HOLDINGS: { level: LevelId; hotspot: string; speaker: SpeakerId; items: ItemId[] }[] = [
  { level: 'CHAPEL', hotspot: 'snail', speaker: 'snail', items: COMMON },
  { level: 'CHAPEL', hotspot: 'tik', speaker: 'tik', items: COMMON },
  { level: 'CHAPEL', hotspot: 'tak', speaker: 'tak', items: COMMON },
  { level: 'CHAPEL', hotspot: 'pendulum', speaker: 'pendulum', items: COMMON },
  { level: 'SQUARE', hotspot: 'penguin', speaker: 'penguin', items: ['ITEM_LOUPE', 'ITEM_COCOA', 'ITEM_SLEIGH_KEY'] },
  { level: 'SQUARE', hotspot: 'crow', speaker: 'crow', items: ['ITEM_LOUPE', 'ITEM_COCOA', 'ITEM_SLEIGH_KEY'] },
  { level: 'SQUARE', hotspot: 'snowman', speaker: 'snowman', items: ['ITEM_LOUPE', 'ITEM_COCOA', 'ITEM_CORK'] },
  { level: 'FAIR', hotspot: 'nika', speaker: 'nika', items: ['ITEM_LOUPE', 'ITEM_SHOVEL', 'ITEM_BULB'] },
  { level: 'FAIR', hotspot: 'vendor', speaker: 'vendor', items: ['ITEM_LOUPE', 'ITEM_SHOVEL', 'ITEM_HOOK'] },
  { level: 'FAIR', hotspot: 'blesk', speaker: 'ball', items: ['ITEM_LOUPE', 'ITEM_SHOVEL', 'ITEM_HOOK'] },
  { level: 'FACTORY', hotspot: 'konditer', speaker: 'konditer', items: ['ITEM_COCOA', 'ITEM_LOUPE', 'ITEM_VALVE'] },
  { level: 'FACTORY', hotspot: 'pryanya', speaker: 'pryanya', items: ['ITEM_COCOA', 'ITEM_LOUPE', 'ITEM_STORAGE_KEY'] },
  { level: 'FACTORY', hotspot: 'marmeladych', speaker: 'marmeladych', items: ['ITEM_SLEIGH_KEY', 'ITEM_LOUPE', 'ITEM_VALVE'] },
  ...(['samovarova', 'fifa', 'peacock', 'plombir', 'ledenchik'] as const).map(id => ({
    level: 'STATION' as LevelId, hotspot: id, speaker: id as SpeakerId, items: ['ITEM_LOUPE', 'ITEM_COCOA', 'ITEM_TURNSTILE_KEY'] as ItemId[],
  })),
];

function hasOwnReaction(level: LevelId, hotspot: string, item: ItemId): boolean {
  return Object.values(LEVELS[level].screens).some(sc => sc.hotspots.some(h => h.hotspot === hotspot && h.onItem?.[item]));
}

test('у каждого главного жителя есть реакция на каждый предмет, который у Ксюши может быть при нём', () => {
  for (const e of EXPECTED_HOLDINGS) for (const item of e.items) {
    const ok = hasOwnReaction(e.level, e.hotspot, item) || ru[`react.${e.speaker}.${item}`] !== undefined;
    expect(ok, `${e.level}:${e.hotspot} × ${item}`).toBe(true);
  }
});

test('осмотр объектов цепочки подсказывает, что с ними делать', () => {
  expect(ru['fair.shed.inspect']).toMatch(/лопат/);
  expect(ru['factory.vat.inspect']).toMatch(/вентил/);
  expect(ru['station.bin.inspect']).toMatch(/шпиц|лап/i);
  expect(ru['station.turnstile.inspect']).toMatch(/билет/);
  expect(ru['fair.generator.inspect']).toMatch(/лампоч/);
});
