import { describe, expect, test } from 'vitest';
import { depthScaleAt, parseDepthScale } from '../../src/game/systems/depthScale';

describe('масштаб по глубине', () => {
  const table = { stops: [{ y: 600, scale: 0.4 }, { y: 800, scale: 1 }] };

  test('без таблицы — 100%', () => expect(depthScaleAt(undefined, { x: 0, y: 0 })).toBe(1));
  test('между опорами — линейно, за краями — крайнее значение', () => {
    expect(depthScaleAt(table, { x: 0, y: 700 })).toBeCloseTo(0.7);
    expect(depthScaleAt(table, { x: 0, y: 100 })).toBe(0.4);
    expect(depthScaleAt(table, { x: 0, y: 1000 })).toBe(1);
  });
  test('вне зоны масштаб 1', () => {
    const zoned = { ...table, zone: [{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 100, y: 1000 }, { x: 0, y: 1000 }] };
    expect(depthScaleAt(zoned, { x: 50, y: 700 })).toBeCloseTo(0.7);
    expect(depthScaleAt(zoned, { x: 500, y: 700 })).toBe(1);
  });
  test('разбор свойства карты', () => {
    const d = parseDepthScale(JSON.stringify({ stops: [[800, 1], [600, 0.4]], zone: [[0, 0], [10, 0], [10, 10]] }))!;
    expect(d.stops.map(s => s.y)).toEqual([600, 800]);
    expect(d.zone).toHaveLength(3);
    expect(parseDepthScale(undefined)).toBeUndefined();
  });
});
