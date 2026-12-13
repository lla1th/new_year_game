export const SIDE = 7;
const COUNT = SIDE ** 2;
const row = (i: number) => Math.floor(i / SIDE);
const randomTile = (rng: () => number) => Math.floor(rng() * 5);
export const adjacent = (a: number, b: number) =>
    a >= 0 && b >= 0 && a < COUNT && b < COUNT && Math.abs(row(a) - row(b)) + Math.abs(a % SIDE - b % SIDE) === 1;

export const HORIZONTAL = 5;
export const VERTICAL = 6;
export const AURORA = 7;
export const isBonus = (kind: number) => kind >= HORIZONTAL;
export type Pair = [number, number];

function scan(tiles: number[], pair?: Pair) {
    const hits = new Set<number>();
    const rewards = new Map<number, number>();
    for (const step of [1, SIDE]) {
        for (let line = 0; line < SIDE; line++) {
            const start = step === 1 ? line * SIDE : line;
            for (let i = 0; i < SIDE;) {
                const first = start + i * step;
                let end = i + 1;
                while (end < SIDE && tiles[first] === tiles[start + end * step]) end++;
                const size = end - i;
                if (size >= 3 && !isBonus(tiles[first])) {
                    const run = Array.from({ length: size }, (_, j) => first + j * step);
                    run.forEach(index => hits.add(index));
                    if (size >= 4) {
                        const at = pair && run.includes(pair[1]) ? pair[1] : pair && run.includes(pair[0]) ? pair[0] : run[Math.floor(size / 2)];
                        const kind = size >= 5 ? AURORA : step === 1 ? HORIZONTAL : VERTICAL;
                        if (rewards.get(at) !== AURORA) rewards.set(at, kind);
                    }
                }
                i = end;
            }
        }
    }
    return { hits, rewards };
}

export function matches(tiles: number[]) { return scan(tiles).hits; }

function addLine(hits: Set<number>, at: number, vertical: boolean) {
    for (let j = 0; j < SIDE; j++) hits.add(vertical ? at % SIDE + j * SIDE : row(at) * SIDE + j);
}

function commonColor(tiles: number[]) {
    const counts = [0, 0, 0, 0, 0];
    for (const tile of tiles) if (!isBonus(tile)) counts[tile]++;
    return counts.indexOf(Math.max(...counts));
}

/** The pair refers to positions after swapping. Tools supply their own initial area. */
export function wave(tiles: number[], pair?: Pair, area?: Set<number>) {
    const { hits, rewards } = scan(tiles, pair);
    const spent = new Set<number>();
    let message = '';
    area?.forEach(i => hits.add(i));
    if (pair) {
        const [a,b] = pair;
        const left = tiles[a], right = tiles[b];
        if (isBonus(left) && isBonus(right)) {
            hits.add(a); hits.add(b);
            spent.add(a); spent.add(b);
            if (left === AURORA && right === AURORA) {
                tiles.forEach((_, i) => hits.add(i));
                message = 'Двойное сияние! Всё поле';
            } else {
                const wide = left === AURORA || right === AURORA;
                // Shift the wide cross inward at the edges to keep all six lines.
                for (const vertical of [false, true]) {
                    const line = vertical ? b % SIDE : row(b);
                    const start = wide ? Math.max(0, Math.min(SIDE - 3, line - 1)) : line;
                    for (let j = start; j < start + (wide ? 3 : 1); j++) addLine(hits, vertical ? j : j * SIDE, vertical);
                }
                message = wide ? 'Полярная буря! Три ряда и три столбца' : 'Перекрёстная вспышка!';
            }
        } else if (isBonus(left) || isBonus(right)) {
            const at = isBonus(left) ? a : b;
            hits.add(at);
            if (tiles[at] === AURORA) {
                const color = tiles[at === a ? b : a];
                tiles.forEach((v, i) => { if (v === color) hits.add(i); });
                spent.add(at);
                message = 'Сияние убирает все фигурки этого цвета!';
            }
        }
    }
    // Set iteration includes newly reached cells. Each bonus fires at most once.
    for (const i of hits) {
        if (spent.has(i) || !isBonus(tiles[i])) continue;
        if (tiles[i] === AURORA) {
            const color = commonColor(tiles);
            tiles.forEach((v,j) => { if (v === color) hits.add(j); });
        } else addLine(hits, i, tiles[i] === VERTICAL);
    }
    return { hits, rewards, message };
}

