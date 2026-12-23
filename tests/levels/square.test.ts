import { test, expect } from 'vitest';
import { harness, checkLevelData, readJson } from './harness';
import { SQUARE } from '../../src/game/levels/SQUARE';
import { screenMap } from '../../src/game/script/screenMap';
import { hitTestHotspots } from '../../src/game/systems/hotspots';
import { isFrozen } from '../../src/game/systems/frozen';
import { isSpriteShown } from '../../src/game/systems/spriteRules';
import { gameState } from '../../src/state/gameState';
import '../../src/game/cutscenes/square';
import { getCutscene } from '../../src/game/scenes/registry';
import { bus } from '../../src/events';
import type { LevelScene } from '../../src/game/scenes/LevelScene';

test('первый вход: SQUARE_REACHED и записка М1 один раз', async () => {
  const h = harness(SQUARE);
  await h.enter(); await h.enter();
  expect(h.log.filter(l => l === 'note:NOTE_M1')).toHaveLength(1);
  expect(h.state.hasFlag('SQUARE_REACHED')).toBe(true);
});

test('Света есть только у ёлки и остаётся замёрзшей до SVETA_THAWED', () => {
  const square = screenMap(SQUARE.screens.square, readJson);
  const tree = screenMap(SQUARE.screens.tree, readJson);
  expect(square.hotspots.some(hotspot => hotspot.id === 'sveta')).toBe(false);
  for (const name of ['sveta', 'sveta_thawed']) {
    expect(square.sprites.some(sprite => sprite.name === name)).toBe(false);
    expect(tree.sprites.some(sprite => sprite.name === name)).toBe(true);
  }
  const sveta = tree.sprites.find(s => s.name === 'sveta')!;
  expect(isFrozen(sveta, () => false)).toBe(true);
  expect(isFrozen(sveta, f => f === 'SVETA_THAWED')).toBe(false);
});

test('прохожие видны и доступны для осмотра только у ёлки', async () => {
  const square = screenMap(SQUARE.screens.square, readJson);
  const tree = screenMap(SQUARE.screens.tree, readJson);
  const h = harness(SQUARE);
  await h.enter();
  await h.click('tree');
  expect(h.screen).toBe('tree');

  for (const guest of ['woman', 'boy', 'man']) {
    const name = `square_guest_${guest}`;
    expect(square.sprites.some(sprite => sprite.name === name)).toBe(false);
    expect(tree.sprites.some(sprite => sprite.name === name)).toBe(true);
    expect(tree.hotspots.some(hotspot => hotspot.id === name)).toBe(true);
    await h.inspect(name);
    expect(h.log.at(-1)).toBe(`say:ksyusha:square.guests.${guest}`);
  }
});

test.each([
  [false, 'square.sveta.to_snail'],
  [true, 'square.sveta.tower'],
] as const)('Ксюша вешает звезду и узнаёт рассказ Светы (мишура у клетки осмотрена: %s)', async (sawCageTinsel, nextLine) => {
  const map = screenMap(SQUARE.screens.square, readJson);
  const star = map.sprites.find(s => s.name === 'tree_star')!;
  const h = harness(SQUARE);
  await h.enter();
  const visible = () => isSpriteShown(star, f => h.state.hasFlag(f));
  expect(visible()).toBe(false);

  h.state.addItem('ITEM_STAR');
  if (sawCageTinsel) h.state.addClue('CLUE_CAGE_TINSEL');
  await h.click('tree');
  expect(h.screen).toBe('tree');
  await h.use('sveta', 'ITEM_STAR');
  expect(h.state.hasItem('ITEM_STAR')).toBe(false);
  expect(h.state.hasFlag('SVETA_THAWED')).toBe(true);
  expect(visible()).toBe(true);
  expect(h.state.clues).toContain('CLUE_SVETA');
  expect(h.log.slice(-10)).toEqual([
    'say:ksyusha:square.star.returned', 'say:sveta:square.sveta.let_ksyusha',
    'walkTo:star_ladder_start', 'cutscene:ksyusha_hang_star',
    'checkpoint',
    'walkTo:star_ladder_clear',
    'say:sveta:square.sveta.story', 'say:sveta:square.sveta.ribbon', `say:ksyusha:${nextLine}`, 'checkpoint',
  ]);
  await h.click('sveta');
  expect(h.log.at(-1)).toBe('say:sveta:square.sveta.star_lit');
  expect(h.log.filter(line => line === 'cutscene:ksyusha_hang_star')).toHaveLength(1);
});

