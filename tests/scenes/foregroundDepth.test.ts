import { describe, expect, test } from 'vitest';
import { foregroundLayout } from '../../src/game/scenes/foregroundDepth';

describe('foreground depth', () => {
  test('the turnstile covers actors behind it and lets actors pass in front', () => {
    const [turnstile] = foregroundLayout('fg_station')!;
    expect(turnstile.depth).toBeGreaterThan(900);
    expect(turnstile.depth).toBeLessThan(950);
  });

  test('the square lamp and bench use separate ground anchors', () => {
    const [lamp, bench] = foregroundLayout('fg_square')!;
    expect(lamp.range).toEqual([0, 0.5]);
    expect(bench.range).toEqual([0.5, 1]);
    expect(lamp.depth).toBeLessThan(1040);
    expect(bench.depth).toBeGreaterThan(1040);
  });

  test('other foreground textures retain their original ordering', () => {
    expect(foregroundLayout('fg_apartment')).toBeUndefined();
  });
});
