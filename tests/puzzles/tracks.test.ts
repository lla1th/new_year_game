import { expect, test } from 'vitest';
import { canChoose, canSniff, choose, clearSpot, createTracks, FORKS, SIDES, sniff, type Fork, type Side, type TracksState } from '../../src/puzzles/logic/tracks';

const clearTwo = (state: TracksState, side: Side) => clearSpot(clearSpot(state, side, 0), side, 3);

test('верные стороны прежние: право, лево, прямо — и верна ровно одна тропа', () => {
  expect(([1, 2, 3] as Fork[]).map(f => FORKS[f].answer)).toEqual(['right', 'left', 'ahead']);
  for (const fork of [1, 2, 3] as Fork[]) {
    const solved = SIDES.filter(side => choose(clearTwo(createTracks(fork), side), side).solved);
    expect(solved).toEqual([FORKS[fork].answer]);
  }
});

test('выбрать тропу можно только с двумя расчищенными следами', () => {
  const start = createTracks(1);
  expect(choose(start, 'right')).toBe(start);
  const one = clearSpot(start, 'right', 2);
  expect(canChoose(one, 'right')).toBe(false);
  expect(clearSpot(one, 'right', 2)).toBe(one);        // тот же след дважды не считается
  expect(clearSpot(one, 'right', 99)).toBe(one);
  expect(canChoose(clearSpot(one, 'right', 4), 'right')).toBe(true);
  expect(canChoose(clearSpot(one, 'right', 4), 'left')).toBe(false);
});

test('ошибка объясняет, чьи это следы, и не прячет расчищенное', () => {
  const cases: [Fork, Side, string][] = [[1, 'left', 'hare'], [1, 'ahead', 'crow'], [2, 'ahead', 'dog'], [2, 'right', 'fox'], [3, 'left', 'toward'], [3, 'right', 'sled']];
  for (const [fork, side, reason] of cases) {
    const before = clearTwo(createTracks(fork), side);
    const after = choose(before, side);
    expect(after).toMatchObject({ solved: false, reason, rejected: [side] });
    expect(after.cleared).toEqual(before.cleared);
    expect(choose(after, side)).toBe(after);
  }
});

test('шпиц один раз убирает лишнюю тропу и никогда — верную', () => {
  for (const fork of [1, 2, 3] as Fork[]) {
    const helped = sniff(createTracks(fork));
    expect(helped.rejected).toHaveLength(1);
    expect(helped.rejected).not.toContain(FORKS[fork].answer);
    expect(canSniff(helped)).toBe(false);
    expect(sniff(helped)).toBe(helped);
  }
});