test.each(['до конца', 'пропуск'])('установка звезды — ролик star_tree: %s', async mode => {
  const tree = screenMap(SQUARE.screens.tree, readJson);
  const ksyusha = { x: 0, y: 0, active: true };
  const facing: string[] = [];
  const events: string[] = [];
  const saves: ReturnType<typeof gameState.toSaveData>[] = [];
  let refreshed = 0;
  let skip!: () => void;
  const skipped = new Promise<void>(resolve => { skip = resolve; });
  const offPlay = bus.on('video:play', ({ id }) => {
    events.push(`play:${id}`);
    // пока идёт ролик, звезда ещё у Ксюши
    expect(gameState.hasItem('ITEM_STAR')).toBe(true);
    if (mode === 'до конца') bus.emit('video:done');
    else skip();
  });
  const offStop = bus.on('video:stop', () => events.push('stop'));
  const scene = {
    map: tree, ksyusha,
    placeKsyusha: ({ x, y }: { x: number; y: number }) => Object.assign(ksyusha, { x, y }),
    setFacing: (...dirs: string[]) => facing.push(...dirs),
    refreshVisuals: () => { refreshed++; },
    checkpoint: () => { saves.push(gameState.toSaveData()); },
  };
  const previous = gameState.toSaveData();
  try {
    gameState.reset();
    gameState.levelId = 'SQUARE';
    gameState.screenId = 'tree';
    gameState.setFlag('SVETA_THAWED');
    gameState.addItem('ITEM_STAR');
    await getCutscene('ksyusha_hang_star')!(scene as unknown as LevelScene, skipped);
    expect(events).toEqual(mode === 'до конца' ? ['play:star_tree'] : ['play:star_tree', 'stop']);
    // после ролика — мизансцена игры: звезда на шпиле, Ксюша у стремянки
    expect(gameState.hasFlag('SQUARE_STAR_LIT')).toBe(true);
    expect(gameState.hasItem('ITEM_STAR')).toBe(false);
    expect(refreshed).toBe(1);
    expect(saves).toHaveLength(1);
    expect(ksyusha).toMatchObject(tree.points.star_ladder_start);
    expect(facing).toEqual(['ul', 'l']);
  } finally {
    offPlay();
    offStop();
    gameState.loadFrom(previous);
  }

  const restored = harness(SQUARE);
  restored.state.loadFrom(saves[0]);
  await restored.enter(restored.state.screenId!);
  const shown = (name: string) => isSpriteShown(tree.sprites.find(s => s.name === name)!, f => restored.state.hasFlag(f));
  expect(shown('tree_star')).toBe(true);
  expect(shown('sveta_thawed')).toBe(true);
  expect(shown('sveta')).toBe(false);
  expect(restored.state.itemCount('ITEM_STAR')).toBe(0);
  await restored.click('sveta');
  expect(restored.state.clues).toContain('CLUE_SVETA');
  expect(restored.log).not.toContain('cutscene:ksyusha_hang_star');
  await restored.click('to_square');
  expect(restored.screen).toBe('square');
});

test('Ксюша может применить звезду к ёлке после оттаивания Светы', async () => {
  const h = harness(SQUARE);
  await h.enter('tree');
  h.state.setFlag('SVETA_THAWED');
  h.state.addItem('ITEM_STAR');
  await h.use('tree', 'ITEM_STAR');
  expect(h.log).toContain('cutscene:ksyusha_hang_star');
  expect(h.log).not.toContain('say:ksyusha:square.star.returned');
  expect(h.state.hasFlag('SQUARE_STAR_LIT')).toBe(true);
});

test('звезда с общего плана сразу вешается на ёлку после перехода', async () => {
  const h = harness(SQUARE);
  await h.enter();
  h.state.addItem('ITEM_STAR');
  await h.use('tree', 'ITEM_STAR');
  expect(h.screen).toBe('tree');
  expect(h.state.hasFlag('SQUARE_STAR_LIT')).toBe(true);
  expect(h.state.hasItem('ITEM_STAR')).toBe(false);
});

