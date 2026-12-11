import { expect, test } from 'vitest';
import { AURORA, HORIZONTAL, VERTICAL, clearGoal, fall, matches, startGoal, swap, toolHits, wave } from '../../src/puzzles/logic/frost';

const board = () => Array.from({ length: 49 }, (_, i) => (Math.floor(i / 7) + i % 7) % 5);

test('четвёрка оставляет бонус на месте обмена, каскадная пятёрка — в середине', () => {
    const tiles = board();
    tiles.splice(0, 5, 0, 0, 2, 0, 4);
    tiles[9] = 0;
    const next = swap(tiles, 9, 2)!;
    const { hits, rewards } = wave(next, [9,2]);
    expect(rewards).toEqual(new Map([[2, HORIZONTAL]]));
    expect(fall(next, hits, rewards).next[2]).toBe(HORIZONTAL);
    next[4] = 0;
    next[5] = 1;
    expect(wave(next).rewards.get(2)).toBe(AURORA);
    const vertical = board();
    for (const i of [0,7,14,21]) vertical[i] = 0;
    const effect = wave(vertical);
    expect(effect.rewards.get(14)).toBe(VERTICAL);
    expect(fall(vertical, effect.hits, effect.rewards).next[21]).toBe(VERTICAL);
});

test.each([
    [HORIZONTAL, HORIZONTAL, 13], [HORIZONTAL, VERTICAL, 13], [VERTICAL, VERTICAL, 13],
    [AURORA, HORIZONTAL, 33], [VERTICAL, AURORA, 33], [AURORA, AURORA, 49],
])('сочетание %i и %i у края и в центре', (one,two,count) => {
    for (const a of [0,23,47]) {
        const tiles = board();
        tiles[a] = one;
        tiles[a+1] = two;
        const next = swap(tiles, a, a+1)!;
        const effect = wave(next, [a,a+1]);
        expect(effect.hits.size).toBe(count);
        expect(effect.hits.has(a) && effect.hits.has(a+1)).toBe(true);
        expect(effect.rewards.size).toBe(0);
    }
});

test('сияние очищает выбранный цвет и засчитывает цели', () => {
    const tiles = board();
    tiles[1] = AURORA;
    const next = swap(tiles,1,2)!;
    const { hits } = wave(next, [1,2]);
    expect([...hits].every(i => next[i] === 2 || i === 2)).toBe(true);
    expect(hits.size).toBe(1 + tiles.filter(v => v === 2).length);
    expect(clearGoal(startGoal(1), next, hits).stars).toBe(18 - (hits.size - 1));
});

test('инструмент запускает цепную реакцию, слой льда в пересечении снимается один раз', () => {
    const tiles = board();
    tiles[21] = HORIZONTAL;
    tiles[24] = VERTICAL;
    tiles[3] = HORIZONTAL;
    const { hits } = wave(tiles, undefined, toolHits('hammer', 21));
    expect(hits.size).toBe(19);
    expect(clearGoal(startGoal(0), tiles, hits).ice[24]).toBe(1);
    tiles.fill(AURORA, 0, 5);
    expect(matches(tiles).size).toBe(0);
});
