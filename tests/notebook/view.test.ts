import { test, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { notebookView } from '../../src/game/notebook/view';
import { GameStateModel } from '../../src/state/GameStateModel';
import { ALL_CLUE_IDS } from '../../src/game/data/types';

const ru: Record<string, string> = JSON.parse(readFileSync(new URL('../../public/data/texts/ru.json', import.meta.url), 'utf8'));

test('7 ячеек улик, ненайденные пустые', () => {
  const s = new GameStateModel(); s.addClue('CLUE_FUR');
  const v = notebookView(s);
  expect(v.clues).toHaveLength(7);
  expect(v.clues[1]).toEqual({ id: 'CLUE_FUR' });
  expect(v.clues[0]).toEqual({ id: null });
});

test('вкладка «Убийство?» — только пока идёт расследование в экспрессе', () => {
  const s = new GameStateModel();
  expect(notebookView(s).murderOpen).toBe(false);
  s.setFlag('EXPRESS_ENTERED'); s.addClue('CLUE_STAIN');
  expect(notebookView(s).murderOpen).toBe(true);
  expect(notebookView(s).express).toEqual(['CLUE_STAIN']);
  s.setFlag('EXPRESS_SOLVED');
  expect(notebookView(s).murderOpen).toBe(false);
});

test('в «Уликах» только поиск Духа — карточек экспресса там нет', () => {
  const s = new GameStateModel(); s.addClue('CLUE_STAIN'); s.addClue('CLUE_FUR');
  expect(notebookView(s).clues.filter(c => c.id).map(c => c.id)).toEqual(['CLUE_FUR']);
});

test('у каждой улики и вкладки есть текст в ru.json', () => {
  for (const c of ALL_CLUE_IDS) { expect(ru[`clue.${c}.title`], c).toBeDefined(); expect(ru[`clue.${c}.text`], c).toBeDefined(); }
  for (const t of ['diary', 'clues', 'murder', 'album']) expect(ru[`notebook.tab.${t}`], t).toBeDefined();
});

test('дневник показывает пройденные этапы по порядку и не раскрывает будущие записи', () => {
  const state = new GameStateModel();
  expect(notebookView(state).diary).toEqual([]);

  state.setFlag('CHAPEL_BRIEFED');
  state.setFlag('HOME_NOTEBOOK_GOT');
  expect(notebookView(state).diary.map(entry => entry.id)).toEqual(['home', 'snail']);

  state.setFlag('EXPRESS_SOLVED');
  expect(notebookView(state).diary.map(entry => entry.id)).toEqual(['home', 'snail', 'express']);
});
