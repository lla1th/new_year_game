import { TOPICS } from '../../src/puzzles/logic/case';
import { test, expect } from 'vitest';
import { harness, checkLevelData, readJson, ru } from './harness';
import { FACTORY } from '../../src/game/levels/FACTORY';
import { NavGrid } from '../../src/game/nav/NavGrid';
import { screenMap } from '../../src/game/script/screenMap';
import { STATION } from '../../src/game/levels/STATION';
import { CASE_CLUES, CONNECTIONS, findConnection, isCaseProven, VERSIONS } from '../../src/puzzles/logic/expressBoard';
import { GOALS } from '../../src/game/levels/goals';
import { GameStateModel } from '../../src/state/GameStateModel';
import { isSpriteShown } from '../../src/game/systems/spriteRules';
import { hitTestHotspots } from '../../src/game/systems/hotspots';

test('выводы о времени, холоде и одиночестве не требуют необязательного футляра или будущих реплик', () => {
  const state = new GameStateModel();
  state.addClue('CLUE_WATCH_HAT');
  state.addClue('CLUE_STATION_TIME');
  expect(findConnection(state, 'CLUE_WATCH_HAT', 'CLUE_STATION_TIME')?.flag).toBe('EXPRESS_LINK_TIME');
  expect(ru['clue.CLUE_WATCH_STOPPED.text']).not.toMatch(/футляр/i);
  expect(ru['express.link.time.result']).toContain('23:59');
  for (const step of ['frozen', 'alone']) {
    expect(ru[`express.link.${step}.result`]).not.toMatch(/23:59|шалост|пакост/i);
  }
  expect(ru['express_verdict.frozen']).toContain('23:59');
});

test('разговоры указывают путь на перрон и от списка пассажиров к блюдцу', () => {
  expect(ru['express.dining.rule.1']).toMatch(/перрон/i);
  expect(ru['station.passenger_list.taken']).toMatch(/Самоваров/);
  expect(ru['station.passenger_list.taken']).toMatch(/паром/i);
  expect(ru['express_gromov_told.6']).toMatch(/блюдц/i);
  expect(ru['express_gromov_told.6']).toMatch(/Фиф/);
  expect(ru['express_gromov_trade.4']).toMatch(/Леденчик/);
});

test('Лёха учитывает, успела ли Ксюша повесить звезду', async () => {
  const h = harness(STATION);
  h.setScreen('dining');
  h.state.setFlag('EXPRESS_SOLVED');
  await h.click('lekha');
  expect(h.log.at(-1)).toBe('say:lekha:express.lekha.return_star');
  h.state.setFlag('SQUARE_STAR_LIT');
  await h.click('lekha');
  expect(h.log.at(-1)).toBe('say:lekha:express.lekha.star_lit');
});

test('Кондитер восстанавливает билет для старого сохранения; морж принимает его до посадки', async () => {
  const factory = harness(FACTORY);
  factory.setScreen('hall');
  factory.state.setFlag('FACTORY_RECONCILED');
  factory.state.setFlag('FACTORY_DONE');
  await factory.click('konditer_calm');
  expect(factory.log).toContain('say:konditer:factory.konditer.ticket');
  expect(factory.state.hasItem('ITEM_TRAIN_TICKET')).toBe(true);
  await factory.click('konditer_calm');
  expect(factory.state.itemCount('ITEM_TRAIN_TICKET')).toBe(1);

  const station = harness(STATION);
  for (const id of ['guarded_platform', 'turnstile', 'walrus']) {
    await station.click(id);
    expect(station.log.at(-1)).toBe('say:walrus:station.walrus.ask');
  }
  expect(station.screen).toBe('platform');
  expect(station.state.hasFlag('STATION_TURNSTILE_OPEN')).toBe(false);

  station.state.addItem('ITEM_TRAIN_TICKET');
  await station.use('walrus', 'ITEM_TRAIN_TICKET');
  expect(station.state.hasFlag('STATION_TURNSTILE_OPEN')).toBe(true);
  expect(station.state.hasItem('ITEM_TRAIN_TICKET')).toBe(false);
  await station.click('train_door');
  expect(station.screen).toBe('corridor');
});

