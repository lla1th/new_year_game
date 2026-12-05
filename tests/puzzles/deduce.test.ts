import { test, expect } from 'vitest';
import { assignWitness, checkTimeline, checkCatEvidence } from '../../src/puzzles/logic/deduce';
import { isDeliverable } from '../../src/puzzles/logic/courier';

test('наблюдения встают на свои отметки времени', () => {
  expect(checkTimeline({ earlier: 'platform', later: 'window' })).toBe('ok');
  expect(checkTimeline({ earlier: 'window', later: 'platform' })).toBe('swapped');
  expect(checkTimeline({ earlier: 'tree', later: 'window' })).toBe('untimed');
  expect(checkTimeline({ later: 'window' })).toBe('incomplete');
});

test('перенос показания освобождает его прежнюю отметку', () => {
  const timeline = { earlier: 'window', later: 'tree' } as const;
  expect(assignWitness(timeline, 'later', 'window')).toEqual({ later: 'window' });
  expect(timeline).toEqual({ earlier: 'window', later: 'tree' });
});

test('дело решается без необязательной шерсти ярмарки или башни', () => {
  expect(checkCatEvidence(['CLUE_CAT_HAT', 'CLUE_PAWS'])).toBe('ok');
  expect(checkCatEvidence(['CLUE_PAWS', 'CLUE_FUR'])).toBe('ok');
  expect(checkCatEvidence(['CLUE_GAP_FUR', 'CLUE_PAWS'])).toBe('ok');
});

test('для разных несостыковок есть отдельная обратная связь', () => {
  expect(checkCatEvidence(['CLUE_PAWS', 'CLUE_PAWS'])).toBe('incomplete');
  expect(checkCatEvidence(['CLUE_CAT_HAT', 'CLUE_FUR'])).toBe('missing-tracks');
  expect(checkCatEvidence(['CLUE_PAWS', 'CLUE_SVETA'])).toBe('missing-identity');
});

test('курьер на Луну не едет', () => {
  expect(isDeliverable({ where: 'moon', when: 'midnight' })).toBe(false);
  expect(isDeliverable({ where: 'home', when: 'later' })).toBe(true);
});
