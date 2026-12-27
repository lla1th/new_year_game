import { expect, test } from 'vitest';
import type { FlagId } from '../../src/game/data/types';
import { DISTRICT_ORDER } from '../../src/game/data/types';
import { mapLife } from '../../src/game/map/cityLife';
import { LANES, PLACES, pointAlong, walkMs, walkPath } from '../../src/game/map/cityRoutes';

const life = (...flags: FlagId[]) => mapLife(f => flags.includes(f));

test('карта оживает по делам, новое показывается один раз', () => {
  expect(life()).toEqual({ awake: [], fresh: [], seen: [] });
  expect(life('FAIR_LIT')).toEqual({ awake: ['fair'], fresh: ['fair'], seen: ['SQUARE_MAP_FAIR'] });
  expect(life('FAIR_LIT', 'SQUARE_MAP_FAIR', 'GATES_OPEN')).toEqual({ awake: ['fair', 'forest'], fresh: ['forest'], seen: ['SQUARE_MAP_FOREST'] });
});

test('путь ведёт от входа до входа для любой пары районов и длится 0,5–1,5 с', () => {
  for (const from of DISTRICT_ORDER) for (const to of DISTRICT_ORDER) {
    if (from === to) continue;
    const path = walkPath(from, to);
    expect(path[0]).toEqual(PLACES[from]);
    expect(path[path.length - 1]).toEqual(PLACES[to]);
    expect(pointAlong(path, 0).at).toEqual(PLACES[from]);
    expect(pointAlong(path, 1).at[0]).toBeCloseTo(PLACES[to][0]);
    expect(pointAlong(path, 1).at[1]).toBeCloseTo(PLACES[to][1]);
    expect(walkMs(path)).toBeGreaterThan(500);
    expect(walkMs(path)).toBeLessThanOrEqual(1500);
    // без хождения туда-обратно по одному месту
    expect(new Set(path.map(String)).size).toBe(path.length);
  }
});

test('на вокзал через площадь, в пещеру — через лес', () => {
  for (const district of DISTRICT_ORDER) {
    if (district === 'STATION') continue;
    expect(walkPath(district, 'STATION')).toContainEqual(PLACES.SQUARE);
    expect(walkPath('STATION', district)).toContainEqual(PLACES.SQUARE);
  }
  expect(walkPath('SQUARE', 'CAVE')).toContainEqual(PLACES.FOREST);
});

test('по открытым переулкам идём в обе стороны мимо площади', () => {
  for (const { origin, destination, points } of LANES) {
    const path = walkPath(origin, destination);
    expect(path).toEqual([PLACES[origin], ...points, PLACES[destination]]);
    expect(path).toEqual(walkPath(destination, origin).reverse());
    expect(walkPath(origin, destination, [])).not.toEqual(path);
  }
});

test('фигурка смотрит туда, куда бежит', () => {
  expect(pointAlong(walkPath('SQUARE', 'HOME'), 0.5).facing).toBe(-1);
  expect(pointAlong(walkPath('SQUARE', 'FOREST'), 0.5).facing).toBe(1);
});
