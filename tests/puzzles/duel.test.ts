import { describe, expect, test } from 'vitest';
import { ACTIONS, createDuel, GIGGLE_LIMIT, MOOD_OF, play, ROUNDS, roundOf, SOFT_GOAL, TOASTS, type Action, type DuelState } from '../../src/puzzles/logic/duel';

const best = (s: DuelState): Action => ({ polish: 'pour', sniff: 'drink', yawn: 'swap' } as const)[roundOf(s).tell];
const run = (pick: (s: DuelState) => Action) => {
  let s = createDuel(), n = 0;
  while (s.status === 'playing' && n++ < 50) s = play(s, pick(s)).state;
  return { s, n };
};

describe('дуэль «Ворчливая кружка»', () => {
  test('приметы честные: каждая всегда ведёт к одному поведению', () => {
    expect(MOOD_OF).toEqual({ polish: 'away', sniff: 'watch', yawn: 'asleep' });
    expect(new Set(ROUNDS.slice(0, 3).map(r => r.tell)).size).toBe(3);   // все три приметы видны сразу
    for (const r of ROUNDS) expect([1, 2, 3]).toContain(r.strength);
  });
  test('честно выпить: крепость получают оба', () => {
    const { state, caught } = play(createDuel(), 'drink');
    const n = ROUNDS[0].strength;
    expect([state.giggle, state.soft, caught]).toEqual([n, n, false]);
  });
  test.each([['polish', 'pour', false], ['polish', 'swap', true], ['sniff', 'pour', true], ['sniff', 'swap', true], ['yawn', 'pour', false], ['yawn', 'swap', false]] as const)(
    '%s + %s: пойман = %s', (tell, action, caught) => {
      const round = ROUNDS.findIndex(r => r.tell === tell), n = ROUNDS[round].strength;
      const out = play({ ...createDuel(), round }, action);
      expect(out.caught).toBe(caught);
      expect(out.state.giggle).toBe(caught ? n : 0);
      expect(out.state.soft).toBe(caught ? 0 : action === 'swap' ? 2 * n : n);
    });
  test('гренка снимает смешинку, их две, и кружка остаётся той же', () => {
    let s: DuelState = { ...createDuel(), giggle: 3 };
    s = play(s, 'toast').state;
    expect([s.giggle, s.toasts, s.round]).toEqual([1, TOASTS - 1, 0]);
    s = play(s, 'toast').state;
    expect(s.giggle).toBe(0);
    expect(play(s, 'toast').state).toEqual(s);
  });
  test('внимательный игрок побеждает, а пить всё честно не выйдет', () => {
    const good = run(best);
    expect(good.s.status).toBe('won');
    expect(good.n).toBeGreaterThanOrEqual(4);
    expect(good.s.soft).toBeGreaterThanOrEqual(SOFT_GOAL);
    expect(run(() => 'drink').s.status).toBe('lost');
    expect(run(() => 'pour').s.status).toBe('lost');
    expect(run(() => 'swap').s.status).toBe('lost');
  });
  test('хихикнула — дуэль сначала, но приметы запомнены', () => {
    const lost = run(() => 'drink').s;
    expect(lost.giggle).toBeGreaterThanOrEqual(GIGGLE_LIMIT);
    const again = createDuel(lost.learned);
    expect(again.learned.length).toBeGreaterThan(0);
    expect([again.giggle, again.soft, again.toasts, again.status]).toEqual([0, 0, TOASTS, 'playing']);
  });
  test('после конца дуэли действия ничего не меняют', () => {
    const won = run(best).s;
    for (const a of ACTIONS) expect(play(won, a).state).toEqual(won);
  });
});
