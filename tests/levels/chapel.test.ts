import { test, expect } from 'vitest';
import { harness, checkLevelData } from './harness';
import { CHAPEL } from '../../src/game/levels/CHAPEL';
import { loadGame } from '../../src/state/SaveService';
import { GameStateModel } from '../../src/state/GameStateModel';

test('разговор с Улиткой даёт У0 и открывает лестницу', async () => {
  const h = harness(CHAPEL); await h.enter();
  await h.click('stairs');                             // до Улитки — «сначала к Улитке»
  expect(h.log).toContain('say:ksyusha:chapel.stairs.locked');
  await h.click('snail');
  expect(h.log).toContain('dialog:chapel_brief');
  expect(h.state.hasFlag('CHAPEL_BRIEFED')).toBe(true);
  expect(h.state.hasFlag('TOWER_LOUPE_GOT')).toBe(false);
  expect(h.state.hasClue('CLUE_CAT_HAT')).toBe(true);
  expect(h.state.hasFlag('TOWER_CABINET_OPEN')).toBe(false);
  await h.click('door');                               // дверь закрыта до шкафчика
  expect(h.log.some(l => l === 'goto:SQUARE:')).toBe(false);
  await h.click('stairs');
  expect(h.log).toContain('goto:CHAPEL:tower');
});

test('башня: шкафчик → P-GEARS → лупа и выход на площадь', async () => {
  const h = harness(CHAPEL); h.state.setFlag('CHAPEL_BRIEFED');
  await h.enter('tower');
  await h.click('mechanism');
  await h.click('cabinet');
  expect(h.log).toContain('puzzle:P-GEARS');
  expect(h.log).toContain('dialog:tower_cabinet');
  expect(h.state.hasFlag('TOWER_LOUPE_GOT')).toBe(true);
  expect(h.state.hasFlag('TOWER_CABINET_OPEN')).toBe(true);
  await h.click('to_chapel');
  expect(h.log).toContain('goto:CHAPEL:chapel');
  h.setScreen('chapel');
  await h.click('door');
  expect(h.log).toContain('goto:SQUARE:');
});

test('нерешённый P-GEARS ничего не выдаёт', async () => {
  const h = harness(CHAPEL, { puzzles: { 'P-GEARS': false } }); h.state.setFlag('CHAPEL_BRIEFED');
  await h.enter('tower');
  await h.click('cabinet');
  expect(h.state.hasFlag('TOWER_LOUPE_GOT')).toBe(false);
  expect(h.state.hasFlag('TOWER_CABINET_OPEN')).toBe(false);
});

test('щель в башне: лупа показывает волосок, он попадает в блокнот как улика', async () => {
  const h = harness(CHAPEL); h.state.setFlag('CHAPEL_BRIEFED');
  await h.enter('tower');
  await h.inspect('gap');
  await h.click('gap');
  await h.click('cage_tinsel');
  expect(h.log.filter(line => line === 'say:ksyusha:common.needLoupe')).toHaveLength(3);
  expect(h.state.hasFlag('TOWER_GAP_SEEN')).toBe(false);
  expect(h.state.clues).toEqual([]);
  await h.click('cabinet');
  expect(h.state.inventory).toEqual([]);
  await h.click('gap');
  expect(h.state.hasFlag('TOWER_GAP_SEEN')).toBe(true);
  expect(h.state.clues).toEqual(['CLUE_GAP_FUR']);
  await h.inspect('gap');
  expect(h.state.clues).toEqual(['CLUE_GAP_FUR']);   // повторно не дублируется
});

test('мишура на защёлке клетки попадает в блокнот один раз', async () => {
  const h = harness(CHAPEL); h.state.setFlag('CHAPEL_BRIEFED'); h.state.setFlag('TOWER_CABINET_OPEN');
  await h.enter('tower');
  h.state.setFlag('TOWER_LOUPE_GOT');
  await h.click('cage_tinsel');
  await h.click('cage_tinsel');
  expect(h.state.clues).toEqual(['CLUE_CAGE_TINSEL']);
});