export function swap(tiles: number[], a: number, b: number) {
    if (!adjacent(a, b)) return null;
    const next = freeSwap(tiles, a, b);
    if (!next) return null;
    if (isBonus(next[a]) || isBonus(next[b])) return next;
    const hits = matches(next);
    return hits.has(a) || hits.has(b) ? next : null;
}

export function hint(tiles: number[], ice: number[], goal?: FrostGoal) {
    let best: number[] = [];
    let score = -1;
    for (let a = 0; a < COUNT; a++) {
        for (const b of [a + 1, a + SIDE]) {
            const next = swap(tiles, a, b);
            if (!next) continue;
            const effect = wave(next, [a,b]);
            let value = effect.rewards.size * 6;
            for (const i of effect.hits) {
                value += ice[i] ? 10 : 1;
                if ((goal?.stars && next[i] === 2) || (goal?.gifts && next[i] === 3)) value += 5;
                if (goal?.keys.some(key => i > key && (i - key) % SIDE === 0)) value += 8;
            }
            if (value > score) { best = [a, b]; score = value; }
        }
    }
    return best;
}

export function freshTiles(rng = Math.random): number[] {
    const tiles: number[] = [];
    for (let i = 0; i < COUNT; i++) {
        let v = randomTile(rng);
        while ((i % SIDE >= 2 && tiles[i - 1] === v && tiles[i - 2] === v)
            || (i >= SIDE * 2 && tiles[i - SIDE] === v && tiles[i - SIDE * 2] === v)) v = (v + 1) % 5;
        tiles.push(v);
    }
    // A guaranteed move even with a constant random source.
    if (!hint(tiles, []).length) return tiles.map((_, i) => i === 1 ? 3 : i === 2 ? 0 : i === 8 ? 0 : (row(i) + i % SIDE) % 5);
    return tiles;
}

export function frostPattern() {
    return Array.from({ length: COUNT }, (_, i) => {
        const d = Math.abs(row(i) - 3) + Math.abs(i % SIDE - 3);
        return d <= 1 ? 2 : d <= 3 ? 1 : 0;
    });
}

export function fall(tiles: number[], hits: Set<number>, rewards = new Map<number, number>(), rng = Math.random) {
    const next = tiles.slice();
    const distance = tiles.map(() => 0);
    for (let c = 0; c < SIDE; c++) {
        let dest = COUNT - SIDE + c;
        for (let i = dest; i >= 0; i -= SIDE) {
            if (hits.has(i) && !rewards.has(i)) continue;
            next[dest] = rewards.get(i) ?? tiles[i];
            distance[dest] = (dest - i) / SIDE;
            dest -= SIDE;
        }
        const count = row(dest) + 1;
        for (; dest >= 0; dest -= SIDE) {
            next[dest] = randomTile(rng);
            distance[dest] = count;
        }
    }
    return { next, distance };
}

export const TOOLS = ['hammer', 'cross', 'swap'] as const;
export type FrostTool = typeof TOOLS[number];
export const STAGES = [
    { title: 'Иней на столике', rule: 'Меняй соседей свайпом или двумя нажатиями. Собирай тройки на льду. Двойная рамка — два слоя.', moves: 18, stock: [2, 1, 1] },
    { title: 'Праздничный заказ', rule: 'Собери звёзды и подарки. Фигурки, убранные бонусами и каскадами, тоже идут в зачёт.', moves: 15, stock: [1, 2, 2] },
    { title: 'Ключи от шкатулки', rule: 'Убирай фигурки под ключами, чтобы опустить их до нижнего ряда. Растопи весь лёд.', moves: 22, stock: [2, 2, 1] },
] as const;

