import { expect, test } from 'vitest';
import { checkVisits, toggleVisit, VISIT_CARDS, VISITS, type Visit } from '../../src/puzzles/logic/visits';

test('порядок событий у купе единственный, ошибка называет противоречащую улику', () => {
  const permutations = (list: readonly Visit[]): Visit[][] => list.length < 2 ? [[...list]]
    : list.flatMap((x, i) => permutations(list.filter((_, j) => j !== i)).map(rest => [x, ...rest]));
  const right = permutations(VISITS).filter(order => checkVisits(order) === 'ok');
  expect(right).toEqual([[...VISITS]]);
  expect(checkVisits(['plombir', 'ledenchik', 'peacock', 'samovarova', 'fifa'])).toBe('photo');
  expect(checkVisits(['ledenchik', 'peacock', 'plombir', 'samovarova', 'fifa'])).toBe('tracks');
  expect(checkVisits(['ledenchik', 'plombir', 'samovarova', 'peacock', 'fifa'])).toBe('grumble');
  expect(checkVisits(['ledenchik', 'plombir', 'peacock', 'fifa', 'samovarova'])).toBe('teapot');
  expect(checkVisits(['ledenchik'])).toBe('incomplete');
  expect([...VISIT_CARDS].sort()).toEqual([...VISITS].sort());
  expect(checkVisits(VISIT_CARDS)).not.toBe('ok');
});

test('карточка встаёт в свободное место и снимается повторным нажатием', () => {
  let order = toggleVisit([], 'fifa');
  order = toggleVisit(order, 'peacock');
  expect(order.slice(0, 2)).toEqual(['fifa', 'peacock']);
  order = toggleVisit(order, 'fifa');
  expect(order[0]).toBeUndefined();
  expect(toggleVisit(order, 'plombir').slice(0, 2)).toEqual(['plombir', 'peacock']);
});
