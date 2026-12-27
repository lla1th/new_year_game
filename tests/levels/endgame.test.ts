import { test, expect } from 'vitest';
import { harness, checkLevelData, ru, readJson } from './harness';
import { isSpriteShown } from '../../src/game/systems/spriteRules';
import { screenMap } from '../../src/game/script/screenMap';
import { CHAPEL } from '../../src/game/levels/CHAPEL';
import { SQUARE } from '../../src/game/levels/SQUARE';
import { FOREST } from '../../src/game/levels/FOREST';
import { HOME } from '../../src/game/levels/HOME';
import { CAVE } from '../../src/game/levels/CAVE';
import { loadGame } from '../../src/state/SaveService';
import '../../src/game/cutscenes/finale';
import { getCutscene } from '../../src/game/scenes/registry';
import { bus } from '../../src/events';
import type { LevelScene } from '../../src/game/scenes/LevelScene';

const MAIN = ['CLUE_CAT_HAT', 'CLUE_FUR', 'CLUE_PAWS', 'CLUE_SVETA', 'CLUE_TWO_SPIRITS'] as const;

test('клетка: Улитка запирает Ксюшу только после экспресса и Светы; после побега — У6 и озарение', async () => {
  const h = harness(CHAPEL); h.state.setFlag('CHAPEL_BRIEFED'); await h.enter();
  await h.click('snail');
  expect(h.log).not.toContain('puzzle:P-CAGE');
  h.state.setFlag('EXPRESS_SOLVED');
  await h.click('snail');
  expect(h.log).not.toContain('puzzle:P-CAGE');
  h.state.setFlag('SVETA_THAWED');
  for (const c of MAIN) h.state.addClue(c);
  await h.click('snail');
  expect(h.log).toContain('dialog:chapel_cage_intro');
  expect(h.log.indexOf('dialog:chapel_cage_intro')).toBeLessThan(h.log.indexOf('cutscene:cage_trap'));
  expect(h.log.indexOf('cutscene:cage_trap')).toBeLessThan(h.log.indexOf('goto:CHAPEL:tower'));   // ролик: клетка падает в башне
  await h.enter('tower');
  expect(h.log).toContain('puzzle:P-CAGE');
  expect(h.state.hasClue('CLUE_CAGE')).toBe(true);
  expect(h.state.hasFlag('CAGE_DONE')).toBe(true);
  expect(h.log).toContain('puzzle:P-DEDUCE');
  expect(h.state.hasFlag('DEDUCED')).toBe(true);
});

test('клетка закрыта недорешённой: можно вернуться через клетку или Улитку без повторной сцены', async () => {
  const h = harness(CHAPEL, { puzzles: { 'P-CAGE': false } });
  h.state.setFlag('CHAPEL_BRIEFED'); h.state.setFlag('EXPRESS_SOLVED'); h.state.setFlag('SVETA_THAWED'); await h.enter();
  await h.click('snail');
  expect(h.state.hasFlag('CHAPEL_CAGED')).toBe(true);
  await h.enter('tower');          // эпизод за шпица идёт в башне
  await h.click('cage_latch');
  h.setScreen('chapel');
  await h.click('snail');          // Улитка отправляет обратно в башню, без повторной сцены
  await h.enter('tower');
  expect(h.log.filter(l => l === 'dialog:chapel_cage_intro')).toHaveLength(1);
  expect(h.log.filter(l => l === 'cutscene:cage_trap')).toHaveLength(1);
  expect(h.log.filter(l => l === 'puzzle:P-CAGE')).toHaveLength(3);
  expect(h.state.hasFlag('CAGE_DONE')).toBe(false);
});

test('озарение, закрытое без ответа, не ставит DEDUCED и открывается снова у Улитки', async () => {
  const h = harness(CHAPEL, { puzzles: { 'P-DEDUCE': false } });
  h.state.setFlag('CHAPEL_BRIEFED'); h.state.setFlag('CAGE_DONE'); await h.enter();
  await h.click('snail'); await h.click('snail');
  expect(h.state.hasFlag('DEDUCED')).toBe(false);
  expect(h.log.filter(l => l === 'puzzle:P-DEDUCE')).toHaveLength(2);
});

