import { test, expect } from 'vitest';
import { canPlace, lockState, solutions, spin, meshes, overlaps, boltReleased, GEARS_LEVEL, INITIAL_RINGS, turnRing, type GearsLevel, type GearSize, type Ring } from '../../src/puzzles/logic/gears';

const L: GearsLevel = {
  pegs: [{ id: 'D', x: 0, y: 0 }, { id: 'A', x: 3, y: 0 }, { id: 'B', x: 3, y: 4 }, { id: 'C', x: 6, y: 0 }, { id: 'L', x: 8, y: 0 }, { id: 'X', x: 1, y: 0 }],
  driver: { peg: 'D', size: 2 }, lock: { peg: 'L', size: 2 }, blocked: ['B'], spares: [1, 1, 2, 3], unlockDir: 1,
};

test('зацепление и перекрытие', () => {
  expect(meshes({ id: 'a', x: 0, y: 0 }, 2, { id: 'b', x: 3, y: 0 }, 1)).toBe(true);
  expect(meshes({ id: 'a', x: 0, y: 0 }, 2, { id: 'b', x: 4, y: 0 }, 1)).toBe(false);
  expect(overlaps({ id: 'a', x: 0, y: 0 }, 2, { id: 'b', x: 2, y: 0 }, 1)).toBe(true);
  expect(overlaps({ id: 'a', x: 0, y: 0 }, 2, { id: 'b', x: 3, y: 0 }, 1)).toBe(false);
});
test('соседние крутятся в разные стороны', () => {
  const r = spin(L, { A: 1 });
  expect(r.kind).toBe('ok');
  if (r.kind === 'ok') { expect(r.dir.get('D')).toBe(1); expect(r.dir.get('A')).toBe(-1); }
});
test('треугольник из трёх зацепленных → jam', () => {
  const tri: GearsLevel = {
    pegs: [{ id: 'D', x: 0, y: 0 }, { id: 'A', x: 3, y: 0 }, { id: 'B', x: 3, y: 4 }, { id: 'L', x: 20, y: 20 }],
    driver: { peg: 'D', size: 2 }, lock: { peg: 'L', size: 2 }, blocked: [], spares: [1, 3], unlockDir: 1,
  };
  // D(2) – A(1): dist 3 ✓; D(2) – B(3): dist 5 ✓; A(1) – B(3): dist 4 ✓ → цикл из трёх
  expect(spin(tri, { A: 1, B: 3 }).kind).toBe('jam');
  expect(lockState(tri, { A: 1, B: 3 })).toBe('jam');
});
test('canPlace: blocked, занятое, перекрытие, исчерпанные запасные', () => {
  expect(canPlace(L, {}, 'B', 1)).toBe(false);         // гнездо украденной
  expect(canPlace(L, {}, 'A', 1)).toBe(true);
  expect(canPlace(L, { A: 1 }, 'A', 1)).toBe(false);   // занято
  expect(canPlace(L, {}, 'X', 1)).toBe(false);         // перекрывает ведущую
  expect(canPlace(L, { A: 3 }, 'C', 3)).toBe(false);   // большая только одна
  expect(canPlace(L, { A: 1, C: 1 }, 'A', 1)).toBe(false);
  expect(canPlace(L, {}, 'D', 1)).toBe(false);         // под ведущей
});
test('lockState: пусто — still', () => expect(lockState(GEARS_LEVEL, {})).toBe('still'));

test('GEARS_LEVEL: 1–2 решения, ни одно не использует все 4, есть более короткая «неверная» расстановка', () => {
  const sol = solutions(GEARS_LEVEL);
  expect(sol.length).toBeGreaterThanOrEqual(1);
  expect(sol.length).toBeLessThanOrEqual(2);
  for (const s of sol) { expect(Object.keys(s).length).toBeLessThan(4); expect(lockState(GEARS_LEVEL, s)).toBe('open'); }
  const minSol = Math.min(...sol.map(s => Object.keys(s).length));
  const free = GEARS_LEVEL.pegs.map(p => p.id).filter(id => !GEARS_LEVEL.blocked.includes(id) && id !== 'D' && id !== 'L');
  let wrongShorter = false;
  const walk = (i: number, p: Record<string, GearSize>) => {
    if (i === free.length) { if (Object.keys(p).length && Object.keys(p).length < minSol && lockState(GEARS_LEVEL, p) === 'wrong') wrongShorter = true; return; }
    walk(i + 1, p);
    for (const s of [1, 2, 3] as GearSize[]) { if (!canPlace(GEARS_LEVEL, p, free[i], s)) continue; p[free[i]] = s; walk(i + 1, p); delete p[free[i]]; }
  };
  walk(0, {});
  expect(wrongShorter).toBe(true);
});


test('кольца увлекают следующее внутрь, а внутреннее крутит все три', () => {
  expect(turnRing([5, 5, 5], 0)).toEqual([0, 0, 5]);
  expect(turnRing([5, 5, 5], 1)).toEqual([5, 0, 0]);
  expect(turnRing([5, 5, 5], 2)).toEqual([0, 0, 0]);
});

test('засов свободен только при трёх совпавших выемках', () => {
  const moves: Ring[] = [0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2];
  let offsets = INITIAL_RINGS;
  for (const ring of moves) {
    expect(boltReleased(offsets)).toBe(false);
    offsets = turnRing(offsets, ring);
  }
  expect(boltReleased(offsets)).toBe(true);
});
