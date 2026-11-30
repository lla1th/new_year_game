import { test, expect } from 'vitest';
import { judge, noteFor, presentCard, SUSPECTS } from '../../src/puzzles/logic/case';
import { GameStateModel } from '../../src/state/GameStateModel';

test('карточка «против» ломает, повтор — repeat, чужая — wrong', () => {
  const s = new GameStateModel();
  expect(presentCard(s, 'samovarova', 'CLUE_SALT')).toBe('confess');
  expect(presentCard(s, 'samovarova', 'CLUE_WRAPPER')).toBe('wrong');
  s.setFlag('EXP_SAMOVAROVA_CONFESSED');
  expect(presentCard(s, 'samovarova', 'CLUE_SALT')).toBe('repeat');
});

test('оправдание до признания не засчитывается', () => {
  const s = new GameStateModel();
  for (const x of SUSPECTS) expect(presentCard(s, x.id, x.alibi)).toBe('wrong');
  s.setFlag('EXP_FIFA_CONFESSED');
  expect(presentCard(s, 'fifa', 'CLUE_WATCH_STOPPED')).toBe('clear');
  s.setFlag('EXP_FIFA_CLEARED');
  expect(presentCard(s, 'fifa', 'CLUE_WATCH_STOPPED')).toBe('repeat');
});

test('вердикт: обвинённый — неверно, «никто» с тремя из четырёх — победа, с двумя или повторами — слабо', () => {
  expect(judge('plombir', ['CLUE_KETCHUP', 'CLUE_TEA', 'CLUE_SNOWFLAKE'])).toBe('wrong_accused');
  expect(judge(null, ['CLUE_KETCHUP', 'CLUE_TEA', 'CLUE_WATCH_STOPPED'])).toBe('win');
  expect(judge(null, ['CLUE_KETCHUP', 'CLUE_TEA', 'CLUE_SALT'])).toBe('weak');
  expect(judge(null, ['CLUE_TEA', 'CLUE_TEA', 'CLUE_TEA'])).toBe('weak');
});

test('записка по роду обвинённого', () => {
  expect(noteFor('fifa')).toBe('NOTE_M2F');
  expect(noteFor('peacock')).toBe('NOTE_M2');
});
