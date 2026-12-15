import { test, expect } from 'vitest';
import { canScoop, canSubmit, createSacks, heatSample, isConclusive, LABELS, moveLabel, scoop, submit, type SackLabel, type SacksState } from '../../src/puzzles/logic/sacks';

const NORMAL = { sugar: 'salt', salt: 'mix', mix: 'sugar' } as const;
const REVERSED = { sugar: 'mix', salt: 'sugar', mix: 'salt' } as const;

function placeAll(state: SacksState, labels: Record<SackLabel, SackLabel>): SacksState {
  return LABELS.reduce((current, sack) => moveLabel(current, labels[sack], sack), state);
}

test('результат пробы появляется только после нагрева; новую крупинку можно взять лишь в новой попытке', () => {
  const initial = createSacks();
  expect(heatSample(initial)).toBe(initial);
  const sampled = scoop(initial, 'mix');
  expect(sampled.sample).toEqual({ sack: 'mix', observation: null });
  expect(scoop(sampled, 'sugar')).toBe(sampled);
  const heated = heatSample(sampled);
  expect(heated.sample).toEqual({ sack: 'mix', observation: 'caramel' });
  expect(heatSample(heated)).toBe(heated);
  expect(scoop(heated, 'salt')).toBe(heated);
});

test('проба из мешка с табличкой смеси различает два расклада', () => {
  for (const sack of LABELS) {
    const a = heatSample(scoop(createSacks(), sack)).sample?.observation;
    const b = heatSample(scoop(createSacks(true), sack)).sample?.observation;
    if (sack === 'mix') expect([a, b]).toEqual(['caramel', 'crystal']);
    else expect(a).toBe(b);
  }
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

test('неполную раскладку нельзя засчитать за ошибку и сбросить пробу', () => {
  const state = moveLabel(heatSample(scoop(createSacks(), 'mix')), 'sugar', 'mix');
  expect(canSubmit(state)).toBe(false);
  expect(submit(state)).toBe(state);
});

test('полную раскладку можно проверить, когда проба нагрета', () => {
  const state = placeAll(createSacks(), NORMAL);
  expect(canSubmit(state)).toBe(false);
  const sampled = scoop(state, 'mix');
  expect(canSubmit(sampled)).toBe(false);
  expect(submit(sampled)).toBe(sampled);
  expect(canSubmit(heatSample(sampled))).toBe(true);
});

test.each([[false, NORMAL], [true, REVERSED]] as const)('верная раскладка завершает задачу (обратная: %s)', (reverse, labels) => {
  const state = submit(placeAll(heatSample(scoop(createSacks(reverse), 'mix')), labels));
  expect(state.solved).toBe(true);
  expect(state.mistakes).toBe(0);
  expect(moveLabel(state, 'sugar', 'salt')).toBe(state);
});

test('неверная раскладка сохраняет ярлыки и содержимое мешков и разрешает новую пробу', () => {
  const placed = placeAll(heatSample(scoop(createSacks(true), 'mix')), NORMAL);
  const state = submit(placed);
  expect(state.solved).toBe(false);
  expect(state.error).toBe('wrong');
  expect(state.mistakes).toBe(1);
  expect(state.placements).toEqual(placed.placements);
  expect(state.contents).toEqual(REVERSED);
  expect(state.sample).toBeNull();
  expect(submit(state)).toBe(state);
  const retried = heatSample(scoop(state, 'sugar'));
  expect(retried.sample).toEqual({ sack: 'sugar', observation: 'crystal' });
  expect(submit(retried).mistakes).toBe(2);
});

test('даже угаданные ярлыки требуют однозначной пробы', () => {
  const guessed = submit(placeAll(heatSample(scoop(createSacks(), 'salt')), NORMAL));
  expect(guessed.error).toBe('ambiguous');
  expect(guessed.solved).toBe(false);
  expect(submit(heatSample(scoop(guessed, 'mix'))).solved).toBe(true);
});

test('неоднозначную пробу видно до сверки, и её можно сразу заменить новой', () => {
  const salt = heatSample(scoop(createSacks(), 'salt'));
  expect(isConclusive(salt)).toBe(false);
  expect(canScoop(salt)).toBe(true);
  const unheated = scoop(salt, 'mix');
  expect(unheated.sample).toEqual({ sack: 'mix', observation: null });
  expect(canScoop(unheated)).toBe(false);
  const mix = heatSample(unheated);
  expect(isConclusive(mix)).toBe(true);
  expect(canScoop(mix)).toBe(false);
  expect(submit(placeAll(mix, NORMAL)).mistakes).toBe(0);
});
