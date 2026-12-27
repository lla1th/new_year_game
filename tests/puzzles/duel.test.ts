import { describe, expect, test } from 'vitest';
import { ACTIONS, canPlay, createDuel, cupAt, CUPS, GIGGLE_LIMIT, GRACE_MS, HOLD_MS, lookAt, loopOf, moodFor, play, pourAgain, REST, SOFT_GOAL, TELL_MS, TOASTS, type Action, type DuelState, type Mood } from '../../src/puzzles/logic/duel';

type Move = [Action, Mood];
const run = (pick: (s: DuelState) => Move, start = createDuel()) => {
  let s = start, n = 0;
  while (s.status === 'playing' && n++ < 60) s = play(s, ...pick(s)).state;
  return { s, n };
};
/** Внимательный игрок: крепкое — хитростью, слабое — честно и у него на глазах. */
const careful = (s: DuelState): Move => cupAt(s.round) > 1 && canPlay(s, 'swap') ? ['swap', 'asleep']
  : cupAt(s.round) > 1 && canPlay(s, 'pour') ? ['pour', 'away'] : ['drink', 'watch'];
const states = [createDuel(), { ...createDuel(), awake: 2 }, { ...createDuel(), round: 1 }, { ...createDuel(), round: 4, chew: 1, awake: 1 }];
const FULL = 60_000;

describe('дуэль «Ворчливая кружка»', () => {
  test('есть время распознать примету и выбрать предмет', () => {
    expect(TELL_MS).toBeGreaterThanOrEqual(2000);
    expect(Math.min(...Object.values(HOLD_MS))).toBeGreaterThanOrEqual(4500);
    expect(GRACE_MS).toBeGreaterThanOrEqual(750);
  });
  test('Хмурыч не следит вечно: из любого состояния скоро отворачивается', () => {
    for (const s of states) for (let from = 0; from < FULL; from += 100) {
      let wait = 0;
      while (lookAt(s, from + wait).mood === 'watch') wait += 50;
      expect(wait).toBeLessThanOrEqual(TELL_MS + HOLD_MS.watch + 50);
    }
  });
  test('перед каждой сменой есть примета; выспавшийся не дремлет', () => {
    expect(lookAt(createDuel(), 0)).toEqual({ tell: 'polish', mood: 'away', turning: true });
    expect(lookAt(createDuel(), TELL_MS).turning).toBe(false);
    expect(loopOf(createDuel())).toContain('yawn');
    expect(loopOf({ ...createDuel(), awake: 1 })).not.toContain('yawn');
  });
  test('рискованный ход доступен даже под взглядом Хмурыча', () => {
    const s = createDuel();
    const watch = TELL_MS + HOLD_MS.away + GRACE_MS;
    for (const action of ['pour', 'swap'] as const) {
      expect(canPlay(s, action)).toBe(true);
      expect(play(s, action, moodFor(s, action, watch)).caught).toBe(true);
    }
  });
  test('нажала на миг позже — засчитано, заметно позже — попалась', () => {
    const end = TELL_MS + HOLD_MS.away;
    expect(moodFor(createDuel(), 'pour', end + GRACE_MS - 50)).toBe('away');
    expect(moodFor(createDuel(), 'pour', end + GRACE_MS + 50)).toBe('watch');
    expect(moodFor(createDuel(), 'drink', end + 50)).toBe('watch');
  });
  test.each([['away', 'pour', false], ['away', 'swap', true], ['watch', 'pour', true], ['watch', 'swap', true], ['asleep', 'pour', false], ['asleep', 'swap', false]] as const)(
    '%s + %s: пойман = %s', (mood, action, caught) => {
      const n = CUPS[0], { state, caught: got } = play(createDuel(), action, mood);
      expect(got).toBe(caught);
      expect([state.giggle, state.soft]).toEqual(caught ? [n, 0] : [0, action === 'swap' ? 2 * n : n]);
      expect(action === 'pour' ? state.chew : state.awake).toBe(caught ? 0 : REST);
    });
  test('честный глоток у него на глазах ценнее', () => {
    expect(play(createDuel(), 'drink', 'away').state.soft).toBe(CUPS[0]);
    expect(play(createDuel(), 'drink', 'watch').state.soft).toBe(CUPS[0] + 1);
  });
  test('удачная хитрость отдыхает две кружки и возвращается', () => {
    let s = play(createDuel(), 'pour', 'away').state;
    expect(canPlay(s, 'pour')).toBe(false);
    expect(play(s, 'pour', 'away').state).toBe(s);
    for (let i = 0; i < REST; i++) s = play(s, 'drink', 'watch').state;
    expect(canPlay(s, 'pour')).toBe(true);
  });
  test('гренка снимает смешинку, кружка остаётся той же', () => {
    let s = play({ ...createDuel(), giggle: 3 }, 'toast', 'watch').state;
    expect([s.giggle, s.toasts, s.round]).toEqual([1, TOASTS - 1, 0]);
    s = play(s, 'toast', 'watch').state;
    expect(s.giggle).toBe(0);
    expect(canPlay(s, 'toast')).toBe(false);
  });
  test('внимательный побеждает с запасом и без гренок; только пить — не выйдет', () => {
    const good = run(careful);
    expect(good.s.status).toBe('won');
    expect(good.s.toasts).toBe(TOASTS);
    expect(good.s.giggle).toBeLessThanOrEqual(GIGGLE_LIMIT / 2);
    expect(good.n).toBeGreaterThanOrEqual(5);
    expect(good.n).toBeLessThanOrEqual(8);
    expect(run(s => s.giggle > 1 && s.toasts ? ['toast', 'watch'] : ['drink', 'watch']).s.status).toBe('lost');
  });
  test('две оплошности подряд дуэль не губят', () => {
    let s = createDuel();
    s = play(s, 'pour', 'watch').state; s = play(s, 'swap', 'watch').state;
    expect(run(x => x.giggle >= 2 && x.toasts ? ['toast', 'watch'] : careful(x), s).s.status).toBe('won');
  });
  test('хихикнула — Хмурыч остаётся наполовину размякшим, и даже упрямец однажды победит', () => {
    const again = pourAgain({ ...createDuel(), soft: 15, giggle: GIGGLE_LIMIT, status: 'lost' });
    expect(again).toEqual({ ...createDuel(), soft: 7 });
    let s = createDuel(), tries = 0;
    while (s.status !== 'won' && tries++ < 10) { s = run(x => x.giggle > 1 && x.toasts ? ['toast', 'watch'] : ['drink', 'watch'], s).s; if (s.status === 'lost') s = pourAgain(s); }
    expect(s.status).toBe('won');
  });
  test('после конца дуэли действия ничего не меняют', () => {
    const won = run(careful).s;
    expect(won.soft).toBeGreaterThanOrEqual(SOFT_GOAL);
    for (const a of ACTIONS) expect(play(won, a, 'asleep').state).toBe(won);
  });
});