test('ворота: без озарения заперты, с ним — сова просыпается от лая, затем лес', async () => {
  const h = harness(SQUARE); h.state.setFlag('SQUARE_REACHED'); h.state.setFlag('SQUARE_STAR_LIT'); await h.enter();
  await h.click('gate');
  expect(h.state.hasFlag('GATES_OPEN')).toBe(false);
  h.state.setFlag('DEDUCED');
  await h.click('gate');
  expect(h.log).toContain('anim:spitz_bark');
  expect(h.state.hasFlag('GATES_OPEN')).toBe(true);
  await h.click('to_forest');
  expect(h.log).toContain('goto:FOREST:');
});

test('ворота: Сова без озарения не будится — лес не открывается в обход клетки', async () => {
  const h = harness(SQUARE); h.state.setFlag('SQUARE_REACHED'); h.state.setFlag('SQUARE_STAR_LIT'); await h.enter('gate');
  await h.click('owl');
  expect(h.state.hasFlag('GATES_OPEN')).toBe(false);
  expect(h.log).toContain('say:ksyusha:square.gate.need_deduction');
  expect(h.log).not.toContain('anim:spitz_bark');
  h.state.setFlag('DEDUCED');
  await h.click('owl');
  expect(h.state.hasFlag('GATES_OPEN')).toBe(true);
});

test('ворота: без звезды на ёлке не открываются даже после озарения', async () => {
  const h = harness(SQUARE); h.state.setFlag('DEDUCED'); await h.enter('gate');
  await h.click('gate');
  expect(h.log.at(-1)).toBe('say:ksyusha:square.gate.need_star');
  await h.click('owl');
  expect(h.log.at(-1)).toBe('say:ksyusha:square.gate.need_star');
  expect(h.log).not.toContain('cutscene:open_town_gate');
  expect(h.state.hasFlag('GATES_OPEN')).toBe(false);
});

test('пещера: Василиса оттаивает перед разговором, отдаёт три детали, переход в часовню', async () => {
  const h = harness(CAVE); await h.enter();
  const { sprites } = screenMap(CAVE.screens.cave, readJson);
  const sackTextures = () => sprites.filter(s => s.name.startsWith('sack') && isSpriteShown(s, f => h.state.hasFlag(f))).map(s => s.texture);
  expect(sackTextures()).toEqual(['prop_clock_parts_sack']);
  await h.click('vasilisa');
  expect(sackTextures()).toEqual(['prop_clock_parts_empty']);
  expect(h.state.hasFlag('CAVE_DONE')).toBe(true);
  expect(h.state.parts.sort()).toEqual(['PART_GEAR', 'PART_HANDS', 'PART_SPRING']);
  expect(h.log).toEqual([
    'say:ksyusha:cave_hug.1', 'cutscene:vasilisa_thaw', 'say:ksyusha:cave_hug.2',
    'dialog:cave_talk', 'checkpoint', 'goto:CHAPEL:chapel',
  ]);
  await h.inspect('sack');
  expect(h.log).toContain('say:ksyusha:cave.sack.empty');
});

test('старое сохранение у механизма ведёт к Улитке, после разговора повторного спуска нет', async () => {
  const h = harness(CHAPEL);
  h.state.setFlag('CAVE_DONE');
  await h.enter('tower');
  expect(h.screen).toBe('chapel');
  expect(h.log).not.toContain('dialog:finale_snail');
  await h.enter('chapel');
  const restored = harness(CHAPEL);
  restored.state.loadFrom(loadGame({ getItem: () => JSON.stringify(h.state.toSaveData()) } as unknown as Storage)!);
  await restored.enter('chapel');
  await restored.enter('tower');
  expect(restored.screen).toBe('tower');
  expect(restored.log).not.toContain('dialog:finale_snail');
});