test('рыжий волос можно записать до экспресса, а после признания осмотр меняется', async () => {
  const h = harness(SQUARE);
  await h.enter('tree');
  await h.inspect('star_hair');
  expect(h.state.hasClue('CLUE_STAR_HAIR')).toBe(true);
  expect(h.state.hasClue('CLUE_SVETA')).toBe(false);
  expect(h.log).toContain('say:ksyusha:square.star_hair.inspect');

  h.state.setFlag('EXPRESS_SOLVED');
  await h.click('star_hair');
  expect(h.state.clues).toEqual(['CLUE_STAR_HAIR']);
  expect(h.log.at(-1)).toBe('say:ksyusha:square.star_hair.solved');
  expect(h.log.filter(line => line === 'checkpoint')).toHaveLength(1);
});

test('снеговик берёт пробку-нос: отдаёт лампочку и лопату один раз', async () => {
  const h = harness(SQUARE); await h.enter(); h.state.addItem('ITEM_CORK');
  await h.use('snowman', 'ITEM_CORK');
  expect(h.state.hasItem('ITEM_CORK')).toBe(false);
  expect(h.state.hasFlag('FAIR_SNOWMAN_NOSE')).toBe(true);
  expect(h.state.itemCount('ITEM_BULB')).toBe(1);
  expect(h.state.hasItem('ITEM_SHOVEL')).toBe(true);
  await h.click('snowman');
  expect(h.state.itemCount('ITEM_BULB')).toBe(1);
});

test('переулок к фабрике закрыт до SLEIGH_MOVED', async () => {
  const h = harness(SQUARE); await h.enter();
  await h.click('to_factory');
  expect(h.log.some(l => l.startsWith('goto:FACTORY'))).toBe(false);
  h.state.setFlag('SLEIGH_MOVED');
  await h.click('to_factory');
  expect(h.log).toContain('goto:FACTORY:');
});

test.each(['до конца', 'пропуск'])('первая парковка — ролик sleigh_park: %s', async mode => {
  const map = screenMap(SQUARE.screens.sleigh, readJson);
  const actor = (x: number, y: number) => ({
    x, y, scale: 1, visible: true, active: true,
    setScale(value: number) { this.scale = value; return this; },
  });
  const ksyusha = actor(0, 0);
  const spitz = actor(940, 730);
  const facing: string[] = [];
  const events: string[] = [];
  let skip!: () => void;
  const skipped = new Promise<void>(resolve => { skip = resolve; });
  const offPlay = bus.on('video:play', ({ id }) => {
    events.push(`play:${id}`);
    if (mode === 'до конца') bus.emit('video:done');
    else skip();
  });
  const offStop = bus.on('video:stop', () => events.push('stop'));
  const scene = {
    map, ksyusha, spitz, spitzFollows: true,
    placeKsyusha: ({ x, y }: { x: number; y: number }) => Object.assign(ksyusha, { x, y }),
    setFacing: (...dirs: string[]) => facing.push(...dirs),
    stopSpitzWalk() {},
    showSpitz: ({ x, y }: { x: number; y: number }) => Object.assign(spitz, { x, y }),
  };
  try {
    await getCutscene('nika_sleigh_park')!(scene as unknown as LevelScene, skipped);
  } finally {
    offPlay();
    offStop();
  }
  expect(events).toEqual(mode === 'до конца' ? ['play:sleigh_park'] : ['play:sleigh_park', 'stop']);
  // после ролика — мизансцена игры: Ксюша вышла из саней, шпиц ждёт рядом и по-прежнему ходит за ней
  expect(ksyusha).toMatchObject({ ...map.points.sleigh_disembark, visible: true });
  expect(facing).toEqual(['ur', 'r']);
  expect(spitz).toMatchObject(map.points.spitz_sleigh_wait);
  expect(scene.spitzFollows).toBe(true);
});

