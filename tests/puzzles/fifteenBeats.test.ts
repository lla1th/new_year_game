import { expect, test, vi } from 'vitest';
vi.mock('phaser', () => ({ Scene: class {}, GameObjects: {} }));
const { beatAfterMove, FIFTEEN_TEXT_KEYS } = await import('../../src/puzzles/screens/FifteenScreen');
import { SOLVED, slide, type Board } from '../../src/puzzles/logic/fifteen';
import ru from '../../public/data/texts/ru.json';

const base = { said: new Set<never>(), bestRows: 0, twoPlacedAt: null, row2At: null };
const row1Only: Board = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 0, 15];
const scrambledTop: Board = [2, 1, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 0];

test('шпиц комментирует первый ход, ряды, поломку, долгие поиски и победу', () => {
  expect(beatAfterMove({ ...base, board: scrambledTop, moves: 1 })).toBe('first');
  expect(beatAfterMove({ ...base, board: slide(SOLVED, 14)!.board, moves: 5 })).toBe('row2');
  expect(beatAfterMove({ ...base, board: row1Only, moves: 5, bestRows: 3 })).toBeNull();
  expect(beatAfterMove({ ...base, board: scrambledTop, moves: 5, bestRows: 1 })).toBe('oops');
  expect(beatAfterMove({ ...base, board: scrambledTop, moves: 60 })).toBe('long');
  expect(beatAfterMove({ ...base, board: scrambledTop, moves: 30, twoPlacedAt: 10 })).toBe('corner');
  expect(beatAfterMove({ ...base, board: SOLVED, moves: 40 })).toBe('win');
});

test('каждая реплика звучит один раз', () => {
  expect(beatAfterMove({ ...base, said: new Set(['long'] as const), board: scrambledTop, moves: 70 })).toBeNull();
});

test('все тексты пятнашек есть в ru.json', () => {
  const dict = ru as Record<string, string>;
  for (const key of FIFTEEN_TEXT_KEYS) expect(dict[key], key).toBeDefined();
});
