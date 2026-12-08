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

  test('the square lamp and bench use separate ground anchors', () => {
    const [lamp, bench] = foregroundParts('fg_square');
    expect(lamp).toEqual({ depth: 994, bounds: [16, 427, 223, 1017] });
    expect(bench).toEqual({ depth: 1054, bounds: [4042, 813, 4320, 1064] });
    expect(isInFrontOfPoint(lamp, { x: 90, y: 920 }, 970)).toBe(true);
    expect(isInFrontOfPoint(lamp, { x: 90, y: 920 }, 994)).toBe(false);
    expect(isInFrontOfPoint(bench, { x: 4090, y: 925 }, 950)).toBe(true);
    expect(isInFrontOfPoint(bench, { x: 4090, y: 925 }, 1068)).toBe(false);
    expect(isInFrontOfPoint(bench, { x: 4090, y: 812 }, 950)).toBe(false);
    expect(isInFrontOfPoint(bench, { x: 4041, y: 925 }, 950)).toBe(false);
  });

  test('the square routes pass the lamp and bench on both sides of their bases', () => {
    const map = parseTiledMap(square);
    const nav = new NavGrid(map.walkable, map.blockers, 16, map.widthPx, GAME_HEIGHT);
    expect(nav.findPath(map.points.spawn, { x: 3650, y: 900 }).at(-1)).toEqual({ x: 3650, y: 900 });
    expect(nav.isWalkable({ x: 4096, y: 1054 })).toBe(false);
    for (const [left, right, y] of [[40, 145, 930], [40, 145, 1024], [3980, 4250, 950], [3980, 4250, 1068]]) {
      const a = { x: left, y };
      const b = { x: right, y };
      expect(nav.findPath(a, b)).toEqual([b]);
      expect(nav.findPath(b, a)).toEqual([a]);
    }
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
