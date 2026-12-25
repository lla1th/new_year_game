import { describe, test, expect } from 'vitest';
import { GameStateModel } from '../../src/state/GameStateModel';
import {
  SAVE_KEY, SETTINGS_KEY, FROST_PROGRESS_KEY, DEFAULT_SETTINGS, saveGame, loadGame, clearSave, loadSettings, saveSettings,
  loadFrostProgress, saveFrostProgress, loadArcadeGalleryScores, saveArcadeGalleryScores, type FrostProgress,
} from '../../src/state/SaveService';
import { freshTiles, startGoal, HORIZONTAL } from '../../src/puzzles/logic/frost';

function fakeStorage(): Storage {
  const m = new Map<string, string>();
  return {
    get length() { return m.size; },
    clear: () => m.clear(),
    getItem: (k: string) => (m.has(k) ? m.get(k)! : null),
    key: (i: number) => [...m.keys()][i] ?? null,
    removeItem: (k: string) => { m.delete(k); },
    setItem: (k: string, v: string) => { m.set(k, String(v)); },
  };
}

test('старое купе суфлёра переносится в открытое купе Белопера', () => {
  const fake = fakeStorage();
  const state = new GameStateModel();
  state.setFlag('EXP_GROMOV_BOOK');
  saveGame({ ...state.toSaveData(), levelId: 'STATION', screenId: 'gromov' }, fake);
  const save = loadGame(fake);
  expect(save?.screenId).toBe('peacock');
  expect(save?.flags.EXP_DOOR_PEACOCK).toBe(true);
  expect(save?.flags.EXP_GROMOV_BOOK).toBe(true);
});