test('ограждение оставляет проход к вагону только через открытый турникет', () => {
  const map = screenMap(STATION.screens.platform, readJson);
  const destination = map.points.spawn_from_corridor;
  expect(map.blockersUntil).toBe('STATION_TURNSTILE_OPEN');
  const closedGrid = new NavGrid(map.walkable, [...map.blockers, ...map.closedBlockers!], 16, map.widthPx);
  expect(closedGrid.findPath(map.points.spawn, destination)).toEqual([]);
  const door = { x: 2440, y: 545 };
  const guard = hitTestHotspots(map.hotspots, door, () => false);
  expect(guard?.id).toBe('guarded_platform');
  expect(closedGrid.findPath(map.points.spawn, guard!.approach).at(-1)).toEqual(guard!.approach);
  expect(hitTestHotspots(map.hotspots, door, () => true)?.id).toBe('train_door');
  const openPlatform = new NavGrid(map.walkable, map.blockers, 16, map.widthPx);
  const binApproach = map.hotspots.find(hotspot => hotspot.id === 'bin')!.approach;
  // Не пиксели, а смысл: у ограждения есть проход, и он только в открытом состоянии.
  const gap = Array.from({ length: 70 }, (_, i) => 16 + i * 16).filter(y => openPlatform.isWalkable({ x: 792, y }));
  expect(gap.length).toBeGreaterThan(0);
  expect(gap.some(y => !closedGrid.isWalkable({ x: 792, y }))).toBe(true);
  expect(openPlatform.findPath(map.points.spawn, destination).at(-1)).toEqual(destination);
  expect(openPlatform.findPath(map.points.spawn, binApproach).at(-1)).toEqual(binApproach);
});

test('урна даёт улику до посадки и при возврате из поезда одним и тем же действием', async () => {
  const early = harness(STATION);
  early.state.setFlag('STATION_TURNSTILE_OPEN');
  await early.click('bin');
  expect(early.state.hasClue('CLUE_HOTDOG')).toBe(true);

  const h = harness(STATION);
  h.state.setFlag('STATION_TURNSTILE_OPEN');
  h.state.setFlag('EXPRESS_ENTERED');
  h.setScreen('corridor');
  await h.click('to_platform');
  expect(h.state.hasClue('CLUE_HOTDOG')).toBe(false);
  await h.click('bin');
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
  expect(h.screen).toBe('dining');
  await h.enter();
  await h.enter();
  expect(h.log.filter(line => line === 'dialog:express_dining_board')).toHaveLength(1);
  expect(h.state.hasClue('CLUE_CRY_STATEMENT')).toBe(true);
});

test('экспресс соединяет оба коридора через вагон-ресторан', async () => {
  const h = harness(STATION);
  h.state.setFlag('EXPRESS_ENTERED');
  h.setScreen('corridor');

  await h.click('to_dining');
  expect(h.screen).toBe('dining');
  await h.click('to_corridor_rear');
  expect(h.screen).toBe('corridor_rear');
  await h.click('to_dining');
  expect(h.screen).toBe('dining');
  await h.click('to_corridor');
  expect(h.screen).toBe('corridor');
});

test('предметы во всех пяти личных купе дают улики с репликами только один раз', async () => {
  const h = harness(STATION);
  for (const door of ['EXP_DOOR_PEACOCK', 'EXP_DOOR_PLOMBIR', 'EXP_DOOR_FIFA'] as const) h.state.setFlag(door);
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
  await h.inspect('bryuzgin');
  expect(h.state.hasClue('CLUE_EARPLUGS')).toBe(false);
  await h.enter('peacock');
  await h.inspect('earplug_packet');
  expect(h.state.hasClue('CLUE_EARPLUGS')).toBe(true);
  await h.enter('dining');
  await h.inspect('fifa');
  expect(h.state.hasClue('CLUE_WATCH_HAT')).toBe(false);
  h.state.setFlag('EXP_GOSSIP_TAIL');
  await h.click('fifa');
  expect(h.log).toContain('puzzle:P-ASK-FIFA');
});

