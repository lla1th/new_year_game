import { test, expect } from 'vitest';
import { QUESTIONS, canDeduce, checkAnswer } from '../../src/puzzles/logic/deduce';
import { isDeliverable } from '../../src/puzzles/logic/courier';

test('озарение: точные наборы улик; лишняя улика другого вопроса — ошибка, допустимая — нет', () => {
  const [who, where, hide] = QUESTIONS;
  expect(checkAnswer(who, ['CLUE_CAT_HAT', 'CLUE_FUR', 'CLUE_PAWS'])).toBe(true);
  expect(checkAnswer(who, ['CLUE_CAT_HAT', 'CLUE_FUR', 'CLUE_PAWS', 'CLUE_COSTUME_TAG'])).toBe(true);
  expect(checkAnswer(who, ['CLUE_CAT_HAT', 'CLUE_FUR'])).toBe(false);
  expect(checkAnswer(who, ['CLUE_CAT_HAT', 'CLUE_FUR', 'CLUE_PAWS', 'CLUE_CAGE'])).toBe(false);
  expect(checkAnswer(where, ['CLUE_SVETA', 'CLUE_TWO_SPIRITS'])).toBe(true);
  expect(checkAnswer(hide, ['CLUE_CAGE'])).toBe(true);
  expect(checkAnswer(hide, [])).toBe(false);
});

test('озарение возможно только при всех нужных уликах', () => {
  const all = new Set(QUESTIONS.flatMap(q => q.need));
  expect(canDeduce(c => all.has(c))).toBe(true);
  expect(canDeduce(c => c !== 'CLUE_CAGE' && all.has(c))).toBe(false);
});

test('курьер на Луну не едет', () => {
  expect(isDeliverable({ where: 'moon', when: 'midnight' })).toBe(false);
  expect(isDeliverable({ where: 'home', when: 'later' })).toBe(true);
});