test('после сохранения первой парковки сани и проход восстанавливаются, ключ — в санях', async () => {
  const before = harness(SQUARE);
  await before.enter('sleigh');
  before.state.levelId = 'SQUARE';
  before.state.screenId = before.screen;
  before.state.addItem('ITEM_SLEIGH_KEY');
  await before.use('sleigh', 'ITEM_SLEIGH_KEY');
  expect(before.log.slice(-3)).toEqual(['cutscene:nika_sleigh_park', 'say:ksyusha:square.sleigh.moved', 'checkpoint']);

  const after = harness(SQUARE);
  after.state.loadFrom(before.state.toSaveData());
  await after.enter(after.state.screenId!);
  expect(after.screen).toBe('sleigh');
  expect(after.state.itemCount('ITEM_SLEIGH_KEY')).toBe(0);
  const map = screenMap(SQUARE.screens.sleigh, readJson);
  expect(map.sprites.filter(s => isSpriteShown(s, f => after.state.hasFlag(f))).map(s => s.name))
    .toEqual(['sleigh_parked_back', 'sleigh_parked_front']);
  await after.click('to_factory');
  expect(after.log).toContain('goto:FACTORY:');
  expect(after.log).not.toContain('cutscene:nika_sleigh_park');
});

test('Пряня уезжает из переулка после примирения: один ролик, на площади у ёлки уже последствия', async () => {
  const h = harness(SQUARE);
  await h.enter('sleigh');
  expect(h.log).not.toContain('cutscene:pryanya_ride');

  h.state.setFlag('SLEIGH_MOVED');
  h.state.setFlag('FACTORY_RECONCILED');
  await h.enter('tree');
  expect(h.state.hasFlag('FACTORY_PRYANYA_RODE')).toBe(false);
  await h.enter('sleigh');
  expect(h.log).toContain('cutscene:pryanya_ride');
  expect(h.log.indexOf('cutscene:pryanya_ride')).toBeLessThan(h.log.lastIndexOf('goto:SQUARE:tree'));
  expect(h.screen).toBe('tree');
  await h.enter();
  expect(h.state.hasFlag('FACTORY_PRYANYA_RODE')).toBe(true);
  h.setScreen('square');
  await h.click('to_factory');
  expect(h.screen).toBe('sleigh');
  await h.enter('sleigh');
  await h.enter('tree');
  expect(h.log.filter(line => line === 'cutscene:pryanya_ride')).toHaveLength(1);
  expect(h.log.some(line => line.startsWith('cutscene:pryanya_sleigh'))).toBe(false);
});

test('с площади можно пройти на вокзал до восстановления фабрики и без билета', async () => {
  const h = harness(SQUARE);
  await h.enter();
  expect(h.state.hasFlag('FACTORY_DONE')).toBe(false);
  expect(h.state.hasItem('ITEM_TRAIN_TICKET')).toBe(false);
  await h.click('to_station');
  expect(h.log).toContain('goto:STATION:');
});

test('выходы: ярмарка, Часовня, дом; ворота закрыты', async () => {
  const h = harness(SQUARE); await h.enter();
  await h.click('to_fair'); await h.click('to_chapel'); await h.click('to_home'); await h.click('gate');
  expect(h.log).toEqual(expect.arrayContaining(['goto:FAIR:', 'goto:CHAPEL:', 'goto:HOME:street']));
  expect(h.log.some(l => l.startsWith('goto:FOREST'))).toBe(false);
});

test('звезда и озарение запускают переход ворот и сохраняют открытый проход', async () => {
  const h = harness(SQUARE);
  h.state.addItem('ITEM_STAR');
  await h.use('tree', 'ITEM_STAR');
  await h.click('to_square');
  await h.click('gate');
  expect(h.screen).toBe('gate');
  await h.click('gate');
  expect(h.log.at(-1)).toBe('say:ksyusha:square.gate.need_deduction');
  expect(h.state.hasFlag('GATES_OPEN')).toBe(false);

  h.state.setFlag('DEDUCED');
  await h.click('gate');
  expect(h.log.slice(-5)).toEqual([
    'dialog:gate_owl_1', 'anim:spitz_bark', 'dialog:gate_owl_2',
    'cutscene:open_town_gate', 'checkpoint',
  ]);
  expect(h.state.hasFlag('GATES_OPEN')).toBe(true);
  expect(h.log).not.toContain('goto:FOREST:');
  await h.click('owl');
  expect(h.log.at(-1)).toBe('say:owl:square.owl.after');
  h.state.setFlag('CAVE_DONE');
  await h.click('owl');
  expect(h.log.at(-1)).toBe('say:owl:square.owl.vasilisa_rescued');
  await h.click('to_forest');
  expect(h.log.at(-1)).toBe('goto:FOREST:');
});

