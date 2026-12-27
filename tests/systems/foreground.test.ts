import { describe, expect, test } from 'vitest';
import { foregroundParts, isInFrontOfPoint } from '../../src/game/systems/foreground';
import { GAME_HEIGHT } from '../../src/game/data/types';
import { parseTiledMap } from '../../src/game/map/parseTiledMap';
import { NavGrid } from '../../src/game/nav/NavGrid';
import square from '../../public/assets/maps/square.json';
import platform from '../../public/assets/maps/station_platform.json';

describe('foreground depth', () => {
  test('the turnstile covers actors behind it and lets actors pass in front', () => {
    const [turnstile] = foregroundParts('fg_station');
    expect(turnstile).toEqual({ depth: 910, bounds: [715, 683, 963, 925] });
    const handle = { x: 900, y: 762 };
    expect(isInFrontOfPoint(turnstile, handle, 872)).toBe(true);
    expect(isInFrontOfPoint(turnstile, handle, 930)).toBe(false);
    expect(isInFrontOfPoint(turnstile, { x: 900, y: 925 }, 872)).toBe(false);
  });

  test('the square path stays clear of the benches and tree fence', () => {
    const map = parseTiledMap(square);
    const nav = new NavGrid(map.walkable, map.blockers, 16, map.widthPx, GAME_HEIGHT);
    for (const x of [670, 2485, 3460]) expect(nav.isWalkable({ x, y: x === 3460 ? 744 : 776 })).toBe(false);
    const end = { x: 4640, y: 920 };
    expect(nav.findPath(map.points.spawn, end).at(-1)).toEqual(end);
  });

  test('the platform control point is reachable through the open turnstile', () => {
    const map = parseTiledMap(platform);
    const open = new NavGrid(map.walkable, map.blockers, 16, map.widthPx, GAME_HEIGHT);
    const target = { x: 824, y: 930 };
    expect(open.findPath(map.points.spawn, target).at(-1)).toEqual(target);
    expect(open.findPath(target, map.points.spawn).at(-1)).toEqual(map.points.spawn);
    const closed = new NavGrid(map.walkable, [...map.blockers, ...map.closedBlockers!], 16, map.widthPx, GAME_HEIGHT);
    expect(closed.isWalkable(target)).toBe(false);
  });

  test('a texture without an entry keeps the full-height ordering', () => {
    expect(foregroundParts('fg_unknown')).toEqual([{ depth: GAME_HEIGHT }]);
  });
});
