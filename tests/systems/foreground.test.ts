import { describe, expect, test } from 'vitest';
import { foregroundParts } from '../../src/game/systems/foreground';
import { GAME_HEIGHT } from '../../src/game/data/types';

describe('foreground depth', () => {
  test('the turnstile covers actors behind it and lets actors pass in front', () => {
    const [turnstile] = foregroundParts('fg_station');
    expect(turnstile.depth).toBeGreaterThan(900);
    expect(turnstile.depth).toBeLessThan(950);
  });

  test('the square lamp and bench use separate ground anchors', () => {
    const [lamp, bench] = foregroundParts('fg_square');
    expect(lamp.columns).toEqual([0, 1920]);
    expect(bench.columns).toEqual([1920, 3840]);
    expect(lamp.depth).not.toBe(bench.depth);
  });

  test('a texture without an entry keeps the full-height ordering', () => {
    expect(foregroundParts('fg_unknown')).toEqual([{ depth: GAME_HEIGHT }]);
  });
});
