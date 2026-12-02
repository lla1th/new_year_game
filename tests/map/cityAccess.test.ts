import { test, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { canOpenMap, districtAccess } from '../../src/game/map/cityAccess';
import { GameStateModel } from '../../src/state/GameStateModel';
import { DISTRICT_ORDER } from '../../src/game/data/types';

const ru: Record<string, string> = JSON.parse(readFileSync(new URL('../../public/data/texts/ru.json', import.meta.url), 'utf8'));
const open = (s: GameStateModel) => { const a = districtAccess(s); return DISTRICT_ORDER.filter(d => a[d].open); };

test('в начале открыт только HOME', () => expect(open(new GameStateModel())).toEqual(['HOME']));

test('после блокнота — Часовня, площадь и ярмарка', () => {
  const s = new GameStateModel(); s.setFlag('HOME_LEFT'); s.setFlag('TOWER_CABINET_OPEN');
  expect(open(s)).toEqual(['HOME', 'CHAPEL', 'SQUARE', 'FAIR']);
});

test('фабрика закрыта с причиной до SLEIGH_MOVED, потом открыта', () => {
  const s = new GameStateModel();
  expect(districtAccess(s).FACTORY).toEqual({ open: false, lockKey: 'map.lock.FACTORY' });
  s.setFlag('SLEIGH_MOVED');
  expect(districtAccess(s).FACTORY).toEqual({ open: true });
});

test('вокзал, лес, пещера — по своим флагам', () => {
  const s = new GameStateModel();
  s.setFlag('FACTORY_DONE'); expect(districtAccess(s).STATION.open).toBe(true);
  s.setFlag('GATES_OPEN'); expect(districtAccess(s).FOREST.open).toBe(true);
  expect(districtAccess(s).CAVE.open).toBe(false);
  s.setFlag('CAVE_FOUND'); expect(districtAccess(s).CAVE.open).toBe(true);
});

const free = { mapUnlocked: true, busy: false, cutscene: false, talking: false, playingAsSpitz: false };
test('карта доступна только когда ничего не идёт и площадь уже открыта', () => {
  expect(canOpenMap(free)).toBe(true);
  for (const k of ['busy', 'cutscene', 'talking', 'playingAsSpitz'] as const) expect(canOpenMap({ ...free, [k]: true }), k).toBe(false);
  expect(canOpenMap({ ...free, mapUnlocked: false })).toBe(false);
});

test('у каждого района есть map.<id> и map.lock.<id>', () => {
  for (const d of DISTRICT_ORDER) {
    expect(ru[`map.${d}`], d).toBeDefined();
    if (d !== 'HOME') expect(ru[`map.lock.${d}`], d).toBeDefined();
  }
});
