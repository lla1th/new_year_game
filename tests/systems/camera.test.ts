import { test, expect } from 'vitest';
import { followScrollX, zoomScrollX } from '../../src/game/systems/camera';

test('followScrollX: узкая сцена не прокручивается', () => {
  expect(followScrollX(960, 0, 1920)).toBe(0);
  expect(followScrollX(1800, 0, 1920)).toBe(0);
});
test('followScrollX: цель у правого края панорамы упирается в границу', () => {
  expect(followScrollX(3800, 0, 3840)).toBe(1920);
});
test('followScrollX: цель вышла за правый край мёртвой зоны', () => {
  expect(followScrollX(1500, 0, 2880)).toBe(1500 - 960 - 240);
});
test('followScrollX: цель внутри мёртвой зоны камеру не двигает', () => {
  expect(followScrollX(1000, 100, 2880)).toBe(100);
});
test('followScrollX: цель за левым краем зоны тянет камеру назад, не меньше 0', () => {
  expect(followScrollX(200, 500, 2880)).toBe(0);
  expect(followScrollX(1000, 1000, 2880)).toBe(1000 - 960 + 240);
});
test('zoomScrollX центрируется на хотспоте и не выходит за границы (Review Focus 3)', () => {
  expect(zoomScrollX(3700, 3840)).toBe(1920);
  expect(zoomScrollX(100, 3840)).toBe(0);
  expect(zoomScrollX(2000, 3840)).toBe(1040);
  expect(zoomScrollX(1800, 1920)).toBe(0);
});
