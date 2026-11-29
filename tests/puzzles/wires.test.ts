import { test, expect } from 'vitest';
import { WIRES_LEVEL, createWires, drawPath, isSolved, type Cell } from '../../src/puzzles/logic/wires';

const c = (r: number, k: number): Cell => ({ r, c: k });
// Решение раскладки (найдено перебором): синему приходится обходить всё поле по низу и справа.
const YELLOW = [c(0, 0), c(0, 1), c(0, 2), c(1, 2), c(1, 3), c(1, 4)];
const RED = [c(1, 0), c(1, 1), c(2, 1), c(3, 1), c(3, 2), c(3, 3)];
const BLUE = [c(2, 0), c(3, 0), c(4, 0), c(4, 1), c(4, 2), c(4, 3), c(4, 4), c(3, 4), c(2, 4), c(2, 3)];

test('раскладка: три пары, концы не совпадают', () => {
  expect(WIRES_LEVEL.pairs.map(p => p.color)).toEqual(['red', 'yellow', 'blue']);
  const ends = WIRES_LEVEL.pairs.flatMap(p => [p.a, p.b]).map(x => `${x.r},${x.c}`);
  expect(new Set(ends).size).toBe(6);
});

test('верный путь принимается', () => {
  const s = drawPath(createWires(WIRES_LEVEL), 'yellow', YELLOW);
  expect(s.paths.yellow).toEqual(YELLOW);
});

test('путь с разрывом или по диагонали отвергается', () => {
  const s0 = createWires(WIRES_LEVEL);
  expect(drawPath(s0, 'blue', [c(2, 0), c(2, 2), c(2, 3)]).paths.blue).toBeUndefined();
  expect(drawPath(s0, 'blue', [c(2, 0), c(3, 1)]).paths.blue).toBeUndefined();
});

test('путь должен начинаться у своего конца и не заходить в чужие концы', () => {
  const s0 = createWires(WIRES_LEVEL);
  expect(drawPath(s0, 'blue', [c(2, 1), c(2, 2), c(2, 3)]).paths.blue).toBeUndefined();
  expect(drawPath(s0, 'blue', [c(2, 0), c(1, 0)]).paths.blue).toBeUndefined();
});

test('пересечение с чужим проводом отвергается', () => {
  const s = drawPath(createWires(WIRES_LEVEL), 'red', RED);
  expect(drawPath(s, 'blue', [c(2, 0), c(2, 1), c(2, 2), c(2, 3)]).paths.blue).toBeUndefined();
});

test('новый путь цвета заменяет старый', () => {
  let s = drawPath(createWires(WIRES_LEVEL), 'blue', [c(2, 0), c(2, 1)]);
  s = drawPath(s, 'blue', BLUE);
  expect(s.paths.blue).toEqual(BLUE);
  expect(s.paths.blue).not.toContainEqual(c(2, 1));
});

test('три соединённые пары — решено; неполный провод — нет', () => {
  let s = createWires(WIRES_LEVEL);
  s = drawPath(s, 'yellow', YELLOW); s = drawPath(s, 'blue', BLUE);
  expect(isSolved(s)).toBe(false);
  s = drawPath(s, 'red', RED.slice(0, 3));
  expect(isSolved(s)).toBe(false);
  s = drawPath(s, 'red', RED);
  expect(isSolved(s)).toBe(true);
});
