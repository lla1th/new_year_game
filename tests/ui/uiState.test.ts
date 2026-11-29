import { test, expect } from 'vitest';
import { closeGameOverlays, uiState } from '../../src/ui/uiState';

test('при выходе в меню и новом старте карта и Блокнот закрываются, точка «новое» гаснет', () => {
  uiState.mapOpen = true; uiState.notebookOpen = true; uiState.notebookNew = true;
  closeGameOverlays();
  expect([uiState.mapOpen, uiState.notebookOpen, uiState.notebookNew]).toEqual([false, false, false]);
});
