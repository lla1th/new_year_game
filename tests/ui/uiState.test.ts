import { test, expect } from 'vitest';
import { blocksAchievementToast, closeGameOverlays, uiState } from '../../src/ui/uiState';

test('при выходе в меню и новом старте карта и Блокнот закрываются, точка «новое» гаснет', () => {
  uiState.mapOpen = true; uiState.notebookOpen = true; uiState.notebookNew = true;
  closeGameOverlays();
  expect([uiState.mapOpen, uiState.notebookOpen, uiState.notebookNew]).toEqual([false, false, false]);
});

test('ачивки ждут закрытия реплик и игровых окон', () => {
  const idle = { dialogActive: false, paused: false, notebookOpen: false, mapOpen: false, puzzleOpen: false, nameOpen: false, talkId: null };
  expect(blocksAchievementToast(idle)).toBe(false);
  for (const key of ['dialogActive', 'paused', 'notebookOpen', 'mapOpen', 'puzzleOpen', 'nameOpen'] as const) {
    expect(blocksAchievementToast({ ...idle, [key]: true }), key).toBe(true);
  }
  expect(blocksAchievementToast({ ...idle, talkId: 'snail' })).toBe(true);
  expect(blocksAchievementToast(idle)).toBe(false);
});
