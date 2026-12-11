import { test, expect } from 'vitest';
import { GameStateModel } from '../../src/state/GameStateModel';

test('лампочки складываются в одну ячейку', () => {
  const s = new GameStateModel();
  s.addItem('ITEM_BULB'); s.addItem('ITEM_BULB'); s.addItem('ITEM_TANGERINE');
  expect(s.itemCount('ITEM_BULB')).toBe(2);
  s.removeItem('ITEM_BULB');
  expect(s.itemCount('ITEM_BULB')).toBe(1);
});

test('лимит 6 по уникальным предметам', () => {
  const s = new GameStateModel();
  for (const i of ['ITEM_TANGERINE', 'ITEM_CORK', 'ITEM_COCOA', 'ITEM_HOOK', 'ITEM_SHOVEL', 'ITEM_STAR'] as const) s.addItem(i);
  expect(s.addItem('ITEM_VALVE')).toBe(false);
  expect(s.addItem('ITEM_BULB')).toBe(false);
});

test('обычный предмет не дублируется', () => {
  const s = new GameStateModel();
  expect(s.addItem('ITEM_CORK')).toBe(true);
  expect(s.addItem('ITEM_CORK')).toBe(false);
  expect(s.itemCount('ITEM_CORK')).toBe(1);
});

test('улики не дублируются', () => {
  const s = new GameStateModel();
  expect(s.addClue('CLUE_FUR')).toBe(true);
  expect(s.addClue('CLUE_FUR')).toBe(false);
  expect(s.clues).toEqual(['CLUE_FUR']);
  expect(s.hasClue('CLUE_FUR')).toBe(true);
});

test('записки сохраняются по одной', () => {
  const s = new GameStateModel();
  s.addNote('NOTE_M1'); s.addNote('NOTE_M1');
  expect(s.notes).toEqual(['NOTE_M1']);
});

test('reset → HOME, пустые улики и записки', () => {
  const s = new GameStateModel();
  s.levelId = 'FAIR'; s.addClue('CLUE_FUR'); s.addNote('NOTE_M1');
  s.reset();
  expect([s.levelId, s.clues, s.notes]).toEqual(['HOME', [], []]);
});
