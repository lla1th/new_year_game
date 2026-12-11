import { expect, test, vi } from 'vitest';
import { wave, type Pair, adjacent, fall, freshTiles, frostPattern, hint, matches, swap } from '../../src/puzzles/logic/frost';
import { ALL_LIT, pressRelay, relayHint, SIGNAL_START } from '../../src/puzzles/logic/signals';
import { countSolutions, RETURN_CIRCUIT } from '../../src/puzzles/logic/wires';

test('края строк не соседствуют, пустой обмен отменяется, четвёрка выделяет только совпавшие клетки', () => {
    const tiles = Array.from({length: 49}, (_, i) => (Math.floor(i / 7) + i % 7) % 5);
    expect(adjacent(6,7)).toBe(false);
    expect(swap(tiles,0,1)).toBeNull();
    tiles.fill(4, 0, 4);
    tiles[4] = 2;
    expect(matches(tiles)).toEqual(new Set([0,1,2,3]));
    const { next, distance } = fall(tiles, new Set([7,14]));
    expect(next[14]).toBe(4);
    expect(distance[14]).toBe(2);
    expect(distance[21]).toBe(0);
});

test('раскладки без стартовых рядов, подсказки снимают весь иней', () => {
    let seed = 375;
    const random = vi.spyOn(Math, 'random').mockImplementation(() => (seed = seed * 16807 % 2147483647) / 2147483647);
    try {
        for (let game = 0; game < 12; game++) {
            const ice = frostPattern();
            let pair: Pair | undefined;
            let tiles = freshTiles();
            expect(matches(tiles).size).toBe(0);
            for (let step = 0; step < 300 && ice.some(Boolean); step++) {
                const { hits, rewards } = wave(tiles, pair);
                pair = undefined;
                if (hits.size) {
                    hits.forEach(i => { if (ice[i]) ice[i]--; });
                    tiles = fall(tiles, hits, rewards).next;
                } else {
                    const [a,b] = hint(tiles, ice);
                    if (a !== undefined) pair = [a,b];
                    tiles = a === undefined ? freshTiles() : swap(tiles,a,b)!;
                }
            }
            expect(ice.some(Boolean)).toBe(false);
        }
    } finally { random.mockRestore(); }
});

test('табло решается из любого положения, старт требует шести ходов', () => {
    for (let start = 0; start < ALL_LIT; start++) {
        let mask = start, steps = 0;
        while (mask !== ALL_LIT && steps < 9) {
            mask = pressRelay(mask, relayHint(mask));
            steps++;
        }
        expect(mask).toBe(ALL_LIT);
        if (start === SIGNAL_START) expect(steps).toBe(6);
    }
});

test('у обратной цепи есть ровно одно решение', () => {
    expect(countSolutions(RETURN_CIRCUIT)).toBe(1);
});