test('из-под ёлки можно пройти прямо на вход ярмарки', async () => {
  const h = harness(SQUARE);
  h.setScreen('tree');
  await h.click('to_fair');
  expect(h.log).toContain('goto:FAIR:');
});

test('тексты, хотспоты и точки площади согласованы', () => checkLevelData(SQUARE, expect));

test.each([
  ['cocoa_cart', 'FAIR_LIT'],
  ['gift_sled', 'FACTORY_VALVE_ON'],
  ['travellers', 'EXPRESS_SOLVED'],
  ['crowd_back', 'CAVE_DONE'],
] as const)('площадь восстанавливает %s по флагу сохранения %s', async (id, flag) => {
  const map = screenMap(SQUARE.screens.square, readJson);
  const sprite = map.sprites.find(s => s.name === id);
  expect(sprite).toBeDefined();
  expect(isSpriteShown(sprite!, () => false)).toBe(false);
  const h = harness(SQUARE);
  h.state.setFlag(flag);
  h.state.setFlag('SQUARE_REACHED');
  await h.enter('square');
  expect(isSpriteShown(sprite!, f => h.state.hasFlag(f))).toBe(true);
  const zone = map.hotspots.find(s => s.id === id);
  if (id === 'crowd_back') {
    expect(zone).toBeUndefined();
    return;
  }
  expect(zone?.enabledIf).toBe(flag);
  await h.click(id);
  expect(h.log.at(-1)).toBe(`say:ksyusha:square.${id}.inspect`);
});

test('мелочи площади: окна, крыша и снежки', async () => {
  const h = harness(SQUARE);
  h.state.setFlag('SQUARE_REACHED');
  await h.enter('square');
  for (const [id, anim] of [['window_cat', 'square_window_cat'], ['window_dance', 'square_window_dance'], ['window_cake', 'square_window_cake'], ['roof_snow', 'square_roof_snow']]) {
    await h.click(id);
    expect(h.log).toContain(`anim:${anim}`);
  }
  const map = screenMap(SQUARE.screens.square, readJson);
  const pile = map.hotspots.find(s => s.id === 'snowman_pile')!;
  expect(pile.enabledIf).toBe('FAIR_SNOWMAN_NOSE');
  h.state.setFlag('FAIR_SNOWMAN_NOSE');
  await h.click('snowman_pile');
  expect(h.log.slice(-3)).toEqual(['say:snowman:square.snowballs.start', 'anim:square_snowballs', 'say:spitz:square.snowballs.after']);
});

test('город оживает: тележка, санки, приезжие и жители приходят по одному и ничего не загораживают', async () => {
  const h = harness(SQUARE);
  h.state.setFlag('SQUARE_REACHED');
  await h.enter('square');
  const map = screenMap(SQUARE.screens.square, readJson);
  const guests = [['cocoa_cart', 'FAIR_LIT'], ['gift_sled', 'FACTORY_VALVE_ON'], ['travellers', 'EXPRESS_SOLVED'], ['crowd', 'CAVE_DONE']] as const;
  for (const [id, flag] of guests) {
    const shown = () => map.sprites.filter(s => s.name === id && isSpriteShown(s, f => h.state.hasFlag(f)));
    expect(shown(), id).toHaveLength(0);
    h.state.setFlag(flag);
    expect(shown(), id).toHaveLength(1);
    await h.click(id);
    expect(h.log[h.log.length - 1]).toBe(`say:ksyusha:square.${id}.look`);
  }
  // Входы, жители и ёлка по-прежнему нажимаются, когда площадь полна
  const at = (x: number, y: number) => hitTestHotspots(map.hotspots, { x, y }, f => h.state.hasFlag(f))?.id;
  expect(at(870, 620)).toBe('to_factory');
  expect(at(1282, 660)).toBe('to_station');
  expect(at(3232, 640)).toBe('to_chapel');
  expect(at(3690, 560)).toBe('gate');
  expect(at(4000, 680)).toBe('to_fair');
  expect(at(2005, 450)).toBe('tree');
  expect(at(1547, 760)).toBe('minutkin');
  expect(at(2485, 760)).toBe('bell_busker');
});