test('финал в башне: детали в механизм, полночь, затем встреча под ёлкой один раз', async () => {
  const t = harness(CHAPEL);
  t.state.setFlag('CAVE_DONE');
  t.state.addPart('PART_SPRING'); t.state.addPart('PART_GEAR'); t.state.addPart('PART_HANDS');
  await t.enter('chapel');
  expect(t.log).toEqual(['walkTo:1585,958', 'dialog:finale_snail', 'checkpoint', 'walkTo:1783,860', 'goto:CHAPEL:tower']);
  expect(t.state.hasFlag('CHAPEL_FINALE_SNAIL_SEEN')).toBe(true);
  await t.enter('tower');
  expect(t.state.hasFlag('MIDNIGHT')).toBe(false);
  await t.click('mechanism');
  expect(t.log).toContain('dialog:finale_snail');
  expect(t.log.indexOf('dialog:finale_snail')).toBeLessThan(t.log.indexOf('say:ksyusha:finale_clock.start'));
  expect(t.log).toContain('dialog:finale_clock');
  expect(t.state.parts).toHaveLength(0);
  expect(t.state.hasFlag('MIDNIGHT')).toBe(true);
  expect(t.log).toContain('cutscene:midnight');
  expect(t.log.indexOf('cutscene:midnight')).toBeLessThan(t.log.indexOf('goto:SQUARE:tree'));
  expect(t.log).toContain('goto:SQUARE:tree');
  expect(t.log).not.toContain('note:NOTE_M5');
  await t.enter('tower');                                 // повторный вход в башню сцену не повторяет
  t.state.setFlag('TOWER_LOUPE_GOT');
  await t.inspect('mechanism');
  expect(t.log).toContain('say:ksyusha:tower.mechanism.running');
  expect(t.log.filter(l => l === 'dialog:finale_snail')).toHaveLength(1);
  expect(t.log.filter(l => l === 'dialog:finale_clock')).toHaveLength(1);

  const h = harness(SQUARE);
  const arrival = { ...t.state.toSaveData(), levelId: 'SQUARE', screenId: 'tree' };
  h.state.loadFrom(loadGame({ getItem: () => JSON.stringify(arrival) } as unknown as Storage)!);
  h.state.setFlag('SQUARE_REACHED');
  await h.enter('tree');
  expect(h.state.hasFlag('MIDNIGHT_SQUARE')).toBe(true);
  expect(h.log).toEqual([
    'anim:finale_tree_gathering', 'dialog:finale_midnight', 'checkpoint',
    'note:NOTE_M5', 'checkpoint', 'say:ksyusha:finale.home', 'checkpoint', 'goto:HOME:party',
  ]);
  await h.enter();
  expect(h.log.filter(l => l === 'dialog:finale_midnight')).toHaveLength(1);
});

test('загрузка после М5 продолжает с приглашения домой', async () => {
  const h = harness(SQUARE);
  const saved = {
    ...h.state.toSaveData(), levelId: 'SQUARE', screenId: 'square', notes: ['NOTE_M5'],
    flags: { MIDNIGHT: true, MIDNIGHT_SQUARE_INTRO_SEEN: true },
  };
  h.state.loadFrom(loadGame({ getItem: () => JSON.stringify(saved) } as unknown as Storage)!);
  await h.enter();
  expect(h.log).toEqual(['goto:SQUARE:tree']);
  await h.enter();
  expect(h.log).not.toContain('dialog:finale_midnight');
  expect(h.log).not.toContain('note:NOTE_M5');
  expect(h.log).toEqual(['goto:SQUARE:tree', 'anim:finale_tree_gathering', 'say:ksyusha:finale.home', 'checkpoint', 'goto:HOME:party']);
});

test('сохранение со старым финалом на площади продолжает сразу дома', async () => {
  const h = harness(SQUARE);
  const saved = {
    ...h.state.toSaveData(), levelId: 'SQUARE', screenId: 'square', notes: ['NOTE_M5'],
    flags: { MIDNIGHT: true, MIDNIGHT_SQUARE_INTRO_SEEN: true, MIDNIGHT_SQUARE: true, MIDNIGHT_COURIER_CLOSED: true },
  };
  h.state.loadFrom(loadGame({ getItem: () => JSON.stringify(saved) } as unknown as Storage)!);
  await h.enter();
  await h.enter();
  expect(h.log).toEqual(['goto:SQUARE:tree', 'goto:HOME:party']);
});

test('пещера пройдена, а в башню не зашли: площадь праздник не начинает', async () => {
  const h = harness(SQUARE); h.state.setFlag('SQUARE_REACHED'); h.state.setFlag('CAVE_DONE'); await h.enter();
  expect(h.log).not.toContain('dialog:finale_midnight');
});

for (const [name, lvl] of [['CHAPEL', CHAPEL], ['SQUARE', SQUARE], ['FOREST', FOREST], ['CAVE', CAVE]] as const) {
  test(`тексты, хотспоты, точки ${name} согласованы`, () => checkLevelData(lvl, expect));
}

test('вход в Часовню с CHAPEL_CAGED без CAGE_DONE возобновляет эпизод за шпица', async () => {
  const h = harness(CHAPEL); h.state.setFlag('CHAPEL_BRIEFED'); h.state.setFlag('CHAPEL_CAGED');
  await h.enter();
  expect(h.log).toContain('goto:CHAPEL:tower');   // из Часовни возвращает в башню
  await h.enter('tower');
  expect(h.log).toContain('puzzle:P-CAGE');
  expect(h.state.hasFlag('CAGE_DONE')).toBe(true);
  const g = harness(CHAPEL); g.state.setFlag('CHAPEL_CAGED'); g.state.setFlag('CAGE_DONE');
  await g.enter('tower');
  expect(g.log).not.toContain('puzzle:P-CAGE');
});

