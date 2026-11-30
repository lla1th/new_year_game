import { test, expect } from 'vitest';
import { PHRASES, canDeduce, checkPhrase } from '../../src/puzzles/logic/deduce';
import { isDeliverable } from '../../src/puzzles/logic/courier';

const [who, where, hide] = PHRASES;

test('неверное слово → word', () => {
  expect(checkPhrase(who, 0, ['CLUE_CAT_HAT', 'CLUE_FUR'])).toBe('word');
  expect(checkPhrase(where, 0, ['CLUE_SVETA', 'CLUE_TWO_SPIRITS'])).toBe('word');
  expect(checkPhrase(hide, 0, ['CLUE_CAGE'])).toBe('word');
});
test('верное слово, но улики не те или не столько → proof', () => {
  expect(checkPhrase(who, who.answer, ['CLUE_CAT_HAT'])).toBe('proof');                       // мало
  expect(checkPhrase(who, who.answer, ['CLUE_CAT_HAT', 'CLUE_FUR', 'CLUE_PAWS'])).toBe('proof');   // много
  expect(checkPhrase(who, who.answer, ['CLUE_CAT_HAT', 'CLUE_HOTDOG'])).toBe('proof');         // карточка экспресса
  expect(checkPhrase(where, who.answer === 1 ? where.answer : 0, ['CLUE_SVETA', 'CLUE_CAGE'])).toBe('proof');
  expect(checkPhrase(hide, hide.answer, [])).toBe('proof');
});
test('верно → ok', () => {
  expect(checkPhrase(who, who.answer, ['CLUE_FUR', 'CLUE_PAWS'])).toBe('ok');
  expect(checkPhrase(who, who.answer, ['CLUE_CAT_HAT', 'CLUE_PAWS'])).toBe('ok');
  expect(checkPhrase(where, where.answer, ['CLUE_SVETA', 'CLUE_TWO_SPIRITS'])).toBe('ok');
  expect(checkPhrase(hide, hide.answer, ['CLUE_CAGE'])).toBe('ok');
});
test('ответы: кошка, лес, нет дверей', () => {
  expect(who.options[who.answer]).toBe('deduce.who.cat');
  expect(where.options[where.answer]).toBe('deduce.where.forest');
  expect(hide.options[hide.answer]).toBe('deduce.hide.no_doors');
});
test('canDeduce требует минимума улик по каждой фразе', () => {
  const all = new Set(PHRASES.flatMap(p => p.accepts));
  expect(canDeduce(c => all.has(c))).toBe(true);
  expect(canDeduce(c => c !== 'CLUE_CAGE' && all.has(c))).toBe(false);
  expect(canDeduce(c => ['CLUE_CAT_HAT', 'CLUE_SVETA', 'CLUE_TWO_SPIRITS', 'CLUE_CAGE'].includes(c))).toBe(false);   // для «кто» нужны 2
  expect(canDeduce(c => ['CLUE_CAT_HAT', 'CLUE_PAWS', 'CLUE_SVETA', 'CLUE_TWO_SPIRITS', 'CLUE_CAGE'].includes(c))).toBe(true);
});

test('курьер на Луну не едет', () => {
  expect(isDeliverable({ where: 'moon', when: 'midnight' })).toBe(false);
  expect(isDeliverable({ where: 'home', when: 'later' })).toBe(true);
});
