import { expect, test } from 'vitest';
import { CAGE_START, cageAct } from '../../src/puzzles/logic/cage';

test('лай прогоняет близнецов один раз', () => {
  const chased = cageAct(CAGE_START, 'bark');
  expect(chased).toEqual({ state: { twinsGone: true, free: false }, line: 'chapel.cage.tictac_flee' });
  expect(cageAct(chased.state, 'bark')).toEqual({ state: chased.state });
});

test('собранный замок освобождает Ксюшу, дальше действия не обрабатываются', () => {
  const free = cageAct(cageAct(CAGE_START, 'bark').state, 'unlock');
  expect(free).toEqual({ state: { twinsGone: true, free: true }, line: 'chapel.cage.unlatch' });
  expect(cageAct(free.state, 'bark')).toEqual({ state: free.state });
});
