import { test, expect } from 'vitest';
import { ScriptRunner, type ScriptContext } from '../../src/game/script/ScriptRunner';
import { GameStateModel } from '../../src/state/GameStateModel';
import { GOALS } from '../../src/game/levels/goals';
import { FLAG_IDS } from '../../src/game/data/types';

function ctx() {
  const log: string[] = [];
  let progressCalls = 0;
  const c: ScriptContext = {
    state: new GameStateModel(),
    say: async () => {}, dialog: async () => {}, anim: async () => {}, sfx: () => {}, walkTo: async () => {},
    openPuzzle: async () => true, goto: async () => {}, cutscene: async () => {}, wait: async () => {},
    checkpoint: () => {}, progress: () => { progressCalls++; }, openTalk: async () => {}, chooseName: async () => {},
    note: async id => { log.push(`note:${id}`); },
    notebookArrive: async () => {},
  };
  return { c, log, progress: () => progressCalls };
}

test('giveClue: улика добавлена один раз, progress один раз', async () => {
  const { c, progress } = ctx();
  await new ScriptRunner(c).run([{ giveClue: 'CLUE_FUR' }, { giveClue: 'CLUE_FUR' }]);
  expect(c.state.clues).toEqual(['CLUE_FUR']);
  expect(progress()).toBe(1);
});

test('note: записка сохраняется и ждёт закрытия', async () => {
  const { c, log } = ctx();
  await new ScriptRunner(c).run([{ note: 'NOTE_M1' }]);
  expect(log).toEqual(['note:NOTE_M1']);
  expect(c.state.notes).toEqual(['NOTE_M1']);
});

test('GOALS: флаги целей уникальны и входят в FLAG_IDS, у каждой три подсказки', () => {
  const flags = GOALS.map(g => g.flag);
  expect(new Set(flags).size).toBe(flags.length);
  for (const g of GOALS) { expect(FLAG_IDS).toContain(g.flag); expect(g.hintKeys).toHaveLength(3); }
  expect(flags[0]).toBe('HOME_SPITZ_FREED');
});

test('у каждой цели есть три текста подсказок', async () => {
  const { readFileSync } = await import('node:fs');
  const ru = JSON.parse(readFileSync(new URL('../../public/data/texts/ru.json', import.meta.url), 'utf8'));
  for (const g of GOALS) for (const k of g.hintKeys) expect(ru[k], k).toBeDefined();
});

test('ifCount: ветка по числу предметов (лампочки)', async () => {
  const { c } = ctx();
  const r = new ScriptRunner(c);
  c.state.addItem('ITEM_BULB'); c.state.addItem('ITEM_BULB');
  await r.run([{ ifCount: 'ITEM_BULB', atLeast: 3, then: [{ setFlag: 'FAIR_BULBS_IN' }], else: [{ setFlag: 'FAIR_SHED_DUG' }] }]);
  expect(c.state.hasFlag('FAIR_BULBS_IN')).toBe(false);
  c.state.addItem('ITEM_BULB');
  await r.run([{ ifCount: 'ITEM_BULB', atLeast: 3, then: [{ setFlag: 'FAIR_BULBS_IN' }] }]);
  expect(c.state.hasFlag('FAIR_BULBS_IN')).toBe(true);
});
