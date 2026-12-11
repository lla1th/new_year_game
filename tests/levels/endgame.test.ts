import { test, expect } from 'vitest';
import { harness, checkLevelData, ru, readJson } from './harness';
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

test('пещера: Василиса оттаивает перед разговором, отдаёт три детали, переход в башню', async () => {
  const h = harness(CAVE); await h.enter();
  await h.click('vasilisa');
  expect(h.state.hasFlag('CAVE_DONE')).toBe(true);
  expect(h.state.parts.sort()).toEqual(['PART_GEAR', 'PART_HANDS', 'PART_SPRING']);
  expect(h.log).toEqual([
    'say:ksyusha:cave_hug.1', 'cutscene:vasilisa_thaw', 'say:ksyusha:cave_hug.2',
    'dialog:cave_talk', 'checkpoint', 'goto:CHAPEL:tower',
  ]);
  await h.inspect('sack');
  expect(h.log).toContain('say:ksyusha:cave.sack.empty');
});

test('финал в башне: детали в механизм, полночь, затем праздник на площади один раз', async () => {
  const t = harness(CHAPEL);
  t.state.setFlag('CAVE_DONE');
  t.state.addPart('PART_SPRING'); t.state.addPart('PART_GEAR'); t.state.addPart('PART_HANDS');
  await t.enter('tower');
  expect(t.state.hasFlag('MIDNIGHT')).toBe(false);
  await t.click('mechanism');
  expect(t.log).toContain('dialog:finale_clock');
  expect(t.state.parts).toHaveLength(0);
  expect(t.state.hasFlag('MIDNIGHT')).toBe(true);
  expect(t.log).toContain('cutscene:midnight');
  expect(t.log.indexOf('cutscene:midnight')).toBeLessThan(t.log.indexOf('goto:SQUARE:'));
  expect(t.log).toContain('goto:SQUARE:');
  expect(t.log).not.toContain('note:NOTE_M5');          // праздник — уже на площади
  await t.enter('tower');                                 // повторный вход в башню сцену не повторяет
  t.state.setFlag('TOWER_LOUPE_GOT');
  await t.inspect('mechanism');
  expect(t.log).toContain('say:ksyusha:tower.mechanism.running');
  expect(t.log.filter(l => l === 'dialog:finale_clock')).toHaveLength(1);

  const h = harness(SQUARE);
  const arrival = { ...t.state.toSaveData(), levelId: 'SQUARE', screenId: 'square' };
  h.state.loadFrom(loadGame({ getItem: () => JSON.stringify(arrival) } as unknown as Storage)!);
  h.state.setFlag('SQUARE_REACHED');
  await h.enter();
  expect(h.state.hasFlag('MIDNIGHT_SQUARE')).toBe(true);
  expect(h.log).toContain('note:NOTE_M5');
  expect(h.log).toContain('puzzle:P-COURIER');
  expect(h.log).toContain('goto:HOME:party');
  await h.enter();
  expect(h.log.filter(l => l === 'dialog:finale_midnight')).toHaveLength(1);
});

test('загрузка после М5 продолжает с коробки и Курьера', async () => {
  const h = harness(SQUARE);
  const saved = {
    ...h.state.toSaveData(), levelId: 'SQUARE', screenId: 'square', notes: ['NOTE_M5'],
    flags: { MIDNIGHT: true, MIDNIGHT_SQUARE_INTRO_SEEN: true },
  };
  h.state.loadFrom(loadGame({ getItem: () => JSON.stringify(saved) } as unknown as Storage)!);
  await h.enter();
  expect(h.log).not.toContain('dialog:finale_midnight');
  expect(h.log).not.toContain('note:NOTE_M5');
  expect(h.log).toContain('dialog:finale_box');
  expect(h.log).toContain('puzzle:P-COURIER');
});

test('загрузка с открытым Курьером повторно открывает окно, но не диалоги праздника', async () => {
  const h = harness(SQUARE, { puzzles: { 'P-COURIER': false } });
  const saved = {
    ...h.state.toSaveData(), levelId: 'SQUARE', screenId: 'square', notes: ['NOTE_M5'],
    flags: { MIDNIGHT: true, MIDNIGHT_SQUARE_INTRO_SEEN: true, MIDNIGHT_SQUARE: true },
  };
  h.state.loadFrom(loadGame({ getItem: () => JSON.stringify(saved) } as unknown as Storage)!);
  await h.enter();
  expect(h.log).toEqual(['puzzle:P-COURIER', 'checkpoint']);
  expect(h.state.hasFlag('MIDNIGHT_COURIER_CLOSED')).toBe(true);
  await h.enter();
  expect(h.log).toEqual(['puzzle:P-COURIER', 'checkpoint']);
});

test('пещера пройдена, а в башню не зашли: площадь праздник не начинает', async () => {
  const h = harness(SQUARE); h.state.setFlag('SQUARE_REACHED'); h.state.setFlag('CAVE_DONE'); await h.enter();
  expect(h.log).not.toContain('dialog:finale_midnight');
});

test('Курьер закрыт без вызова: ёлку можно нажать и вызвать снова', async () => {
  const h = harness(SQUARE, { puzzles: { 'P-COURIER': false } });
  h.state.setFlag('SQUARE_REACHED'); h.state.setFlag('CAVE_DONE'); h.state.setFlag('MIDNIGHT'); await h.enter();
  expect(h.state.hasFlag('GAME_COMPLETED')).toBe(false);
  await h.click('tree');
  expect(h.log.filter(l => l === 'puzzle:P-COURIER')).toHaveLength(2);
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
  expect(ru['hint.CAGE_DONE.3']).toMatch(/гавкни|Гав/i);
});

test('праздник дома завершает игру и при повторном входе открывает титры', async () => {
  const h = harness(HOME);
  await h.enter('party');
  expect(h.log).toContain('dialog:finale_party');
  expect(h.log.indexOf('cutscene:home_party')).toBeLessThan(h.log.indexOf('dialog:finale_party'));
  expect(h.state.hasFlag('GAME_COMPLETED')).toBe(true);
  expect(h.log).toContain('anim:finale_ending');

  await h.enter('party');
  expect(h.log.filter(line => line === 'dialog:finale_party')).toHaveLength(1);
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
  const ksyusha = { x: 0, y: 0, active: true, visible: false, setVisible(v: boolean) { this.visible = v; return this; } };
  const cat = {
    x: 0, y: 0, depth: 0, flipX: false, active: true, visible: false,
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
});