test('тексты всех реплик эпизода за шпица есть в ru.json', async () => {
  const { CAGE_TEXT_KEYS } = await import('../../src/puzzles/logic/cage');
  for (const k of CAGE_TEXT_KEYS) expect(ru[k], k).toBeDefined();
  for (const n of [1, 2, 3]) expect(ru[`hint.CAGE_DONE.${n}`], `hint ${n}`).toBeDefined();
  expect(ru['hint.CAGE_DONE.3']).toMatch(/пятнашки|1–15/i);
});

test('праздник дома завершает игру и при повторном входе открывает титры', async () => {
  const h = harness(HOME);
  await h.enter('party');
  // После ролика сразу титры, без диалога (решение автора 11.12.2026).
  expect(h.log).not.toContain('dialog:finale_party');
  expect(h.log.indexOf('cutscene:home_party')).toBeLessThan(h.log.indexOf('anim:finale_ending'));
  expect(h.state.hasFlag('GAME_COMPLETED')).toBe(true);
  expect(h.log).toContain('anim:finale_ending');

  await h.enter('party');
  expect(h.log.filter(line => line === 'cutscene:home_party')).toHaveLength(1);
  expect(h.log.filter(line => line === 'anim:finale_ending')).toHaveLength(2);
});

test.each([['midnight', 'до конца'], ['midnight', 'пропуск'], ['home_party', 'до конца'], ['home_party', 'пропуск']])(
  'ролик финала %s: %s', async (id, mode) => {
  const events: string[] = [];
  let skip!: () => void;
  const skipped = new Promise<void>(resolve => { skip = resolve; });
  const offPlay = bus.on('video:play', ({ id }) => {
    events.push(`play:${id}`);
    if (mode === 'до конца') bus.emit('video:done');
    else skip();
  });
  const offStop = bus.on('video:stop', () => events.push('stop'));
  try {
    await getCutscene(id)!({} as LevelScene, skipped);
  } finally {
    offPlay();
    offStop();
  }
  expect(events).toEqual(mode === 'до конца' ? [`play:${id}`] : [`play:${id}`, 'stop']);
});

test.each(['до конца', 'пропуск'])('слёзы Ксюши — ролик vasilisa_thaw: %s', async mode => {
  const map = screenMap(CAVE.screens.cave, readJson);
  const start = map.sprites.find(sprite => sprite.name === 'vasilisa')!.pos;
  const hotspot = map.hotspots.find(hotspot => hotspot.id === 'vasilisa')!;
  const ksyusha = { x: 0, y: 0, active: true, visible: false, setVisible(v: boolean) { this.visible = v; return this; } };
  const cat = {
    ...start, depth: 0, flipX: false, active: true, visible: false,
    setPosition(x: number, y: number) { this.x = x; this.y = y; return this; },
    setDepth(d: number) { this.depth = d; return this; },
    setFlipX(f: boolean) { this.flipX = f; return this; },
    setVisible(v: boolean) { this.visible = v; return this; },
  };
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
    map, ksyusha,
    getSprite: (name: string) => (name === 'vasilisa' ? cat : undefined),
    anims: { exists: () => false },
    placeKsyusha: ({ x, y }: { x: number; y: number }) => Object.assign(ksyusha, { x, y }),
    setFacing: (...dirs: string[]) => facing.push(...dirs),
  };
  try {
    await getCutscene('vasilisa_thaw')!(scene as unknown as LevelScene, skipped);
  } finally {
    offPlay();
    offStop();
  }
  expect(events).toEqual(mode === 'до конца' ? ['play:vasilisa_thaw'] : ['play:vasilisa_thaw', 'stop']);
  // после ролика — мизансцена игры: Ксюша у пледа, Василиса живая рядом справа
  expect(ksyusha).toMatchObject({ ...map.points.hug_floor, visible: true });
  expect(facing).toEqual(['dr', 'r']);
  expect(cat).toMatchObject({ ...map.points.vasilisa_after_hug, visible: true, flipX: true });
  expect(hotspot.shape[0].y).toBeLessThan(cat.y - 150);
  expect(hotspot.shape.some(point => point.y > cat.y && point.x > cat.x)).toBe(true);
});
