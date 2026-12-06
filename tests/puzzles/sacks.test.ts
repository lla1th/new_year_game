import { test, expect } from 'vitest';
import { canSubmit, createSacks, moveLabel, submit, taste, type SackLabel, type SacksState } from '../../src/puzzles/logic/sacks';

test('проба показывает одну крупинку, даже если в мешке смесь', () => {
  expect(taste(createSacks(), 'mix').tasted).toEqual({ sack: 'mix', grain: 'sugar' });
  expect(taste(createSacks(), 'sugar').tasted).toEqual({ sack: 'sugar', grain: 'salt' });
  expect(taste(createSacks(), 'salt').tasted).toEqual({ sack: 'salt', grain: 'sugar' });
});

test('в течение попытки можно попробовать только один мешок', () => {
  const state = taste(createSacks(), 'salt');
  expect(taste(state, 'mix')).toBe(state);
});

test('ярлык можно заменить другим и вернуть в лоток', () => {
  let state = moveLabel(createSacks(), 'sugar', 'mix');
  state = moveLabel(state, 'salt', 'mix');
  expect(state.placements).toEqual({ sugar: null, salt: null, mix: 'salt' });
  state = moveLabel(state, 'salt', null);
  expect(state.placements).toEqual({ sugar: null, salt: null, mix: null });
});

test('перенос ярлыка на занятое место меняет два ярлыка местами', () => {
  let state = moveLabel(createSacks(), 'sugar', 'mix');
  state = moveLabel(state, 'salt', 'salt');
  state = moveLabel(state, 'sugar', 'salt');
  expect(state.placements).toEqual({ sugar: null, salt: 'sugar', mix: 'salt' });
});

function placeAll(state: SacksState, labels: Record<SackLabel, SackLabel>): SacksState {
  return moveLabel(moveLabel(moveLabel(state, labels.sugar, 'sugar'), labels.salt, 'salt'), labels.mix, 'mix');
}

test('неполную раскладку нельзя засчитать за ошибку и сбросить пробу', () => {
  const state = moveLabel(taste(createSacks(), 'mix'), 'sugar', 'mix');
  expect(canSubmit(state)).toBe(false);
  expect(submit(state)).toBe(state);
});

test('полную раскладку можно проверить, когда взята проба', () => {
  const state = placeAll(createSacks(), { sugar: 'salt', salt: 'mix', mix: 'sugar' });
  expect(canSubmit(state)).toBe(false);
  expect(submit(state)).toBe(state);
  expect(canSubmit(taste(state, 'mix'))).toBe(true);
});

test('верная раскладка завершает задачу', () => {
  const state = submit(placeAll(taste(createSacks(), 'mix'), { sugar: 'salt', salt: 'mix', mix: 'sugar' }));
  expect(state.solved).toBe(true);
  expect(state.mistakes).toBe(0);
  expect(moveLabel(state, 'sugar', 'salt')).toBe(state);
});

test('неверная полная раскладка оставляет ярлыки на месте и разрешает новую пробу', () => {
  const placed = placeAll(taste(createSacks(), 'mix'), { sugar: 'sugar', salt: 'salt', mix: 'mix' });
  const state = submit(placed);
  expect(state.solved).toBe(false);
  expect(state.error).toBe('wrong');
  expect(state.mistakes).toBe(1);
  expect(state.placements).toEqual(placed.placements);
  expect(state.tasted).toBeNull();
  expect(submit(state)).toBe(state);
  const retried = taste(state, 'sugar');
  expect(retried.tasted).toEqual({ sack: 'sugar', grain: 'salt' });
  expect(submit(retried).mistakes).toBe(2);
});
