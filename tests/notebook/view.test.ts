import { test, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { notebookView } from '../../src/game/notebook/view';
import { GameStateModel } from '../../src/state/GameStateModel';
import { GOALS } from '../../src/game/levels/goals';
import { ALL_CLUE_IDS, ALL_NOTE_IDS } from '../../src/game/data/types';

const ru: Record<string, string> = JSON.parse(readFileSync(new URL('../../public/data/texts/ru.json', import.meta.url), 'utf8'));

test('7 ячеек улик, ненайденные пустые', () => {
  const s = new GameStateModel(); s.addClue('CLUE_FUR');
  const v = notebookView(s);
  expect(v.clues).toHaveLength(7);
  expect(v.clues[1]).toEqual({ id: 'CLUE_FUR' });
  expect(v.clues[0]).toEqual({ id: null });
});

test('цели: первая невыполненная и до трёх вперёд, плюс последняя выполненная', () => {
  const s = new GameStateModel(); s.setFlag('HOME_SPITZ_FREED');
  const v = notebookView(s);
  expect(v.goals[0]).toEqual({ key: 'goal.HOME_SPITZ_FREED', done: true });
  expect(v.goals.filter(g => !g.done).map(g => g.key)).toEqual(['goal.HOME_NOTEBOOK_GOT', 'goal.HOME_LEFT', 'goal.CHAPEL_BRIEFED']);
});

test('в начале игры — без выполненных', () => {
  const v = notebookView(new GameStateModel());
  expect(v.goals.every(g => !g.done)).toBe(true);
  expect(v.goals).toHaveLength(3);
});

test('записки — по порядку найденных из списка', () => {
  const s = new GameStateModel(); s.addNote('NOTE_M4'); s.addNote('NOTE_M1');
  expect(notebookView(s).notes).toEqual(['NOTE_M1', 'NOTE_M4']);
});

test('у каждой улики, записки и цели есть текст в ru.json', () => {
  for (const c of ALL_CLUE_IDS) { expect(ru[`clue.${c}.title`], c).toBeDefined(); expect(ru[`clue.${c}.text`], c).toBeDefined(); }
  for (const n of ALL_NOTE_IDS) expect(ru[`note.${n}`], n).toBeDefined();
  for (const g of GOALS) expect(ru[`goal.${g.flag}`], g.flag).toBeDefined();
  for (const t of ['goals', 'clues', 'notes']) expect(ru[`notebook.tab.${t}`], t).toBeDefined();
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
