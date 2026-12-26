import { test, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { HintSystem } from '../../src/game/systems/HintSystem';
import type { Goal } from '../../src/game/script/types';
import type { FlagId } from '../../src/game/data/types';
import { currentGoalKey, GOALS } from '../../src/game/levels/goals';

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

test('лесная подсказка учитывает зов и текущую развилку', () => {
  const flags = new Set<FlagId>();
  const hints = new HintSystem(GOALS.filter(goal => goal.flag === 'CAVE_FOUND'), flag => flags.has(flag));
  expect([hints.nextHint(), hints.nextHint(), hints.nextHint()]).toEqual([
    'hint.CAVE_FOUND.1', 'hint.CAVE_FOUND.2', 'hint.CAVE_FOUND.3',
  ]);
  flags.add('FOREST_HEARD');
  expect(hints.nextHint()).toBe('hint.CAVE_FOUND.right');
  flags.delete('FOREST_HEARD');
  flags.add('FOREST_FORK_1');
  expect(hints.nextHint()).toBe('hint.CAVE_FOUND.3');
  flags.add('FOREST_HEARD');
  expect(hints.nextHint()).toBe('hint.CAVE_FOUND.left');
  flags.add('FOREST_FORK_2');
  expect(hints.nextHint()).toBe('hint.CAVE_FOUND.ahead');
});

test('цель в Дневнике: у каждой есть текст, дело экспресса не раскрывается заранее', () => {
  const ru: Record<string, string> = JSON.parse(readFileSync(new URL('../../public/data/texts/ru.json', import.meta.url), 'utf8'));
  const flags = new Set<FlagId>();
  const key = () => currentGoalKey(flag => flags.has(flag));
  for (const { flag } of GOALS) {
    expect(ru[key()!], key()!).toBeTruthy();
    if (flag === 'EXPRESS_SOLVED') {
      expect(key()).toBe('goal.EXPRESS_SOLVED.train');
      flags.add('EXPRESS_ENTERED'); expect(key()).toBe('goal.EXPRESS_SOLVED');
      flags.add('EXPRESS_BRYUZGIN_THAWED'); expect(key()).toBe('goal.EXPRESS_SOLVED.star');
      expect(ru[key()!]).toBeTruthy();
    }
    flags.add(flag);
  }
  expect(key()).toBeNull();
});

test('ярмарка даёт три разные подсказки и начинает заново после находки', () => {
  const flags = new Set<FlagId>();
  const hints = new HintSystem(GOALS.filter(g => g.flag === 'FAIR_LIT'), f => flags.has(f));
  for (const [part, flag] of [
    ['nose', 'SQUARE_BAR_DUEL_WON'], ['cork', 'FAIR_SNOWMAN_NOSE'], ['snow', 'FAIR_DRIFT_BULB'],
    ['hook', 'FAIR_HOOK_TAKEN'], ['hang', 'FAIR_BLESK_HUNG'], ['install', 'FAIR_BULBS_IN'], ['wires', 'FAIR_LIT'],
  ] as const) {
    const key = 'hint.fair.' + part;
    expect([hints.nextHint(), hints.nextHint(), hints.nextHint(), hints.nextHint()]).toEqual([key + '.1', key + '.2', key, key]);
    flags.add(flag);
  }
  expect(hints.nextHint()).toBeNull();
});
