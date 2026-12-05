import { test, expect } from 'vitest';
import { HintSystem } from '../../src/game/systems/HintSystem';
import type { Goal } from '../../src/game/script/types';
import type { FlagId } from '../../src/game/data/types';

test('hint steps and goal switching', () => {
  const goals: Goal[] = [{ flag: 'HOME_SPITZ_FREED', hintKeys: ['h1', 'h2', 'h3'] }, { flag: 'HOME_LEFT', hintKeys: ['p1', 'p2', 'p3'] }];
  const flags = new Set<FlagId>();
  const h = new HintSystem(goals, f => flags.has(f));
  expect(h.currentGoal()?.flag).toBe('HOME_SPITZ_FREED');
  expect([h.nextHint(), h.nextHint(), h.nextHint(), h.nextHint()]).toEqual(['h1', 'h2', 'h3', 'h3']);
  flags.add('HOME_SPITZ_FREED'); h.notifyProgress(); expect(h.nextHint()).toBe('p1');
  expect(h.nextHint()).toBe('p2');
  flags.add('HOME_LEFT'); h.notifyProgress(); expect(h.currentGoal()).toBeNull(); expect(h.nextHint()).toBeNull();
});

test('goal completed without notifyProgress is still skipped', () => {
  const goals: Goal[] = [{ flag: 'HOME_SPITZ_FREED', hintKeys: ['h1', 'h2', 'h3'] }, { flag: 'HOME_LEFT', hintKeys: ['p1', 'p2', 'p3'] }];
  const flags = new Set<FlagId>(['HOME_SPITZ_FREED']);
  const h = new HintSystem(goals, f => flags.has(f));
  expect(h.nextHint()).toBe('p1');
});
