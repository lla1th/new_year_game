import { expect, test } from 'vitest';
import { horseAt, nextSpeed } from '../../src/game/scenes/fairMotion';

test('передняя лошадка крупнее, ниже и скачет вправо, задняя — мельче, выше и влево', () => {
  const front = horseAt(0, 0, 6), back = horseAt(0.5, 0, 6);
  expect(front.front).toBe(true);
  expect(back.front).toBe(false);
  expect(front.scale).toBeGreaterThan(back.scale);
  expect(front.y).toBeGreaterThan(back.y);
  expect(front.scaleX).toBeGreaterThan(0);
  expect(back.scaleX).toBeLessThan(0);
});

test('спереди лошадка едет вправо, сзади возвращается влево, через оборот она на месте', () => {
  expect(horseAt(0.05, 0, 6).x).toBeGreaterThan(horseAt(0, 0, 6).x);
  expect(horseAt(0.55, 0, 6).x).toBeLessThan(horseAt(0.5, 0, 6).x);
  expect(horseAt(1.2, 2, 6).x).toBeCloseTo(horseAt(0.2, 2, 6).x);
});

test('лошадки не сплющиваются в линию на краях круга', () => {
  for (let turn = 0; turn < 1; turn += 0.01) expect(Math.abs(horseAt(turn, 0, 6).scaleX)).toBeGreaterThanOrEqual(0.2);
});

test('карусель разгоняется три секунды и не быстрее полного хода', () => {
  expect(nextSpeed(0, true, 1500)).toBeCloseTo(0.5);
  expect(nextSpeed(0.9, true, 1500)).toBe(1);
  expect(nextSpeed(1, false, 16)).toBe(0);
});
