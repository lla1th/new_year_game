import { expect, test, vi } from 'vitest';
import { wave, type Pair, clearGoal, complete, endlessRound, fall, freeSwap, freshTiles, hint, matches, SIDE, startGoal, swap, toolHits } from '../../src/puzzles/logic/frost';

test('молоток снимает один слой, вихрь учитывает центральную клетку один раз', () => {
    const tiles = freshTiles();
    const ice = startGoal(0);
    const cross = toolHits('cross', 24);
    expect(cross.size).toBe(13);
    const after = clearGoal(ice, tiles, cross);
    expect(after.ice[24]).toBe(1);
    expect(after.ice[16]).toBe(ice.ice[16]);
    const hit = toolHits('hammer', 24);
    expect(hit.size).toBe(1);
    expect(clearGoal(after, tiles, hit).ice[24]).toBe(0);
});

test('обмен работает через всё поле без тройки и отклоняет одинаковые фигуры', () => {
    const tiles = Array.from({length: 49}, (_, i) => (Math.floor(i / 7) + i % 7) % 5);
    expect(swap(tiles, 0, 48)).toBeNull();
    const next = freeSwap(tiles, 0, 48)!;
    expect(next[0]).toBe(tiles[48]);
    expect(next[48]).toBe(tiles[0]);
    expect(matches(next).size).toBe(0);
    expect(freeSwap(tiles, 0, 5)).toBeNull();
});

test('во втором заказе в зачёт идут только подарки и звёзды', () => {
    const goal = startGoal(1);
    expect(complete(goal)).toBe(false);
    const after = clearGoal(goal, [2,3,4,0,2], new Set([0,1,2,3,4]));
    expect([after.stars,after.gifts]).toEqual([16,17]);
    expect(complete({...after, stars: 0})).toBe(false);
});

test('ключи опускаются за каждую убранную клетку ниже и выходят на последнем ряду', () => {
    const goal = startGoal(2);
    const tiles = freshTiles();
    const after = clearGoal(goal, tiles, new Set([1,8,15,16]));
    expect(after.keys).toEqual([15,3,5]);
    const dropped = clearGoal(after, tiles, toolHits('cross', 1));
    expect(dropped.keys).toEqual([3,5]);
    expect(complete({...dropped, keys: []})).toBe(false);
    expect(complete({...dropped, ice: []})).toBe(false);
});

test('бесконечные раунды меняют тип и раскладку задания даже после выхода на максимальную сложность', () => {
    let previousKind: number | undefined;
    let seed = 881;
    const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const layouts = [new Set<string>(), new Set<string>(), new Set<string>()];
    for (let round = 0; round < 80; round++) {
        const { kind, goal, moves } = endlessRound(round, previousKind, random);
        expect(kind).not.toBe(previousKind);
        expect(complete(goal)).toBe(false);
        expect(moves).toBeGreaterThan(0);
        expect(goal.ice).toHaveLength(SIDE ** 2);
        if (kind === 1) {
            expect(goal.stars).toBeGreaterThan(0);
            expect(goal.gifts).toBeGreaterThan(0);
        } else {
            expect(goal.ice.some(Boolean)).toBe(true);
            expect(goal.keys).toHaveLength(kind === 2 ? 2 : 0);
            expect(goal.keys.every(key => key >= 0 && key < SIDE)).toBe(true);
        }
        if (round >= 15) layouts[kind].add(JSON.stringify(goal));
        previousKind = kind;
    }
    expect(layouts.every(variants => variants.size > 1)).toBe(true);
});

test('каждый уровень проходим без инструментов', () => {
    let seed = 881;
    const random = vi.spyOn(Math, 'random').mockImplementation(() => (seed = seed * 16807 % 2147483647) / 2147483647);
    try {
        for (const stage of [0,1,2]) {
            for (let run = 0; run < 10; run++) {
                let goal = startGoal(stage);
                let pair: Pair | undefined;
                let tiles = freshTiles();
                for (let i = 0; i < 400 && !complete(goal); i++) {
                    const { hits, rewards } = wave(tiles, pair);
                    pair = undefined;
                    if (hits.size) {
                        goal = clearGoal(goal, tiles, hits);
                        tiles = fall(tiles, hits, rewards).next;
                    } else {
                        const [a,b] = hint(tiles, goal.ice, goal);
                        if (a !== undefined) pair = [a,b];
                        tiles = a === undefined ? freshTiles() : swap(tiles,a,b)!;
                    }
                }
                expect(complete(goal)).toBe(true);
            }
        }
    } finally { random.mockRestore(); }
});
