import { test, expect } from 'vitest';
import { routeStep } from '../../src/game/systems/route';

const pts = [{ x: 0, y: 0 }, { x: 300, y: 0 }];

test('за dt смещение не больше speed*dt', () => {
  const r = routeStep({ x: 0, y: 0 }, pts, 1, 120, 500, 2500, 0);
  expect(r.pos.x).toBeCloseTo(60);
  expect(r.moving).toBe(true);
  expect(r.dx).toBe(1);
});
test('по прибытии стоит и копит паузу', () => {
  const r = routeStep({ x: 290, y: 0 }, pts, 1, 120, 500, 2500, 0);
  expect(r.pos).toEqual({ x: 300, y: 0 });
  expect(r.moving).toBe(false);
  expect(r.index).toBe(1);
  const p = routeStep(r.pos, pts, 1, 120, 1000, 2500, r.pausedFor);
  expect(p.pausedFor).toBeGreaterThan(0);
  expect(p.moving).toBe(false);
});
test('после паузы индекс +1 по модулю, пауза обнуляется', () => {
  const r = routeStep({ x: 300, y: 0 }, pts, 1, 120, 100, 2500, 2450);
  expect(r.index).toBe(0);
  expect(r.pausedFor).toBe(0);
});
test('dx — знак направления для зеркала', () => {
  expect(routeStep({ x: 300, y: 0 }, pts, 0, 120, 100, 2500, 0).dx).toBe(-1);
});
