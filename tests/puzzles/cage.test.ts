import { expect, test } from 'vitest';
import { CAGE_START, cageAct, type CageAction, type CageState } from '../../src/puzzles/logic/cage';

const run = (...actions: CageAction[]): CageState =>
  actions.reduce((state, action) => cageAct(state, action).state, CAGE_START);

test('к щеколде ведёт последовательность осмотр → ящик → подъём → лай → стопор', () => {
  const ready = run('sniff', 'moveBox', 'climb', 'bark');
  expect(ready).toMatchObject({ sniffed: true, boxMoved: true, onTop: true, twinsGone: true, free: false });
  expect(cageAct(ready, 'pull').state.free).toBe(true);
});

test('ящик нельзя переставить без осмотра, а подняться без ящика', () => {
  expect(cageAct(CAGE_START, 'moveBox')).toMatchObject({ state: CAGE_START, line: 'chapel.cage.check_latch' });
  expect(cageAct(run('sniff'), 'climb')).toMatchObject({ line: 'chapel.cage.too_high' });
});

test('лай с пола не прогоняет близнецов, а со стопором нельзя справиться, пока они держат его', () => {
  expect(cageAct(CAGE_START, 'bark')).toMatchObject({ state: CAGE_START, line: 'chapel.cage.bark_floor' });
  expect(cageAct(run('sniff', 'moveBox', 'climb'), 'pull')).toMatchObject({ line: 'chapel.cage.pull_denied' });
});

test('спуск сохраняет положение ящика и прогон близнецов, но стопор с пола не достать', () => {
  const floor = run('sniff', 'moveBox', 'climb', 'bark', 'descend');
  expect(floor).toMatchObject({ boxMoved: true, onTop: false, twinsGone: true, free: false });
  expect(cageAct(floor, 'pull')).toMatchObject({ state: floor, line: 'chapel.cage.pull_floor' });
  expect(run('sniff', 'moveBox', 'climb', 'bark', 'descend', 'climb', 'pull').free).toBe(true);
});

test('завершённый эпизод повторно не обрабатывает действия', () => {
  const solved = run('sniff', 'moveBox', 'climb', 'bark', 'pull');
  expect(cageAct(solved, 'pull')).toEqual({ state: solved });
});
