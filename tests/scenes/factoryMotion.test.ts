import { expect, test } from 'vitest';
import { cookieFrame, cookieX, pointOnPath, visibleParts } from '../../src/game/scenes/factoryMotion';

const all = ['glaze', 'ovens', 'belt', 'boxes'];

test('сохранение с вентилем: всё работает сразу', () => expect([...visibleParts(true, null)]).toEqual(all));
test('без вентиля всё стоит', () => expect(visibleParts(false, null).size).toBe(0));
test('во время запуска видно только открытое', () => expect([...visibleParts(true, new Set(['glaze'] as const))]).toEqual(['glaze']));

test('пряники едут вправо и возвращаются в начало', () => {
  expect(cookieX(0, 0, 10, 1180, 3180)).toBe(1180);
  expect(cookieX(1, 0, 10, 1180, 3180)).toBeCloseTo(1270);
  for (let s = 0; s < 120; s += 7) {
    expect(cookieX(s, 9, 10, 1180, 3180)).toBeLessThan(3180);
    expect(cookieX(s, 9, 10, 1180, 3180)).toBeGreaterThanOrEqual(1180);
  }
});

test('под струёй пряник получает глазурь: ряд листа меняется, форма — нет', () => {
  expect(cookieFrame(1700, 4, 1807)).toBe(4);   // звезда без глазури
  expect(cookieFrame(1807, 4, 1807)).toBe(7);   // та же звезда в глазури
});

test('капля глазури идёт по изгибу трубы и пропадает в конце', () => {
  const pipe = [[0, 0], [0, 10], [20, 10]] as const;
  expect(pointOnPath(pipe, 4)).toEqual([0, 4]);
  expect(pointOnPath(pipe, 15)).toEqual([5, 10]);
  expect(pointOnPath(pipe, 31)).toBeNull();
});