test('P-CAGE сохраняет У6 и открывает озарение только после освобождения', async () => {
  const pending = harness(CHAPEL, { puzzles: { 'P-CAGE': false } });
  pending.state.setFlag('CHAPEL_CAGED');
  await pending.enter('tower');
  expect(pending.log).toEqual(['puzzle:P-CAGE']);
  expect(pending.state.hasFlag('CAGE_DONE')).toBe(false);
  expect(pending.state.hasClue('CLUE_CAGE')).toBe(false);

  const freed = harness(CHAPEL, {
    puzzles: { 'P-DEDUCE': false },
    onPuzzle: (id, state) => {
      if (id !== 'P-DEDUCE') return;
      expect(state.hasFlag('CAGE_DONE')).toBe(true);
      expect(state.clues).toEqual(['CLUE_CAGE']);
    },
  });
  freed.state.setFlag('CHAPEL_BRIEFED');
  freed.state.setFlag('CHAPEL_CAGED');
  await freed.enter('tower');
  expect(freed.log).toEqual(['puzzle:P-CAGE', 'checkpoint', 'dialog:chapel_cage_free', 'puzzle:P-DEDUCE']);
  freed.log.length = 0;
  await freed.enter('tower');
  await freed.click('cage_open');
  await freed.enter('chapel');
  await freed.click('snail');
  expect(freed.log).toEqual(['say:ksyusha:chapel.cage.after', 'say:snail:chapel.snail.riddle.3', 'puzzle:P-DEDUCE']);
  expect(freed.state.clues).toEqual(['CLUE_CAGE']);
});

test('старое сохранение: CHAPEL_BRIEFED + SQUARE_REACHED без TOWER_CABINET_OPEN мигрирует (блокнот и лупа выданы)', () => {
  const s = new GameStateModel();
  const d = { ...s.toSaveData(new Date(0)), flags: { CHAPEL_BRIEFED: true, SQUARE_REACHED: true }, inventory: [] };
  const st = { getItem: () => JSON.stringify(d) } as unknown as Storage;
  const loaded = loadGame(st)!;
  expect(loaded.flags.TOWER_CABINET_OPEN).toBe(true);
  expect(loaded.flags.HOME_NOTEBOOK_GOT).toBe(true);
  expect(loaded.flags.TOWER_LOUPE_GOT).toBe(true);
  expect(loaded.inventory).toEqual([]);
});
test('старое сохранение до башни получает домашний блокнот и У0, шкафчик остаётся закрыт', () => {
  const s = new GameStateModel();
  const d = { ...s.toSaveData(new Date(0)), flags: { CHAPEL_BRIEFED: true }, inventory: [] };
  const loaded = loadGame({ getItem: () => JSON.stringify(d) } as unknown as Storage)!;
  expect(loaded.flags.TOWER_CABINET_OPEN).toBeUndefined();
  expect(loaded.flags.HOME_NOTEBOOK_GOT).toBe(true);
  expect(loaded.clues).toContain('CLUE_CAT_HAT');
});

test('данные Часовни согласованы', () => checkLevelData(CHAPEL, expect));

test('старое сохранение с MIDNIGHT: праздник на площади не повторяется', () => {
  const s = new GameStateModel();
  const d = { ...s.toSaveData(new Date(0)), levelId: 'SQUARE', flags: { MIDNIGHT: true, CAVE_DONE: true }, notes: ['NOTE_M5'] };
  const loaded = loadGame({ getItem: () => JSON.stringify(d) } as unknown as Storage)!;
  expect(loaded.flags.MIDNIGHT_SQUARE).toBe(true);
});

test('старая лупа освобождает ячейку, сохраняя осмотр и остальные вещи', () => {
  const d = { ...new GameStateModel().toSaveData(), inventory: ['ITEM_LOUPE', 'ITEM_CORK'] };
  const loaded = loadGame({ getItem: () => JSON.stringify(d) } as unknown as Storage)!;
  expect(loaded.flags.TOWER_LOUPE_GOT).toBe(true);
  expect(loaded.inventory).toEqual(['ITEM_CORK']);
});

test('после клетки Тик и Так извиняются: приняли Ксюшу за Василису', async () => {
  const h = harness(CHAPEL);
  for (const flag of ['CHAPEL_BRIEFED', 'CHAPEL_CAGED', 'CAGE_DONE'] as const) h.state.setFlag(flag);
  await h.click('tik');
  await h.click('tak');
  expect(h.log.slice(-2)).toEqual(['say:tik:chapel.tik.sorry', 'say:tak:chapel.tak.sorry']);
});