test('находки Брюзгина доступны по всему поезду и точки осмотра достижимы', async () => {
  const h = harness(STATION);
  h.state.setFlag('EXPRESS_ENTERED');
  const placements = [
    ['compartment', 'tea', 'CLUE_TEA'],
    ['compartment', 'pillow', 'CLUE_CRACKER'],
    ['samovarova', 'saucer', 'CLUE_TEA_ORDER'],
    ['fifa', 'watch_case', 'CLUE_WATCH_CASE'],
    ['peacock', 'earplug_packet', 'CLUE_EARPLUGS'],
    ['plombir', 'slippers', 'CLUE_SLIPPERS'],
    ['dining', 'napkin', 'CLUE_NAPKIN'],
    ['dining', 'dinner_ticket', 'CLUE_DINNER_TICKET'],
  ] as const;
  for (const [screen, id, clue] of placements) {
    const map = screenMap(STATION.screens[screen], readJson);
    const hotspot = map.hotspots.find(spot => spot.id === id);
    expect(hotspot, `${screen}:${id}`).toBeDefined();
    const path = new NavGrid(map.walkable, map.blockers, 16, map.widthPx);
    expect(path.findPath(map.points.spawn, hotspot!.approach).at(-1)).toEqual(hotspot!.approach);
    h.setScreen(screen);
    await h.click(id);
    expect(h.state.hasClue(clue)).toBe(true);
  }
  const compartment = screenMap(STATION.screens.compartment, readJson);
  expect(compartment.hotspots.map(({ id }) => id).sort()).toEqual(['bryuzgin', 'pillow', 'stain', 'tea', 'to_corridor']);
});

test('доска принимает нить только с находками и показаниями с обеих сторон', () => {
  const state = new GameStateModel();
  for (const clue of ['CLUE_STAIN', 'CLUE_HOTDOG', 'CLUE_TEA'] as const) state.addClue(clue);
  expect(findConnection(state, 'CLUE_STAIN', 'CLUE_HOTDOG')).toBeUndefined();
  for (const clue of CASE_CLUES) state.addClue(clue);
  expect(findConnection(state, 'POUR', 'CLUE_TEA')).toBeUndefined();
  for (const topic of TOPICS) state.setFlag(topic.flag);
  expect(findConnection(state, 'CLUE_SALT', 'CLUE_STAIN')).toBeUndefined();
  for (const edge of [...CONNECTIONS, ...VERSIONS]) {
    const [from, to] = edge.pair;
    expect(findConnection(state, to, from)).toBe(edge);
  }
  // Версии против пассажиров вердикт не приближают, а каждая нить цепочки нужна.
  for (const { flag } of VERSIONS) state.setFlag(flag);
  state.setFlag('EXPRESS_VISITS_DONE');
  for (const { flag } of CONNECTIONS) {
    expect(isCaseProven(state)).toBe(false);
    state.setFlag(flag);
  }
  expect(isCaseProven(state)).toBe(true);
});

test('иней на Брюзгине находится только после признания Фифы', async () => {
  const h = harness(STATION);
  h.state.setFlag('EXPRESS_ENTERED');
  h.setScreen('compartment');
  const { hotspots } = screenMap(STATION.screens.compartment, readJson);
  const target = (x: number, y: number) => hitTestHotspots(hotspots, { x, y }, flag => h.state.hasFlag(flag))?.id;
  expect(target(1640, 550)).toBeUndefined();
  expect(target(1524, 525)).toBeUndefined();
  expect(h.state.hasClue('CLUE_SNOWFLAKE')).toBe(false);
  h.state.setFlag('EXP_FIFA_CONFESSED');
  expect(target(1640, 550)).toBe('bryuzgin');
  expect(target(1524, 525)).toBe('stain');
  await h.click('bryuzgin');
  expect(h.state.hasClue('CLUE_SNOWFLAKE')).toBe(true);
  h.state.setFlag('EXPRESS_VERDICT');
  expect(target(1640, 550)).toBeUndefined();
  expect(target(1524, 525)).toBeUndefined();
});

test('нажатие на уже найденное пятно тоже осматривает Брюзгина', async () => {
  const h = harness(STATION);
  h.setScreen('compartment');
  h.state.setFlag('EXPRESS_ENTERED');
  h.state.addClue('CLUE_STAIN');
  h.state.setFlag('EXP_FIFA_CONFESSED');
  await h.click('stain');
  expect(h.state.hasClue('CLUE_SNOWFLAKE')).toBe(true);
  await h.inspect('stain');
  expect(h.log.at(-1)).toBe('say:ksyusha:express.find.CLUE_SNOWFLAKE');
});

