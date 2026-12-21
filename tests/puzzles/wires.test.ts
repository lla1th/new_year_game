import { test, expect } from 'vitest';
import { WIRES_LEVEL, countSolutions, createWires, drawPath, emptyCells, isSolved, solveWires, extendWirePath, commitTouchPath, type Cell, type WireColor } from '../../src/puzzles/logic/wires';

test('короткое нажатие на клемму сохраняет уже проведённый провод', () => {
  const path = solution().red;
  const connected = drawPath(createWires(WIRES_LEVEL), 'red', path);
  expect(drawPath(connected, 'red', [path[0]])).toBe(connected);
});

const c = (r: number, k: number): Cell => ({ r, c: k });
const solution = () => solveWires(WIRES_LEVEL)!;

test('последовательные касания решают ту же схему, что и перетаскивание', () => {
  let state = createWires(WIRES_LEVEL);
  for (const pair of WIRES_LEVEL.pairs) {
    const [start, ...steps] = solution()[pair.color];
    let active = [start];
    for (const cell of steps) {
      active = extendWirePath(state, pair, active, cell);
      state = commitTouchPath(state, pair, active);
    }
    expect(active).toEqual(solution()[pair.color]);
  }
  expect(isSolved(state)).toBe(true);
});

test('касания запрещают скачки и препятствия, возвращение на старт освобождает провод', () => {
  const pair = WIRES_LEVEL.pairs[0];
  const [start, next] = solution().red;
  const empty = createWires(WIRES_LEVEL);
  expect(extendWirePath(empty, pair, [start], { r: 5, c: 5 })).toEqual([start]);
  expect(extendWirePath(empty, pair, [start], { r: 2, c: 0 })).toEqual([start]);
  const path = extendWirePath(empty, pair, [start], next);
  const state = commitTouchPath(empty, pair, path);
  const undone = extendWirePath(state, pair, path, start);
  expect(undone).toEqual([start]);
  expect(commitTouchPath(state, pair, undone).paths.red).toBeUndefined();
});
const solved = () => {
  let s = createWires(WIRES_LEVEL);
  for (const [color, cells] of Object.entries(solution()) as [WireColor, Cell[]][]) s = drawPath(s, color, cells);
  return s;
};

test('раскладка: три пары, концы не совпадают и не заклёпаны', () => {
  expect(WIRES_LEVEL.pairs.map(p => p.color)).toEqual(['red', 'yellow', 'blue']);
  const ends = WIRES_LEVEL.pairs.flatMap(p => [p.a, p.b]).map(x => `${x.r},${x.c}`);
  expect(new Set(ends).size).toBe(6);
  for (const b of WIRES_LEVEL.blocked ?? []) expect(ends).not.toContain(`${b.r},${b.c}`);
});

test('countSolutions(WIRES_LEVEL) === 1', () => expect(countSolutions(WIRES_LEVEL)).toBe(1));

test('решение из перебора принимается и закрывает всю панель', () => {
  const s = solved();
  expect(isSolved(s)).toBe(true);
  expect(emptyCells(s)).toEqual([]);
});

test('ни один провод в решении не является кратчайшим путём между своими концами', () => {
  for (const p of WIRES_LEVEL.pairs) {
    const path = solution()[p.color];
    const manhattan = Math.abs(p.a.r - p.b.r) + Math.abs(p.a.c - p.b.c);
    expect(path.length - 1).toBeGreaterThan(manhattan);
  }
});

test('путь через заклёпанную клетку отвергается', () => {
  const s = drawPath(createWires(WIRES_LEVEL), 'yellow', [c(1, 0), c(2, 0)]);
  expect(s.paths.yellow).toBeUndefined();
});

test('все три провода проведены, но клетка пуста → не решено', () => {
  // простые провода, не покрывающие панель: соединяем что получится и убеждаемся, что fillAll не засчитывает
  const sol = solution();
  let s = createWires(WIRES_LEVEL);
  for (const [color, cells] of Object.entries(sol) as [WireColor, Cell[]][]) s = drawPath(s, color, cells);
  // убираем покрытие: заменяем жёлтый на более короткий вариант, если он допустим
  const yellow = WIRES_LEVEL.pairs[1];
  const direct = drawPath({ ...s, paths: { ...s.paths, yellow: undefined } }, 'yellow', [yellow.a, c(1, 1), yellow.b]);
  if (direct.paths.yellow) { expect(isSolved(direct)).toBe(false); expect(emptyCells(direct).length).toBeGreaterThan(0); }
});

test('неполный провод — не решено; новый путь цвета заменяет старый', () => {
  let s = solved();
  const yellow = solution().yellow;
  s = drawPath(s, 'yellow', yellow.slice(0, 2));
  expect(isSolved(s)).toBe(false);
  s = drawPath(s, 'yellow', yellow);
  expect(isSolved(s)).toBe(true);
});

test('путь должен начинаться у своего конца и не заходить в чужие концы', () => {
  const s0 = createWires(WIRES_LEVEL);
  expect(drawPath(s0, 'blue', [c(3, 1), c(3, 2)]).paths.blue).toBeUndefined();
  expect(drawPath(s0, 'blue', [c(4, 0), c(5, 0)]).paths.blue).toBeUndefined();   // чужой конец (красная лампочка)
});

import { randomHamiltonPath, randomWiresLevel } from '../../src/puzzles/logic/wires';

function seededRng(seed: number) {
    let x = seed >>> 0 || 1;
    return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 2 ** 32; };
}

test('случайный путь проходит через все клетки по соседним', () => {
    const path = randomHamiltonPath(6, seededRng(3));
    expect(new Set(path.map(c => `${c.r},${c.c}`)).size).toBe(36);
    for (let i = 1; i < path.length; i++) expect(Math.abs(path[i].r - path[i - 1].r) + Math.abs(path[i].c - path[i - 1].c)).toBe(1);
});

test('случайные панели мини-игры решаемы и не тривиальны', () => {
    for (let seed = 1; seed <= 150; seed++) {
        const rng = seededRng(seed);
        const level = randomWiresLevel(seed % 6, rng);
        expect(level.fillAll).toBe(true);
        expect(level.pairs).toHaveLength(3);
        expect(new Set(level.pairs.map(p => p.color)).size).toBe(3);
        const ends = level.pairs.flatMap(p => [p.a, p.b]).concat(level.blocked ?? []).map(c => `${c.r},${c.c}`);
        expect(new Set(ends).size).toBe(ends.length);
        for (const { a, b } of level.pairs) expect(Math.abs(a.r - b.r) + Math.abs(a.c - b.c)).toBeGreaterThan(1);
        const solution = solveWires(level);
        expect(solution).not.toBeNull();
        let state = createWires(level);
        for (const pair of level.pairs) state = drawPath(state, pair.color, solution![pair.color]);
        expect(isSolved(state)).toBe(true);
    }
}, 60_000);
