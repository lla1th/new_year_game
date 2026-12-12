import { test, expect } from 'vitest';
import { pickAmbient } from '../../src/game/systems/ambient';

const keysOf = (prefix: string) => [`${prefix}.1`, `${prefix}.2`];
const npcs = [
  { name: 'a', x: 500, y: 800, ambient: 'ambient.a' },
  { name: 'b', x: 700, y: 800, ambient: 'ambient.b' },
  { name: 'mute', x: 520, y: 800 },
];

test('выбирает ближайшего в радиусе', () => {
  const r = pickAmbient(npcs, { x: 600, y: 800 }, new Set(), keysOf, 300, () => 0);
  expect(['a', 'b']).toContain(r?.name);
  expect(r?.key.startsWith('ambient.')).toBe(true);
  const near = pickAmbient(npcs, { x: 480, y: 800 }, new Set(), keysOf, 300, () => 0);
  expect(near).toEqual({ name: 'a', key: 'ambient.a.1' });
});
test('пропускает уже говорившего', () => {
  expect(pickAmbient(npcs, { x: 480, y: 800 }, new Set(['a']), keysOf, 300, () => 0)?.name).toBe('b');
});
test('вне радиуса — null; житель без ambient не говорит', () => {
  expect(pickAmbient(npcs, { x: 1500, y: 800 }, new Set(), keysOf)).toBeNull();
  expect(pickAmbient([npcs[2]], { x: 520, y: 800 }, new Set(), keysOf)).toBeNull();
});
test('нет ключей — null', () => {
  expect(pickAmbient(npcs, { x: 480, y: 800 }, new Set(), () => [])).toBeNull();
});

import { placeBubble } from '../../src/game/systems/ambient';
const view = { x: 0, y: 0, width: 1920, height: 1080 };

test('облачко стоит над макушкой', () => {
  expect(placeBubble(800, 400, { width: 300, height: 60 }, view)).toEqual({ x: 800, y: 388 });
});
test('облачко не выходит за края кадра', () => {
  expect(placeBubble(20, 400, { width: 300, height: 60 }, view).x).toBe(166);
  expect(placeBubble(1910, 400, { width: 300, height: 60 }, view).x).toBe(1754);
  expect(placeBubble(800, 10, { width: 300, height: 60 }, view).y).toBe(76);
});
test('учитывает прокрутку камеры', () => {
  expect(placeBubble(2000, 400, { width: 300, height: 60 }, { ...view, x: 1900 }).x).toBe(2066);
});
