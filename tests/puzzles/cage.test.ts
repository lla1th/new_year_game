import { test, expect } from 'vitest';
import { BOXES_START, CAGE_START, CAGE_TEXT_KEYS, canPush, cageAct, minPushes, push, solvePushes, staircase, type BoxesState, type CageAct, type CageState } from '../../src/puzzles/logic/cage';

const run = (s: CageState, acts: CageAct[]) => acts.reduce((st, a) => cageAct(st, a).state, s);
const applyAll = (s: BoxesState, moves: { box: 's' | 'm' | 'l'; dir: 'left' | 'right' | 'back' | 'front' }[]) => moves.reduce((st, m) => push(st, m.box, m.dir), s);

test('canPush: нельзя, если цель вне поля, занята или шпицу не дойти до клетки за коробкой', () => {
  expect(canPush(BOXES_START, 'm', 'back')).toBe(true);
  expect(canPush(BOXES_START, 'l', 'left')).toBe(false);       // цель (1,0) свободна, но за коробкой (1,2) — средняя
  expect(canPush(BOXES_START, 'm', 'right')).toBe(false);      // цель занята малой
  const trapped: BoxesState = { boxes: { l: { row: 0, col: 1 }, m: { row: 1, col: 0 }, s: { row: 2, col: 3 } }, spitz: { row: 0, col: 0 } };
  expect(canPush(trapped, 's', 'left')).toBe(false);           // шпиц заперт в углу и не дойдёт до клетки за коробкой
});
test('canPush: коробка у края поля не выталкивается наружу', () => {
  const edge: BoxesState = { boxes: { l: { row: 0, col: 5 }, m: { row: 1, col: 0 }, s: { row: 2, col: 2 } }, spitz: { row: 3, col: 5 } };
  expect(canPush(edge, 'l', 'right')).toBe(false);
  expect(canPush(edge, 'l', 'back')).toBe(false);
});
test('push сдвигает коробку на клетку и ставит шпица на её место', () => {
  const next = push(BOXES_START, 'm', 'back');
  expect(next.boxes.m).toEqual({ row: 0, col: 2 });
  expect(next.spitz).toEqual({ row: 1, col: 2 });
  expect(push(BOXES_START, 'l', 'left')).toBe(BOXES_START);   // недопустимый толчок состояние не меняет
});
test('staircase: ok / wrong / none', () => {
  const at = (s: number, m: number, l: number): BoxesState => ({ boxes: { s: { row: 0, col: s }, m: { row: 0, col: m }, l: { row: 0, col: l } }, spitz: { row: 3, col: 0 } });
  expect(staircase(at(3, 4, 5))).toBe('ok');
  expect(staircase(at(5, 4, 3))).toBe('wrong');
  expect(staircase(BOXES_START)).toBe('none');
});
test('minPushes(BOXES_START) в [8, 14], решение кратчайшее и приводит к лесенке', () => {
  const n = minPushes(BOXES_START);
  expect(n).toBeGreaterThanOrEqual(8);
  expect(n).toBeLessThanOrEqual(14);
  const sol = solvePushes(BOXES_START);
  expect(sol).toHaveLength(n);
  expect(staircase(applyAll(BOXES_START, sol))).toBe('ok');
});
test('reset возвращает коробки и шпица на старт из любого состояния', () => {
  const messy = run(CAGE_START, [{ t: 'sniff' }, { t: 'push', box: 'm', dir: 'back' }, { t: 'push', box: 'm', dir: 'right' }]);
  expect(messy.boxes).not.toEqual(BOXES_START);
  const r = cageAct(messy, { t: 'reset' }).state;
  expect(r.boxes).toEqual(BOXES_START);
  expect(r.onTop).toBe(false);
  expect(r.sniffed).toBe(true);        // нюх сохраняется
});
test('полный эпизод: нюх → лесенка → лезем → лай → стопор → свободна', () => {
  let s = run(CAGE_START, [{ t: 'sniff' }, ...solvePushes(BOXES_START).map(m => ({ t: 'push' as const, ...m }))]);
  s = run(s, [{ t: 'climb' }]);
  expect(s.onTop).toBe(true);
  s = run(s, [{ t: 'bark' }]);
  expect(s.ticTacGone).toBe(true);
  const last = cageAct(s, { t: 'pull' });
  expect(last.state.stopperOut).toBe(true);
  expect(last.state.free).toBe(true);
  expect(last.lines.length).toBeGreaterThan(0);
});
test('лай с пола не убирает Тика и Така; стопор до этого не вытянуть', () => {
  const floor = cageAct(CAGE_START, { t: 'bark' });
  expect(floor.state.ticTacGone).toBe(false);
  expect(floor.lines[0].key).toBe('chapel.cage.bark_floor');
  const top = run(CAGE_START, [...solvePushes(BOXES_START).map(m => ({ t: 'push' as const, ...m })), { t: 'climb' }]);
  const denied = cageAct(top, { t: 'pull' });
  expect(denied.state.free).toBe(false);
  expect(denied.lines[0].key).toBe('chapel.cage.pull_denied');
});
test('climb при неверной лесенке — падение, onTop=false; при пустой — «высоко»', () => {
  const wrong: CageState = { ...CAGE_START, boxes: { boxes: { s: { row: 0, col: 5 }, m: { row: 0, col: 4 }, l: { row: 0, col: 3 } }, spitz: { row: 3, col: 0 } } };
  const r = cageAct(wrong, { t: 'climb' });
  expect(r.state.onTop).toBe(false);
  expect(r.lines[0].key).toBe('chapel.cage.fall');
  expect(cageAct(CAGE_START, { t: 'climb' }).lines[0].key).toBe('chapel.cage.too_high');
});
test('все ключи реплик перечислены в CAGE_TEXT_KEYS', () => {
  const acts: CageAct[] = [{ t: 'sniff' }, { t: 'bark' }, { t: 'pull' }, { t: 'climb' }, { t: 'reset' }, { t: 'push', box: 'l', dir: 'left' }];
  for (const a of acts) for (const l of cageAct(CAGE_START, a).lines) expect(CAGE_TEXT_KEYS).toContain(l.key);
});

test('move: шпиц идёт по свободным клеткам; в клетку с коробкой и вне поля — нет; reachability учитывается при толчке', () => {
  const to = { row: 3 as const, col: 4 };
  const moved = cageAct(CAGE_START, { t: 'move', to }).state;
  expect(moved.boxes.spitz).toEqual(to);
  expect(cageAct(CAGE_START, { t: 'move', to: { row: 1, col: 1 } }).state).toBe(CAGE_START);   // там большая коробка
  expect(cageAct(CAGE_START, { t: 'move', to: { row: 3, col: 9 } }).state).toBe(CAGE_START);
});