export interface FrostGoal {
    ice: number[];
    stars: number;
    gifts: number;
    keys: number[];
}

export function startGoal(stage: number): FrostGoal {
    const ice = Array<number>(COUNT).fill(0);
    if (stage === 0) return { ice: frostPattern(), stars: 0, gifts: 0, keys: [] };
    if (stage === 1) return { ice, stars: 18, gifts: 18, keys: [] };
    for (const i of [22, 24, 26, 29, 31, 33, 36, 38, 40, 43, 45, 47]) ice[i] = row(i) === 6 ? 2 : 1;
    return { ice, stars: 0, gifts: 0, keys: [1, 3, 5] };
}

export function endlessRound(round: number, previousKind?: number, rng = Math.random) {
    const kinds = [0, 1, 2].filter(kind => kind !== previousKind);
    const kind = kinds[Math.floor(rng() * kinds.length)];
    const difficulty = Math.min(5, Math.floor(round / 3));
    const goal: FrostGoal = { ice: Array<number>(COUNT).fill(0), stars: 0, gifts: 0, keys: [] };
    if (kind === 1) {
        goal.stars = 9 + difficulty + Math.floor(rng() * 5);
        goal.gifts = 9 + difficulty + Math.floor(rng() * 5);
    } else {
        const left = Math.floor(rng() * (SIDE - 3));
        const top = kind === 2 ? 3 : Math.floor(rng() * (SIDE - 3));
        const cells = Array.from({ length: 16 }, (_, i) => (top + Math.floor(i / 4)) * SIDE + left + i % 4);
        const iced = (kind === 2 ? 4 : 7) + difficulty;
        for (let i = 0; i < iced; i++) {
            const [cell] = cells.splice(Math.floor(rng() * cells.length), 1);
            goal.ice[cell] = i < difficulty ? 2 : 1;
        }
        if (kind === 2) goal.keys = [left, left + 3];
    }
    return { kind, goal, moves: (kind === 1 ? 17 : 22) - Math.floor(difficulty / 2) };
}

export function complete(goal: FrostGoal) {
    return !goal.ice.some(Boolean) && !goal.stars && !goal.gifts && !goal.keys.length;
}

/** Keys travel in fixed columns, independently of swaps and refills. */
export function clearGoal(goal: FrostGoal, tiles: number[], hits: Set<number>): FrostGoal {
    const ice = goal.ice.slice();
    let { stars, gifts } = goal;
    for (const i of hits) {
        if (ice[i]) ice[i]--;
        if (tiles[i] === 2 && stars) stars--;
        if (tiles[i] === 3 && gifts) gifts--;
    }
    const keys = goal.keys.map(key => {
        let next = key;
        for (let i = key + SIDE; i < COUNT; i += SIDE) if (hits.has(i)) next += SIDE;
        return next;
    }).filter(key => row(key) < SIDE - 1);
    return { ice, stars, gifts, keys };
}

export function toolHits(tool: Exclude<FrostTool, 'swap'>, index: number) {
    const hits = new Set([index]);
    if (tool === 'cross') {
        for (let i = 0; i < SIDE; i++) {
            hits.add(row(index) * SIDE + i);
            hits.add(index % SIDE + i * SIDE);
        }
    }
    return hits;
}

export function freeSwap(tiles: number[], a: number, b: number) {
    if (a < 0 || b < 0 || a >= COUNT || b >= COUNT || a === b || (tiles[a] === tiles[b] && !isBonus(tiles[a]))) return null;
    const next = tiles.slice();
    [next[a], next[b]] = [next[b], next[a]];
    return next;
}
