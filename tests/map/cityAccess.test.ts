import { test, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { LEVELS } from '../../src/game/levels';
import { canOpenMap, districtAccess, discovered, SHORTCUTS, travelStatus } from '../../src/game/map/cityAccess';
import { GameStateModel } from '../../src/state/GameStateModel';
import { DISTRICT_ORDER } from '../../src/game/data/types';

const ru: Record<string, string> = JSON.parse(readFileSync(new URL('../../public/data/texts/ru.json', import.meta.url), 'utf8'));
const open = (s: GameStateModel) => { const a = districtAccess(s); return DISTRICT_ORDER.filter(d => a[d].open); };

test('в начале открыт только HOME', () => expect(open(new GameStateModel())).toEqual(['HOME']));

test('с открытой площади доступны ярмарка и вокзал, даже пока нет билета', () => {
  const s = new GameStateModel(); s.setFlag('HOME_LEFT'); s.setFlag('TOWER_CABINET_OPEN');
  expect(open(s)).toEqual(['HOME', 'CHAPEL', 'SQUARE', 'FAIR', 'STATION']);
});

test('фабрика закрыта с причиной до SLEIGH_MOVED, потом открыта', () => {
  const s = new GameStateModel();
  expect(districtAccess(s).FACTORY).toEqual({ open: false, lockKey: 'map.lock.FACTORY' });
  s.setFlag('SLEIGH_MOVED');
  expect(districtAccess(s).FACTORY).toEqual({ open: true });
});

test('лес и пещера открываются по своим флагам', () => {
  const s = new GameStateModel();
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

test('разрешение на вход не открывает метку без визита, история сохраняется и сбрасывается', () => {
  const s = new GameStateModel();
  s.setFlag('TOWER_CABINET_OPEN');
  expect(travelStatus(s, 'FAIR')).toBe('hidden');
  s.visitedScreens.push('FAIR.entrance');
  expect(travelStatus(s, 'FAIR')).toBe('open');
  expect(travelStatus(s, 'FAIR', 'backyard')).toBe('hidden');
  s.visitedScreens.push('FAIR.backyard');
  const save = s.toSaveData();
  s.reset();
  expect(discovered(s, 'FAIR')).toBe(false);
  s.loadFrom(save);
  expect(travelStatus(s, 'FAIR', 'backyard')).toBe('open');
  expect(travelStatus(s, 'HOME', 'party')).toBe('hidden');
});

test('старое сохранение восстанавливает известные места без подсказки про пещеру', () => {
  const s = new GameStateModel();
  s.setFlag('SQUARE_REACHED');
  s.setFlag('CAVE_FOUND');
  s.loadFrom({ ...s.toSaveData(), visitedScreens: undefined });
  expect(discovered(s, 'CHAPEL')).toBe(true);
  expect(discovered(s, 'FOREST')).toBe(true);
  expect(discovered(s, 'CAVE')).toBe(false);
});

test('карта не обходит замки и обязательную работу в цехе', () => {
  const s = new GameStateModel();
  s.levelId = 'FACTORY';
  s.screenId = 'hall';
  s.visitedScreens = ['FACTORY.hall', 'FACTORY.storage', 'HOME.apartment', 'STATION.fifa', 'SQUARE.sleigh'];
  s.setFlag('SLEIGH_MOVED');
  s.setFlag('TOWER_CABINET_OPEN');
  s.setFlag('FACTORY_INTRO');
  expect(travelStatus(s, 'HOME')).toBe('held');
  expect(travelStatus(s, 'FACTORY')).toBe('held');
  expect(travelStatus(s, 'FACTORY', 'storage')).toBe('hidden');
  s.setFlag('FACTORY_STORAGE_OPEN');
  expect(travelStatus(s, 'FACTORY', 'storage')).toBe('open');
  s.setFlag('FACTORY_RECONCILED');
  expect(travelStatus(s, 'SQUARE', 'sleigh')).toBe('hidden');
  s.setFlag('FACTORY_DONE');
  s.setFlag('STATION_TURNSTILE_OPEN');
  expect(travelStatus(s, 'STATION', 'fifa')).toBe('hidden');
  s.setFlag('EXP_DOOR_FIFA');
  expect(travelStatus(s, 'STATION', 'fifa')).toBe('open');
});

test('все дополнительные адреса имеют экран и подпись', () => {
  for (const level of DISTRICT_ORDER) for (const screen of SHORTCUTS[level]) {
    expect(LEVELS[level].screens[screen]).toBeDefined();
    expect(ru[`map.${level}.${screen}`]).toBeTruthy();
  }
});
