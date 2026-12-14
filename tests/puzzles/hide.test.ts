import { test, expect } from 'vitest';
import { CLEAR_AFTER_MISSES, createHide, guess, ROUNDS, roundInfo, tellStrength } from '../../src/puzzles/logic/hide';

const seq = (...values: number[]) => { let i = 0; return () => values[i++ % values.length]; };

test('Пряня прячется в пределах ленты, а после поимки меняет место', () => {
  for (const r of [0, 0.3, 0.99]) {
    let state = createHide(() => r);
    expect(state.hider).toBeGreaterThanOrEqual(0);
    expect(state.hider).toBeLessThan(ROUNDS[0].slots);
    const before = state.hider;
    state = guess(state, state.hider, () => r);
    expect(state.result).toBe('caught');
    expect(state.round).toBe(1);
    expect(state.hider).not.toBe(before);
    expect(state.hider).toBeLessThan(ROUNDS[1].slots);
  }
});

test('промах не сбрасывает раунд, после двух промахов подсказка становится явной', () => {
  let state = createHide(seq(0));
  expect(tellStrength(state)).toBe('subtle');
  for (let i = 0; i < CLEAR_AFTER_MISSES; i++) state = guess(state, state.hider + 1);
  expect(state.round).toBe(0);
  expect(state.result).toBe('miss');
  expect(tellStrength(state)).toBe('clear');
  state = guess(state, state.hider, seq(0.5));
  expect(tellStrength(state)).toBe('subtle');
});

test('три поимки решают прятки; дальше клики ничего не меняют', () => {
  let state = createHide(seq(0.1, 0.6, 0.9));
  expect(roundInfo(state).tell).toBe('blink');
  state = guess(state, state.hider, seq(0.6));
  expect(roundInfo(state).tell).toBe('peek');
  state = guess(state, state.hider, seq(0.9));
  expect(roundInfo(state).tell).toBe('wiggle');
  state = guess(state, state.hider);
  expect(state.solved).toBe(true);
  expect(guess(state, 0)).toBe(state);
});

import { arcadeRound, MAX_SLOTS } from '../../src/puzzles/logic/hide';

test('бесконечные прятки: раунды не кончаются, лента растёт до предела', () => {
  let state = createHide(() => 0.5, true, 0);
  expect(roundInfo(state).slots).toBe(5);
  for (let i = 0; i < 20; i++) {
    expect(state.hider).toBeLessThan(roundInfo(state).slots);
    state = guess(state, state.hider, () => 0.7);
    expect(state.solved).toBe(false);
    expect(state.endless).toBe(true);
  }
  expect(state.round).toBe(20);
  expect(roundInfo(state).slots).toBe(MAX_SLOTS);
  expect(new Set([0, 1, 2].map(r => arcadeRound(r).tell)).size).toBe(3);
  expect(createHide(() => 0.1, true, 9).round).toBe(9);
});
