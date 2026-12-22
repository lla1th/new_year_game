import { expect, test } from 'vitest';
import { ask, COOKIES, createArcadeRound, createHide, fits, impostors, PRYANYA, remaining, STORY_CLUES, tap, wronged, type HideState } from '../../src/puzzles/logic/hide';

const clean = (state: HideState) => impostors(state).reduce((s, i) => tap(s, i), state);
function toPair() {
  let state = createHide();
  const left: number[] = [];
  for (let i = 0; i < 3; i++) { state = clean(ask(state)); left.push(remaining(state).length); }
  return { state, left };
}

test('приметы сужают круг 12 → 7 → 4 → 2, Пряня всегда остаётся', () => {
  const { state, left } = toPair();
  expect(COOKIES).toHaveLength(12);
  expect(new Set(COOKIES.map(c => JSON.stringify(c))).size).toBe(12);
  expect(left).toEqual([7, 4, 2]);
  const [a, b] = remaining(state);
  expect(a).toBe(PRYANYA);
  expect({ ...COOKIES[a], buttons: 0 }).toEqual({ ...COOKIES[b], buttons: 0 });   // двое отличаются только пуговицами
});

test('последняя примета неверна: Кондитер забыл, сколько у Пряни пуговиц', () => {
  expect(STORY_CLUES.slice(0, 3).every(clue => fits(COOKIES[PRYANYA], clue))).toBe(true);
  expect(fits(COOKIES[PRYANYA], STORY_CLUES[3])).toBe(false);
});

test('кого ни возьми из двоих — Пряня выдаёт себя', () => {
  const pair = ask(toPair().state);
  expect(remaining(pair)).toHaveLength(2);
  for (const i of remaining(pair)) expect(tap(pair, i)).toMatchObject({ solved: true, picked: i });
});

test('до первой приметы никого не убрать; убранный возвращается вторым нажатием', () => {
  const start = createHide();
  expect(tap(start, 3)).toMatchObject({ result: 'ask_first', removed: [] });
  const first = ask(start);
  const out = tap(first, 2);
  expect(out).toMatchObject({ result: 'removed', removed: [2] });
  expect(tap(out, 2)).toMatchObject({ result: 'returned', removed: [] });
});

test('убрали Пряню — он фыркает; без него следующей приметы нет', () => {
  const out = tap(clean(ask(createHide())), PRYANYA);
  expect(out.result).toBe('snort');
  expect(wronged(out)).toEqual([PRYANYA]);
  expect(ask(out)).toMatchObject({ asked: 1, result: 'missing' });
  expect(ask(tap(out, PRYANYA))).toMatchObject({ asked: 2, result: null });
});

test('следующая примета — когда убраны все лишние; на втором промахе помогает шпиц', () => {
  const first = ask(createHide());
  const one = ask(first);
  expect(one).toMatchObject({ asked: 1, result: 'extra', removed: [] });
  const two = ask(one);
  expect(two.result).toBe('spitz');
  expect(two.removed).toHaveLength(1);
  expect(impostors(first)).toContain(two.removed[0]);
  const back = ask(ask(tap(clean(first), PRYANYA)));      // убран зря — шпиц возвращает
  expect(back.result).toBe('spitz');
  expect(remaining(back)).toContain(PRYANYA);
});

test('все приметы названы: больше Кондитер не помнит, убранного не выбрать', () => {
  const pair = ask(toPair().state);
  expect(ask(pair)).toBe(pair);
  expect(tap(pair, 2)).toBe(pair);
});

test('мини-игра: приметы всегда указывают ровно на одного', () => {
  let seed = 1;
  const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let n = 0; n < 200; n++) {
    const { cookies, hider, clues } = createArcadeRound(rng);
    expect(cookies.flatMap((cookie, i) => (clues.every(clue => fits(cookie, clue)) ? [i] : []))).toEqual([hider]);
  }
});
