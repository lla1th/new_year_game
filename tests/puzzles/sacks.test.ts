import { expect, test } from 'vitest';
import { CAPACITY, CART, createSacks, PALLETS, press, resetSacks, solveSacks, TAGS, type SacksState } from '../../src/puzzles/logic/sacks';

const move = (state: SacksState, from: number, to: number) => press(press(state, from), to);

test('начальный расклад решается за 10 ходов, и решение собирает сахар на тележке', () => {
  let state = createSacks();
  const path = solveSacks(state.places);
  expect(path).toHaveLength(10);
  for (const { from, to } of path) {
    expect(state.solved).toBe(false);
    state = move(state, from, to);
  }
  expect(state).toMatchObject({ solved: true, moves: 10 });
  expect(state.places[CART].map(s => s.kind)).toEqual(['sugar', 'sugar', 'sugar']);
  expect(press(state, 0)).toBe(state);
});

test('из любого случайного положения остаётся решение: тупиков нет', () => {
  let state = createSacks(), seed = 7;
  for (let i = 0; i < 60 && !state.solved; i++) {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    state = move(state, seed % 4, (seed >> 8) % 4);
    if (state.held !== null) state = press(state, state.held);
    if (i % 12 === 0 && !state.solved) expect(solveSacks(state.places).length).toBeGreaterThan(0);
  }
});

test('поднятый мешок можно вернуть, на полное место он не встаёт, пустое не поднимается', () => {
  const start = createSacks();
  expect(press(start, CART)).toBe(start);
  const held = press(start, 0);
  expect(held.held).toBe(0);
  expect(press(held, 1)).toBe(held);
  expect(press(held, 0)).toMatchObject({ held: null, moves: 0 });
  expect(start.places.slice(0, PALLETS).every(p => p.length === CAPACITY)).toBe(true);
});

test('рисунок виден у верхних; у нижнего — после подъёма, и «Сначала» этого не забывает', () => {
  const start = createSacks();
  expect(start.seen).toHaveLength(PALLETS);
  const lifted = press(move(start, 0, CART), 0);
  expect(lifted.seen).toHaveLength(PALLETS + 1);
  const again = resetSacks(lifted);
  expect(again.places).toEqual(start.places);
  expect(again.seen).toEqual(lifted.seen);
  expect(again).toMatchObject({ held: null, moves: 1 });
});

test('каждая табличка врёт про нижний мешок', () => {
  createSacks().places.slice(0, PALLETS).forEach((p, i) => expect(TAGS[i]).not.toBe(p[0].kind));
});
