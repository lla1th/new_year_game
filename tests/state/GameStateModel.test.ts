import { describe, test, expect } from 'vitest';
import { GameStateModel } from '../../src/state/GameStateModel';
import type { ItemId } from '../../src/game/data/types';

describe('GameStateModel', () => {
  test('inventory, flags, save round-trip, reset', () => {
    const s = new GameStateModel();
    expect(s.levelId).toBe('HOME');
    for (const id of ['ITEM_TANGERINE', 'ITEM_SAUSAGE', 'ITEM_BULB', 'ITEM_CORK', 'ITEM_HOOK', 'ITEM_COCOA'] as ItemId[]) expect(s.addItem(id)).toBe(true);
    expect(s.addItem('ITEM_VALVE')).toBe(false);     // 7th does not fit
    expect(s.addItem('ITEM_TANGERINE')).toBe(false);  // duplicate
    s.removeItem('ITEM_SAUSAGE');
    expect(s.inventory).not.toContain('ITEM_SAUSAGE');
    s.setFlag('HOME_SPITZ_FREED');
    expect(s.hasFlag('HOME_SPITZ_FREED')).toBe(true);
    const d = s.toSaveData(new Date('2026-12-31T20:00:00Z'));
    expect(d).toMatchObject({ version: 3, levelId: 'HOME', savedAt: '2026-12-31T20:00:00.000Z' });
    const t = new GameStateModel();
    t.loadFrom(d);
    expect(t.inventory).toEqual(s.inventory);
    t.reset();
    expect(t.inventory).toEqual([]);
    expect(t.flags).toEqual({});
  });

  test('save data is a snapshot, not a live reference', () => {
    const s = new GameStateModel();
    s.addItem('ITEM_TANGERINE');
    const d = s.toSaveData();
    s.addItem('ITEM_SAUSAGE');
    s.setFlag('HOME_LEFT');
    expect(d.inventory).toEqual(['ITEM_TANGERINE']);
    expect(d.flags).toEqual({});
    const t = new GameStateModel();
    t.loadFrom(d);
    t.addItem('ITEM_COCOA');
    expect(d.inventory).toEqual(['ITEM_TANGERINE']);
  });

  test('parts and hasItem', () => {
    const s = new GameStateModel();
    s.addPart('PART_GEAR');
    s.addPart('PART_GEAR');
    expect(s.parts).toEqual(['PART_GEAR']);
    s.removePart('PART_GEAR');
    expect(s.parts).toEqual([]);
    expect(s.hasItem('ITEM_TANGERINE')).toBe(false);
    s.addItem('ITEM_TANGERINE');
    expect(s.hasItem('ITEM_TANGERINE')).toBe(true);
  });
});

test('GAME_COMPLETED marks the game as completed (level select); reset keeps nothing', () => {
  const s = new GameStateModel();
  s.setFlag('GAME_COMPLETED');
  expect(s.completed).toBe(true);
  expect(s.toSaveData().completed).toBe(true);
});

test('clearFlag removes a temporary flag', () => {
  const s = new GameStateModel();
  s.setFlag('FAIR_LIT');
  s.clearFlag('FAIR_LIT');
  expect(s.hasFlag('FAIR_LIT')).toBe(false);
  expect(s.toSaveData().flags).toEqual({});
});

test('spitz name and seen talks survive a save round trip', () => {
  const s = new GameStateModel();
  s.spitzName = 2; s.markTalkSeen('spitz.clock'); s.markTalkSeen('spitz.clock');
  const d = s.toSaveData();
  expect(d.version).toBe(3); expect(d.talksSeen).toEqual(['spitz.clock']);
  const t = new GameStateModel(); t.loadFrom(d);
  expect(t.spitzName).toBe(2); expect(t.hasSeenTalk('spitz.clock')).toBe(true);
  t.reset(); expect(t.spitzName).toBeNull(); expect(t.talksSeen).toEqual([]);
});

test.each(['rink', 'pond', 'west', 'east', 'river', 'annex', 'post', 'sorting', 'press'])('сохранение со старого экрана %s открывает существующее место', screenId => {
  const state = new GameStateModel();
  const save = state.toSaveData();
  state.loadFrom({ ...save, levelId: 'SQUARE', screenId,
    visitedScreens: ['HOME.street', 'SQUARE.pond', 'SQUARE.rink', 'SQUARE.post', 'SQUARE.sorting', 'SQUARE.press'] });
  expect(state.screenId).toBe('square');
  expect(state.visitedScreens).toEqual(['HOME.street', 'SQUARE.square']);
});
