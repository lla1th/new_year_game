import { test, expect } from 'vitest';
import { assign, createSacks, taste, LABELS, type SackLabel, type SacksState } from '../../src/puzzles/logic/sacks';

test('все таблички врут: проба «САХАР+СОЛЬ» даёт чистый сахар', () => {
  expect(taste(createSacks(), 'mix').tasted.content).toBe('sugar');
});

test('другие пробы дают соль или смесь', () => {
  expect(taste(createSacks(), 'sugar').tasted.content).toBe('salt');
  expect(taste(createSacks(), 'salt').tasted.content).toBe('mix');
});

test('верная раскладка табличек решает', () => {
  const r = assign(createSacks(), { sugar: 'salt', salt: 'mix', mix: 'sugar' } as Record<SackLabel, SackLabel>);
  expect(r.solved).toBe(true);
  expect(r.mistakes).toBe(0);
});

test('неверная раскладка — ошибка без штрафа, мешки можно пробовать снова', () => {
  let s: SacksState = taste(createSacks(), 'mix');
  s = assign(s, { sugar: 'sugar', salt: 'salt', mix: 'mix' } as Record<SackLabel, SackLabel>);
  expect(s.solved).toBe(false);
  expect(s.mistakes).toBe(1);
  expect(s.tasted).toBeNull();
  s = assign(s, { sugar: 'mix', salt: 'sugar', mix: 'salt' } as Record<SackLabel, SackLabel>);
  expect(s.mistakes).toBe(2);
});

test('три таблички', () => expect(LABELS).toEqual(['sugar', 'salt', 'mix']));
