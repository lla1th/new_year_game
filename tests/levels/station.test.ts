import { test, expect } from 'vitest';
import { harness, checkLevelData, readJson } from './harness';
import { FACTORY } from '../../src/game/levels/FACTORY';
import { NavGrid } from '../../src/game/nav/NavGrid';
import { parseTiledMap } from '../../src/game/map/parseTiledMap';
import { STATION } from '../../src/game/levels/STATION';
import { presentCard } from '../../src/puzzles/logic/case';
import { isSpriteShown } from '../../src/game/systems/spriteRules';

const ask = (who: string, flags: string[]) => (id: string, st: import('../../src/state/GameStateModel').GameStateModel) => {
  if (id === `P-ASK-${who.toUpperCase()}`) for (const f of flags) st.setFlag(f as never);
};

test('Лёха даёт билет, который морж принимает до посадки', async () => {
  const factory = harness(FACTORY);
  factory.state.setFlag('FACTORY_DONE');
  await factory.click('lekha');
  expect(factory.log).toContain('say:lekha:factory.lekha.ticket');
  expect(factory.state.hasItem('ITEM_TRAIN_TICKET')).toBe(true);

  const station = harness(STATION);
  await station.click('train_door');
  await station.click('walrus');
  expect(station.screen).toBe('platform');
  expect(station.state.hasFlag('STATION_TURNSTILE_OPEN')).toBe(false);

  station.state.addItem('ITEM_TRAIN_TICKET');
  await station.use('walrus', 'ITEM_TRAIN_TICKET');
  expect(station.state.hasFlag('STATION_TURNSTILE_OPEN')).toBe(true);
  expect(station.state.hasItem('ITEM_TRAIN_TICKET')).toBe(false);
  await station.click('train_door');
  expect(station.screen).toBe('corridor');
});

test('ящики и турникет перекрывают все маршруты к вагону до проверки билета', () => {
  const map = parseTiledMap(readJson(STATION.screens.platform.map));
  const destination = map.points.spawn_from_corridor;
  expect(map.blockersUntil).toBe('STATION_TURNSTILE_OPEN');
  expect(new NavGrid(map.walkable, [...map.blockers, ...map.closedBlockers!], 16, map.widthPx).findPath(map.points.spawn, destination)).toEqual([]);
  expect(new NavGrid(map.walkable, map.blockers, 16, map.widthPx).findPath(map.points.spawn, destination).at(-1)).toEqual(destination);
});

test('шпиц сам находит хот-дог при первом выходе из поезда во время расследования', async () => {
  const h = harness(STATION);
  await h.click('bin');
  expect(h.state.hasClue('CLUE_HOTDOG')).toBe(false);
  h.state.setFlag('STATION_TURNSTILE_OPEN');
  h.state.setFlag('EXPRESS_ENTERED');
  h.setScreen('corridor');
  await h.click('to_platform');
  expect(h.log).toContain('anim:station_spitz_hotdog');
  expect(h.state.hasClue('CLUE_HOTDOG')).toBe(true);
  h.setScreen('corridor');
  await h.click('to_platform');
  await h.click('bin');
  expect(h.log.filter(line => line === 'anim:station_spitz_hotdog')).toHaveLength(1);
});

test('первая посадка ведёт к Брюзгину в купе, доску представляют при первом визите в ресторан', async () => {
  const h = harness(STATION);
  await h.enter('corridor');
  expect(h.log).toEqual([
    'anim:express_corridor_alarm',
    'goto:STATION:compartment',
  ]);
  expect(h.screen).toBe('compartment');
  expect(h.state.hasFlag('EXPRESS_ENTERED')).toBe(false);

  await h.enter();
  expect(h.log.slice(-2)).toEqual(['anim:express_compartment_intro', 'checkpoint']);
  expect(h.state.hasFlag('EXPRESS_ENTERED')).toBe(true);

  h.log.length = 0;
  await h.enter('corridor');
  await h.click('to_dining');
  await h.enter();
  expect(h.log).toEqual(['goto:STATION:dining', 'dialog:express_dining_briefing', 'checkpoint']);
  await h.enter();
  expect(h.log.filter(line => line === 'dialog:express_dining_briefing')).toHaveLength(1);
});

test('кетчуп — только когда есть хот-дог', async () => {
  const h = harness(STATION); await h.enter('compartment');
  await h.click('stain');
  expect(h.state.hasClue('CLUE_KETCHUP')).toBe(false);
  h.state.addClue('CLUE_HOTDOG');
  await h.click('stain');
  expect(h.state.hasClue('CLUE_KETCHUP')).toBe(true);
});

test('лупа на Брюзгине находит обе улики при одном внимательном осмотре', async () => {
  const h = harness(STATION); await h.enter('compartment');
  await h.use('bryuzgin', 'ITEM_LOUPE');
  expect(h.state.hasClue('CLUE_SNOWFLAKE')).toBe(true);
  expect(h.state.hasClue('CLUE_EARPLUGS')).toBe(true);
  await h.use('bryuzgin', 'ITEM_LOUPE');
  expect(h.log).toContain('say:ksyusha:express.loupe.nothing');
});