describe('SaveService', () => {
  const s = new GameStateModel();
  s.addItem('ITEM_TANGERINE');
  s.setFlag('HOME_SPITZ_FREED');
  const d = s.toSaveData(new Date('2026-12-31T20:00:00Z'));

  test('save / load / corrupted / wrong version', () => {
    const fake = fakeStorage();
    expect(loadGame(fake)).toBeNull();
    saveGame(d, fake);
    expect(loadGame(fake)).toEqual(d);
    fake.setItem(SAVE_KEY, '{oops');
    expect(loadGame(fake)).toBeNull();
    fake.setItem(SAVE_KEY, JSON.stringify({ ...d, version: 4 }));
    expect(loadGame(fake)).toBeNull();
  });

  test('a version 1 save is ignored', () => {
    const fake = fakeStorage();
    fake.setItem(SAVE_KEY, JSON.stringify({ version: 1, levelId: 'L03', screenId: null, flags: {}, inventory: [], parts: [], completed: false, savedAt: '' }));
    expect(loadGame(fake)).toBeNull();
  });

  test('уже полученные украшения не возвращаются на карту после загрузки', () => {
    const fake = fakeStorage();
    saveGame({ ...d, inventory: ['ITEM_GIFT_STAR', 'ITEM_GIFT_WHEEL', 'ITEM_GIFT_HAT'] }, fake);
    const loaded = loadGame(fake)!;
    expect(loaded.flags.FAIR_GIFT_STAR_GONE).toBe(true);
    expect(loaded.flags.SQUARE_GIFT_BELL_GONE).toBeUndefined();
    expect(loaded.flags.FACTORY_GIFT_WHEEL_GONE).toBe(true);
    expect(loaded.flags.FAIR_GIFT_HAT_GONE).toBe(true);
    expect(loaded.inventory).toEqual(['ITEM_GIFT_STAR', 'ITEM_GIFT_WHEEL', 'ITEM_GIFT_HAT']);
    saveGame({ ...d, flags: { FACTORY_RECONCILED: true } }, fake);
    expect(loadGame(fake)?.flags).toMatchObject({
      FAIR_GIFT_STAR_GONE: true, SQUARE_GIFT_BELL_GONE: true, FACTORY_GIFT_WHEEL_GONE: true, FAIR_GIFT_HAT_GONE: true,
    });
  });

  test('сохранение после старой поездки не возвращает целые сани в переулок', () => {
    const fake = fakeStorage();
    saveGame({ ...d, flags: { ...d.flags, FACTORY_PRYANYA_RODE: true } }, fake);
    expect(loadGame(fake)?.flags.FACTORY_SLEIGH_DEPARTED).toBe(true);
  });

  test('invalid spitzName / talksSeen → null', () => {
    const fake = fakeStorage();
    fake.setItem(SAVE_KEY, JSON.stringify({ ...d, spitzName: 3 }));
    expect(loadGame(fake)).toBeNull();
    fake.setItem(SAVE_KEY, JSON.stringify({ ...d, talksSeen: 'x' }));
    expect(loadGame(fake)).toBeNull();
  });

  test('structurally invalid save → null', () => {
    const fake = fakeStorage();
    fake.setItem(SAVE_KEY, JSON.stringify({ ...d, levelId: 'L99' }));
    expect(loadGame(fake)).toBeNull();
    fake.setItem(SAVE_KEY, JSON.stringify({ ...d, inventory: 'x' }));
    expect(loadGame(fake)).toBeNull();
    fake.setItem(SAVE_KEY, 'null');
    expect(loadGame(fake)).toBeNull();
  });

  test('clearSave', () => {
    const fake = fakeStorage();
    saveGame(d, fake);
    clearSave(fake);
    expect(loadGame(fake)).toBeNull();
  });

  test('сохраняет поле, истраченные ходы и незаконченный каскад отдельно от сюжета', () => {
    const fake = fakeStorage();
    const initialGoal = startGoal(1);
    const progress: FrostProgress = {
      stage: 7, kind: 1, moveLimit: 17, moves: 6, tiles: freshTiles(), stock: [0, 1, 2],
      initialGoal, goal: { ...initialGoal, stars: 2, gifts: 1 }, refillSeed: 0xffffffff,
      pending: { hits: new Set([0, 1, 2, 3]), rewards: new Map([[1, HORIZONTAL]]), message: '' },
    };
    saveGame(d, fake);
    saveFrostProgress(progress, fake);
    expect(loadFrostProgress(fake)).toEqual(progress);
    expect(loadGame(fake)).toEqual(d);
    clearSave(fake);
    expect(loadFrostProgress(fake)).toEqual(progress);
    saveFrostProgress({ ...progress, pending: undefined, moves: 0 }, fake);
    expect(loadFrostProgress(fake)).toMatchObject({ moves: 0, tiles: progress.tiles });
    fake.setItem(FROST_PROGRESS_KEY, JSON.stringify({ ...progress, tiles: [0] }));
    expect(loadFrostProgress(fake)).toBeNull();
  });

  test('результат тира в мини-играх обновляет только личные рекорды', () => {
    const fake = fakeStorage();
    saveGame(d, fake);
    saveArcadeGalleryScores({ lanterns: 1500 }, fake);
    saveArcadeGalleryScores({ lanterns: 1200, sleigh: 2301 }, fake);
    expect(loadArcadeGalleryScores(fake)).toEqual({ lanterns: 1500, sleigh: 2301 });
    expect(loadGame(fake)).toEqual(d);
  });

  test('settings: defaults for missing fields, round-trip, garbage', () => {
    const fake = fakeStorage();
    expect(loadSettings(fake)).toEqual(DEFAULT_SETTINGS);
    fake.setItem(SETTINGS_KEY, JSON.stringify({ musicVolume: 10 }));
    expect(loadSettings(fake)).toEqual({ ...DEFAULT_SETTINGS, musicVolume: 10 });
    saveSettings({ ...DEFAULT_SETTINGS, textSpeed: 'fast' }, fake);
    expect(loadSettings(fake).textSpeed).toBe('fast');
    fake.setItem(SETTINGS_KEY, '{bad');
    expect(loadSettings(fake)).toEqual(DEFAULT_SETTINGS);
    fake.setItem(SETTINGS_KEY, JSON.stringify({ musicVolume: 'loud', textSpeed: 'warp' }));
    expect(loadSettings(fake)).toEqual(DEFAULT_SETTINGS);
  });

  test('storage that throws (private mode) does not break the game', () => {
    const broken = { ...fakeStorage(), getItem: () => { throw new Error('denied'); }, setItem: () => { throw new Error('denied'); } } as Storage;
    expect(loadGame(broken)).toBeNull();
    expect(() => saveGame(d, broken)).not.toThrow();
    expect(loadSettings(broken)).toEqual(DEFAULT_SETTINGS);
  });
});

test('экспресс возвращает потерянные при выдаче предметы, не дублируя использованные', () => {
  const storage = fakeStorage();
  const state = new GameStateModel();
  state.levelId = 'STATION';
  state.setFlag('EXP_GROMOV_LIST');
  state.setFlag('EXP_GROMOV_FOIL');
  state.setFlag('EXP_FEATHER_TAKEN');
  state.addItem('ITEM_FEATHER');
  saveGame(state.toSaveData(), storage);
  expect(loadGame(storage)?.flags).toEqual({ EXP_FEATHER_TAKEN: true });
  state.setFlag('EXP_GROMOV_NAME');
  state.setFlag('EXP_GROMOV_LIPSTICK');
  saveGame(state.toSaveData(), storage);
  expect(loadGame(storage)?.flags).toEqual(state.flags);
});