test('коробка Фифы светится и запоминается один раз, но открыть её нельзя', async () => {
  const h = harness(STATION);
  await h.enter('fifa');
  expect(h.log).toContain('anim:express_hatbox_glow');
  await h.click('hatbox');
  await h.click('hatbox');
  expect(h.state.hasClue('CLUE_HATBOX')).toBe(true);
  expect(h.log.at(-1)).toBe('say:ksyusha:station.hatbox.again');
  h.state.setFlag('EXPRESS_FIFA_STOOD');
  h.state.setFlag('EXPRESS_SOLVED');
  const length = h.log.length;
  await h.enter('fifa');
  expect(h.log.slice(length)).toEqual([]);
  await h.click('hatbox');
  expect(h.log.at(-1)).toBe('say:ksyusha:station.hatbox.empty');
});

test('без волоса со стремянки Ксюша вспоминает о коробке, и Фифа отдаёт звезду', async () => {
  const h = harness(STATION);
  h.setScreen('dining');
  h.state.setFlag('EXPRESS_VERDICT');
  h.state.setFlag('EXPRESS_BRYUZGIN_THAWED');
  h.state.addClue('CLUE_HATBOX');
  await h.click('fifa_finale');
  expect(h.log).toContain('say:ksyusha:express.fifa.ask_star_box');
  expect(h.log).toContain('dialog:express_fifa_sorry_plain');
  expect(h.state.itemCount('ITEM_STAR')).toBe(1);
});

test('подсказка ведёт по текущему вопросу дела', () => {
  const state = new GameStateModel();
  const goal = GOALS.find(item => item.flag === 'EXPRESS_SOLVED')!;
  const hint = () => goal.contextualHint!(flag => state.hasFlag(flag));
  expect(hint()).toBeUndefined();
  state.setFlag('EXPRESS_ENTERED');
  expect(hint()).toBe('hint.EXPRESS_SOLVED.blood');
  state.setFlag('EXPRESS_LINK_SAMPLE');
  state.setFlag('EXPRESS_LINK_STAIN');
  expect(hint()).toBe('hint.EXPRESS_SOLVED.tea');
  state.setFlag('EXPRESS_BRYUZGIN_THAWED');
  expect(hint()).toBe('hint.EXPRESS_SOLVED.star');
});

