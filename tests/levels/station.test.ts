import { test, expect } from 'vitest';
import { harness, checkLevelData, readJson } from './harness';
import { FACTORY } from '../../src/game/levels/FACTORY';
import { NavGrid } from '../../src/game/nav/NavGrid';
import { parseTiledMap } from '../../src/game/map/parseTiledMap';
import { STATION } from '../../src/game/levels/STATION';
import { CASE_CLUES, CONNECTIONS, findConnection, isCaseProven } from '../../src/puzzles/logic/expressBoard';
import { GameStateModel } from '../../src/state/GameStateModel';
import { isSpriteShown } from '../../src/game/systems/spriteRules';

test('Кондитер восстанавливает билет для старого сохранения; морж принимает его до посадки', async () => {
  const factory = harness(FACTORY);
  factory.state.setFlag('FACTORY_RECONCILED');
  factory.state.setFlag('FACTORY_DONE');
  await factory.click('konditer_calm');
  expect(factory.log).toContain('say:konditer:factory.konditer.ticket');
  expect(factory.state.hasItem('ITEM_TRAIN_TICKET')).toBe(true);
  await factory.click('konditer_calm');
  expect(factory.state.itemCount('ITEM_TRAIN_TICKET')).toBe(1);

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

test('Лёха встречает Ксюшу после первого осмотра Брюзгина, а записка Самоваровой остаётся в деле', async () => {
  const h = harness(STATION);
  await h.enter('corridor');
  expect(h.log).toEqual(['anim:express_front_labels', 'anim:express_corridor_alarm', 'goto:STATION:compartment']);
  await h.enter();
  expect(h.log).toContain('anim:express_compartment_intro');
  expect(h.state.hasClue('CLUE_STAIN')).toBe(true);
  await h.click('to_corridor');
  await h.click('to_dining');
  expect(h.screen).toBe('corridor_rear');
  await h.click('to_dining');
  expect(h.screen).toBe('dining');
  await h.enter();
  await h.enter();
  expect(h.log.filter(line => line === 'dialog:express_lekha_briefing')).toHaveLength(1);
  expect(h.state.hasClue('CLUE_CRY_STATEMENT')).toBe(true);
});

test('предметы во всех пяти личных купе дают улики с репликами только один раз', async () => {
  const h = harness(STATION);
  const cabins = [
    ['corridor', 'door_left', 'samovarova', 'order_drawer', 'CLUE_SALT'],
    ['corridor', 'door_third', 'fifa', 'hat', 'CLUE_WATCH_HAT'],
    ['corridor_rear', 'door_peacock', 'peacock', 'music_stand', 'CLUE_PEACOCK_PROGRAM'],
    ['corridor_rear', 'door_plombir', 'plombir', 'sandals', 'CLUE_SANDAL'],
    ['corridor_rear', 'door_ledenchik', 'ledenchik', 'wrapper', 'CLUE_WRAPPER'],
  ] as const;
  for (const [corridor, door, room, object, clue] of cabins) {
    h.setScreen(corridor);
    await h.click(door);
    expect(h.screen).toBe(room);
    await h.click(object);
    await h.click(object);
    expect(h.state.hasClue(clue)).toBe(true);
    expect(h.log.filter(line => line === `say:ksyusha:express.find.${clue}`)).toHaveLength(1);
    await h.click('to_corridor');
    expect(h.screen).toBe(corridor);
  }
});

test('лупа исследует упаковку берушей и другие предметы, персонажи дают только показания', async () => {
  const h = harness(STATION); await h.enter('compartment');
  await h.use('bryuzgin', 'ITEM_LOUPE');
  expect(h.state.hasClue('CLUE_EARPLUGS')).toBe(false);
  await h.use('earplug_packet', 'ITEM_LOUPE');
  expect(h.state.hasClue('CLUE_EARPLUGS')).toBe(true);
  await h.enter('dining');
  await h.use('fifa', 'ITEM_LOUPE');
  expect(h.state.hasClue('CLUE_WATCH_HAT')).toBe(false);
  await h.click('fifa');
  expect(h.log).toContain('puzzle:P-ASK-FIFA');
});

test('доска проверяет пары в обоих направлениях, меняет хронологию и требует восемь нитей', () => {
  const state = new GameStateModel();
  for (const clue of ['CLUE_STAIN', 'CLUE_HOTDOG', 'CLUE_TEA'] as const) state.addClue(clue);
  expect(findConnection(state, 'CLUE_STAIN', 'CLUE_HOTDOG')).toBeUndefined();
  expect(findConnection(state, 'CLUE_TEA', 'TIME_STOPPED')).toBeUndefined();
  for (const clue of CASE_CLUES) state.addClue(clue);
  expect(findConnection(state, 'CLUE_SALT', 'CLUE_STAIN')).toBeUndefined();
  for (const edge of CONNECTIONS) {
    const [from, to] = edge.pair;
    expect(findConnection(state, to, from)).toBe(edge);
    expect(isCaseProven(state)).toBe(false);
    state.setFlag(edge.flag);
  }
  expect(isCaseProven(state)).toBe(true);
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
  expect(h.log.indexOf('dialog:express_fifa_sorry')).toBeLessThan(h.log.indexOf('say:lekha:express.lekha.award'));
  expect(h.log).toContain('anim:express_lekha_award');
  expect(h.state.hasItem('ITEM_COCOA')).toBe(true);
  await h.click('bryuzgin_thawed');
  expect(h.log).toContain('say:bryuzgin:express.bryuzgin.thawed');
  await h.click('board');
  expect(h.log.filter(l => l === 'puzzle:P-VERDICT')).toHaveLength(2);
  expect(h.state.itemCount('ITEM_STAR')).toBe(1);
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
  expect(h.screen).toBe('corridor_rear');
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
