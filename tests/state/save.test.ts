import { test, expect } from 'vitest';
import { GameStateModel } from '../../src/state/GameStateModel';
import { loadGame, saveGame } from '../../src/state/SaveService';

function memStorage(init: Record<string, string>): Storage {
  const m = new Map(Object.entries(init));
  return {
    get length() { return m.size; },
    clear: () => m.clear(),
    getItem: k => m.get(k) ?? null,
    key: i => [...m.keys()][i] ?? null,
    removeItem: k => { m.delete(k); },
    setItem: (k, v) => { m.set(k, v); },
  };
}

test('сохранение v1 (version 2) отбрасывается', () => {
  const st = memStorage({ 'onye-save-v1': JSON.stringify({ version: 2, levelId: 'L03', screenId: null, flags: {}, inventory: [], parts: [], completed: false, savedAt: 'x', spitzName: null, talksSeen: [] }) });
  expect(loadGame(st)).toBeNull();
});

test('v3 сохраняется и читается без потерь', () => {
  const s = new GameStateModel();
  s.levelId = 'SQUARE'; s.addClue('CLUE_CAT_HAT'); s.addNote('NOTE_M1'); s.addItem('ITEM_BULB'); s.addItem('ITEM_BULB');
  const st = memStorage({});
  saveGame(s.toSaveData(new Date(0)), st);
  const t = new GameStateModel();
  t.loadFrom(loadGame(st)!);
  expect([t.levelId, t.clues, t.notes, t.itemCount('ITEM_BULB')]).toEqual(['SQUARE', ['CLUE_CAT_HAT'], ['NOTE_M1'], 2]);
});

test('неизвестная улика в сохранении → null', () => {
  const s = new GameStateModel();
  const d = { ...s.toSaveData(new Date(0)), clues: ['CLUE_X'] };
  expect(loadGame(memStorage({ 'onye-save-v1': JSON.stringify(d) }))).toBeNull();
});

test('неизвестный район в сохранении → null', () => {
  const s = new GameStateModel();
  const d = { ...s.toSaveData(new Date(0)), levelId: 'L03' };
  expect(loadGame(memStorage({ 'onye-save-v1': JSON.stringify(d) }))).toBeNull();
});

test('старое сохранение: ITEM_WHEEL → ITEM_SLEIGH_KEY, удалённые флаги и неизвестные предметы отбрасываются', () => {
  const s = new GameStateModel();
  const d = { ...s.toSaveData(new Date(0)), inventory: ['ITEM_WHEEL', 'ITEM_OLD_THING'], flags: { SLEIGH_MOVED: true, FAIR_SPARE_BULB_TAKEN: true } };
  const loaded = loadGame(memStorage({ 'onye-save-v1': JSON.stringify(d) }));
  expect(loaded).not.toBeNull();
  expect(loaded!.inventory).toEqual(['ITEM_SLEIGH_KEY']);
  expect(loaded!.flags).toEqual({ SLEIGH_MOVED: true });
});
test('старое сохранение: ITEM_WHEEL при уже имеющемся ключе не дублируется', () => {
  const s = new GameStateModel();
  const d = { ...s.toSaveData(new Date(0)), inventory: ['ITEM_SLEIGH_KEY', 'ITEM_WHEEL'] };
  expect(loadGame(memStorage({ 'onye-save-v1': JSON.stringify(d) }))!.inventory).toEqual(['ITEM_SLEIGH_KEY']);
});
