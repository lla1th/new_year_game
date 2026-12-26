import { expect, test } from 'vitest';
import { createArcadeRound, createHide, fits, rotate, route, tap, showMilk, stopBelt, COUNT } from '../../src/puzzles/logic/hide';

test('нельзя выиграть одной кнопкой или выбором одного места', () => {
  let state = createHide();
  for (let i = 0; i < 80; i++) {
    state = tap(showMilk(state), 0);
    if (state.phase === 'moving') state = stopBelt(state);
    expect(state.solved).toBe(false);
  }
});

test('пока лента движется, выбор закрыт, после промаха нужно снова найти Пряню', () => {
  const start = createHide();
  const moving = tap(start, start.target);
  expect(moving.phase).toBe('moving');
  expect(tap(moving, moving.target)).toBe(moving);
  const stopped = stopBelt(moving);
  expect(stopped.phase).toBe('choose');
  expect(stopped.target === start.target).toBe(false);
  expect(tap(stopped, start.target).phase).toBe('watch');
});

test('молоко только вызывает реакцию, промах в финале не сбрасывает погоню', () => {
  const start = createHide();
  const stopped = stopBelt(tap(start, start.target));
  const hidden = tap(stopped, stopped.target);
  expect(hidden.phase).toBe('milk');
  expect(tap(hidden, hidden.target)).toBe(hidden);
  const scared = showMilk(hidden);
  expect(scared.solved).toBe(false);
  expect(showMilk(scared)).toBe(scared);
  expect(tap(scared, (scared.target + 1) % COUNT).phase).toBe('milk');
  expect(tap(scared, scared.target).solved).toBe(true);
});

test('каждый поворот переставляет четыре места, Пряня меняет позицию', () => {
  const slots = Array.from({ length: COUNT }, (_, i) => i);
  for (const start of slots) {
    for (let n = 0; n < 50; n++) {
      let target = start;
      for (const turn of route(start)) {
        const next = slots.map(i => rotate(i, turn));
        expect(next.filter((v, i) => v !== i).length).toBe(4);
        expect(next.sort()).toEqual(slots);
        target = rotate(target, turn);
      }
      expect(target === start).toBe(false);
    }
  }
});

test('мини-игра: приметы всегда указывают ровно на одного', () => {
  let seed = 1;
  const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let n = 0; n < 200; n++) {
    const { cookies, hider, clues } = createArcadeRound(rng);
    expect(cookies.flatMap((cookie, i) => (clues.every(clue => fits(cookie, clue)) ? [i] : []))).toEqual([hider]);
  }
});