test('допрос: первый раз отнекивается, потом экран; Фифа после признания показывает часы', async () => {
  const h = harness(STATION, { onPuzzle: ask('fifa', ['EXP_FIFA_CONFESSED']) }); await h.enter('dining');
  await h.use('fifa', 'ITEM_LOUPE');
  expect(h.state.hasClue('CLUE_WATCH_HAT')).toBe(true);
  await h.click('fifa');
  expect(h.log).toContain('dialog:express_ask_fifa');
  expect(h.log).toContain('puzzle:P-ASK-FIFA');
  expect(h.state.hasClue('CLUE_WATCH_STOPPED')).toBe(true);
  await h.click('fifa');
  expect(h.log.filter(l => l === 'dialog:express_ask_fifa')).toHaveLength(1);
  expect(presentCard(h.state, 'fifa', 'CLUE_WATCH_STOPPED')).toBe('clear');
});

test('Пломбир при первом допросе даёт свидетельство против Белопера', async () => {
  const h = harness(STATION); await h.enter('dining');
  await h.click('plombir');
  expect(h.state.hasClue('CLUE_PEACOCK_CRY')).toBe(true);
});

test('верный вердикт: перенос и оттаивание Брюзгина в ресторане, У5 и звезда', async () => {
  const h = harness(STATION); await h.enter('dining');
  h.state.addItem('ITEM_COCOA');
  await h.click('board');
  expect(h.screen).toBe('dining');
  expect(h.log).toContain('puzzle:P-VERDICT');
  for (const d of ['express_verdict', 'express_gifts', 'express_thaw', 'express_fifa_sorry']) expect(h.log).toContain(`dialog:${d}`);
  expect(h.log.indexOf('anim:express_move_bryuzgin')).toBeLessThan(h.log.indexOf('anim:express_thaw_staging'));
  expect(h.state.hasFlag('EXPRESS_BODY_MOVED')).toBe(true);
  expect(h.state.hasFlag('EXPRESS_SOLVED')).toBe(true);
  expect(h.state.hasFlag('EXPRESS_BRYUZGIN_THAWED')).toBe(true);
  expect(h.state.hasClue('CLUE_TWO_SPIRITS')).toBe(true);
  expect(h.state.hasItem('ITEM_STAR')).toBe(true);
  expect(h.state.hasItem('ITEM_COCOA')).toBe(true);
  await h.click('bryuzgin_thawed');
  expect(h.log).toContain('say:bryuzgin:express.bryuzgin.thawed');
  await h.click('board');
  expect(h.log.filter(l => l === 'puzzle:P-VERDICT')).toHaveLength(1);
});

test('старое сохранение после вердикта в купе продолжает финал в ресторане без термоса', async () => {
  const h = harness(STATION);
  h.state.setFlag('EXPRESS_VERDICT');
  await h.enter('compartment');
  expect(h.screen).toBe('dining');
  await h.enter();
  expect(h.log).toContain('say:ksyusha:express.gifts.tea');
  expect(h.log).toContain('anim:express_fifa_apology');
  expect(h.state.hasFlag('EXPRESS_SOLVED')).toBe(true);
  expect(h.state.itemCount('ITEM_STAR')).toBe(1);
  await h.enter();
  expect(h.state.itemCount('ITEM_STAR')).toBe(1);
  await h.click('to_corridor');
  expect(h.screen).toBe('corridor');
});

test('Брюзгин лежит в купе до вердикта, затем на тележке и на стуле в ресторане', async () => {
  const h = harness(STATION);
  const compartment = parseTiledMap(readJson(STATION.screens.compartment.map));
  const dining = parseTiledMap(readJson(STATION.screens.dining.map));
  const visible = (map: typeof dining, name: string) => isSpriteShown(map.sprites.find(sprite => sprite.name === name)!, flag => h.state.hasFlag(flag));
  expect(visible(compartment, 'bryuzgin')).toBe(true);
  expect(visible(dining, 'bryuzgin_carried')).toBe(false);
  expect(visible(dining, 'bryuzgin_thawed')).toBe(false);

  h.state.setFlag('EXPRESS_VERDICT');
  h.state.setFlag('EXPRESS_BODY_MOVED');
  expect(visible(compartment, 'bryuzgin')).toBe(false);
  expect(visible(dining, 'bryuzgin_carried')).toBe(true);
  expect(visible(dining, 'bryuzgin_thawed')).toBe(false);
  await h.enter('dining');
  expect(h.log).not.toContain('anim:express_move_bryuzgin');
  expect(visible(dining, 'bryuzgin_carried')).toBe(false);
  expect(visible(dining, 'bryuzgin_thawed')).toBe(true);
});

test('завершённое старое сохранение рассаживает гостей в ресторане без повторной развязки', async () => {
  const h = harness(STATION);
  h.state.setFlag('EXPRESS_VERDICT');
  h.state.setFlag('EXPRESS_BRYUZGIN_THAWED');
  h.state.setFlag('EXPRESS_SOLVED');
  await h.enter('dining');
  expect(h.state.hasFlag('EXPRESS_BODY_MOVED')).toBe(true);
  expect(h.log).toEqual(['checkpoint']);
});

test('неверный вердикт не продвигает сюжет', async () => {
  const h = harness(STATION, { puzzles: { 'P-VERDICT': false } }); await h.enter('dining');
  await h.click('board');
  expect(h.state.hasFlag('EXPRESS_SOLVED')).toBe(false);
  expect(h.state.hasItem('ITEM_STAR')).toBe(false);
});

test('тексты, хотспоты, точки экспресса согласованы', () => checkLevelData(STATION, expect));