test('верный вердикт: перенос и оттаивание Брюзгина в ресторане, У5 и звезда', async () => {
  const h = harness(STATION); await h.enter('dining');
  const { sprites } = screenMap(STATION.screens.dining, readJson);
  const poses = (speaker: string) => sprites.filter(sprite => (sprite.speaker ?? sprite.name) === speaker
    && isSpriteShown(sprite, flag => h.state.hasFlag(flag))).map(sprite => sprite.name);
  expect(poses('fifa')).toEqual(['fifa']);
  expect(poses('ledenchik')).toEqual(['ledenchik']);
  expect(sprites.find(sprite => sprite.name === 'ledenchik')?.texture).toBe('ledenchik_seated');
  h.state.addItem('ITEM_COCOA');
  await h.click('board');
  expect(h.screen).toBe('dining');
  expect(h.log).toContain('puzzle:P-VERDICT');
  for (const d of ['express_verdict', 'express_gifts', 'express_thaw']) expect(h.log).toContain(`dialog:${d}`);
  expect(h.log.indexOf('dialog:express_gifts')).toBeLessThan(h.log.indexOf('cutscene:bryuzgin_gifts'));
  expect(h.log.indexOf('cutscene:bryuzgin_gifts')).toBeLessThan(h.log.indexOf('dialog:express_thaw'));
  expect(h.state.hasFlag('EXPRESS_BODY_MOVED')).toBe(true);
  expect(h.state.hasFlag('EXPRESS_SOLVED')).toBe(false);
  expect(h.state.hasFlag('EXPRESS_BRYUZGIN_THAWED')).toBe(true);
  expect(h.state.hasClue('CLUE_TWO_SPIRITS')).toBe(true);
  expect(h.state.hasItem('ITEM_STAR')).toBe(false);
  expect(poses('fifa')).toEqual(['fifa_finale']);
  expect(poses('ledenchik')).toEqual(['ledenchik_standing']);
  await h.enter('dining');
  expect(h.log.filter(line => line === 'dialog:express_thaw')).toHaveLength(1);
  h.state.addClue('CLUE_STAR_HAIR');
  await h.click('fifa_finale');
  expect(poses('fifa')).toEqual(['fifa_standing']);
  expect(h.log.indexOf('anim:express_fifa_apology')).toBeLessThan(h.log.indexOf('dialog:express_fifa_sorry'));
  expect(h.log).toContain('say:ksyusha:express.fifa.ask_star_hair');
  expect(h.state.hasFlag('EXPRESS_SOLVED')).toBe(true);
  expect(h.state.hasItem('ITEM_STAR')).toBe(true);
  const handover = h.log.indexOf('anim:express_star_handover');
  expect(h.log.slice(handover - 1)).toEqual([
    'dialog:express_fifa_sorry', 'anim:express_star_handover', 'walkTo:award_lookout',
    'say:lekha:express.lekha.star_handover', 'say:ksyusha:express.star.next', 'checkpoint',
  ]);
  await h.click('lekha');
  expect(h.log.at(-1)).toBe('say:lekha:express.lekha.return_star');
  h.state.setFlag('SQUARE_STAR_LIT');
  await h.click('lekha');
  expect(h.log.at(-1)).toBe('say:lekha:express.lekha.star_lit');
  expect(h.state.hasItem('ITEM_COCOA')).toBe(true);
  await h.click('bryuzgin_thawed');
  expect(h.log).toContain('say:bryuzgin:express.bryuzgin.thawed');
  await h.click('board');
  expect(h.log.filter(l => l === 'puzzle:P-VERDICT')).toHaveLength(2);
  expect(h.state.itemCount('ITEM_STAR')).toBe(1);
});

test('старое сохранение после вердикта в купе продолжает финал в ресторане роликом и без термоса', async () => {
  const h = harness(STATION);
  h.state.setFlag('EXPRESS_VERDICT');
  await h.enter('compartment');
  expect(h.screen).toBe('dining');
  await h.enter();
  expect(h.log).toContain('dialog:express_verdict');
  expect(h.log).toContain('dialog:express_lekha_correction');
  expect(h.log.indexOf('dialog:express_lekha_correction')).toBeLessThan(h.log.indexOf('dialog:express_gifts'));
  expect(h.log).toContain('cutscene:bryuzgin_gifts');
  await h.click('fifa_finale');
  expect(h.log).toContain('say:ksyusha:express.fifa.ask_star');
  expect(h.log).toContain('anim:express_fifa_apology');
  expect(h.state.hasFlag('EXPRESS_SOLVED')).toBe(true);
  expect(h.state.itemCount('ITEM_STAR')).toBe(1);
  await h.enter();
  expect(h.state.itemCount('ITEM_STAR')).toBe(1);
  await h.click('to_corridor_rear');
  expect(h.screen).toBe('corridor_rear');
});

test('Брюзгин лежит в купе до вердикта, затем на тележке и на стуле в ресторане', async () => {
  const h = harness(STATION);
  const compartment = screenMap(STATION.screens.compartment, readJson);
  const dining = screenMap(STATION.screens.dining, readJson);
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

test('закрытие мини-игры не даёт улику, успешный осмотр сохраняется и не повторяется', async () => {
  for (const [screen, id, puzzle, clue] of [
    ['plombir', 'snapshot', 'P-FROST', 'CLUE_SNAPSHOT'],
    ['corridor_rear', 'station_time', 'P-SIGNALS', 'CLUE_STATION_TIME'],
  ] as const) {
    const puzzles = { 'P-FROST': false, 'P-SIGNALS': false };
    const h = harness(STATION, { puzzles });
    h.setScreen(screen);
    await h.inspect(id);
    expect(h.state.hasClue(clue)).toBe(false);
    puzzles[puzzle] = true;
    await h.click(id);
    expect(h.state.hasClue(clue)).toBe(true);
    await h.click(id);
    expect(h.log.filter(line => line === 'puzzle:' + puzzle)).toHaveLength(2);
  }
});
