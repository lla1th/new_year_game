/** P-GEN «Провода генератора» (`docs/QUESTS.md` §3): соединить три лампочки с клеммами, провода не пересекаются. */
export type WireColor = 'red' | 'yellow' | 'blue';
export interface Cell { r: number; c: number }
export interface WiresLevel {
    size: number; pairs: { color: WireColor; a: Cell; b: Cell }[];
    /** Заклёпанные клетки: провод через них не пройдёт. */
    blocked?: Cell[];
    /** Решено только если провода покрывают все не-заклёпанные клетки. */
    fillAll?: boolean;
}
export interface WiresState { level: WiresLevel; paths: Partial<Record<WireColor, Cell[]>> }

/**
 * Раскладка 6×6 «заполнить всё» (подобрана перебором: единственное решение, три заклёпанные клетки, ни один провод не идёт кратчайшим путём).
 * Лампочки — в левом столбце; провода должны покрыть все свободные клетки панели.
 */
export const WIRES_LEVEL: WiresLevel = {
    size: 6,
    pairs: [
        { color: 'red', a: { r: 1, c: 0 }, b: { r: 0, c: 2 } },
        { color: 'yellow', a: { r: 3, c: 0 }, b: { r: 0, c: 4 } },
        { color: 'blue', a: { r: 4, c: 0 }, b: { r: 3, c: 3 } },
    ],
    blocked: [{ r: 2, c: 5 }, { r: 2, c: 0 }, { r: 5, c: 0 }],
    fillAll: true,
};

const same = (x: Cell, y: Cell) => x.r === y.r && x.c === y.c;
const adjacent = (x: Cell, y: Cell) => Math.abs(x.r - y.r) + Math.abs(x.c - y.c) === 1;

export function createWires(level: WiresLevel): WiresState {
    return { level, paths: {} };
}

/**
 * Проводит провод цвета `color` по клеткам. Путь начинается у конца своего цвета, идёт по соседним клеткам,
 * не повторяется, не заходит в чужие концы и чужие провода. Неверный путь не меняет состояние.
 * Новый путь цвета заменяет прежний после движения от клеммы.
 */
export function drawPath(state: WiresState, color: WireColor, cells: Cell[]): WiresState {
    const pair = state.level.pairs.find(p => p.color === color);
    if (!pair || cells.length < 2) return state;
    const n = state.level.size;
    const start = cells[0];
    if (!same(start, pair.a) && !same(start, pair.b)) return state;
    const otherEnds = state.level.pairs.filter(p => p.color !== color).flatMap(p => [p.a, p.b]);
    const otherWires = (Object.entries(state.paths) as [WireColor, Cell[]][]).filter(([k]) => k !== color).flatMap(([, v]) => v);
    for (let i = 0; i < cells.length; i++) {
        const cell = cells[i];
        if (cell.r < 0 || cell.c < 0 || cell.r >= n || cell.c >= n) return state;
        if (state.level.blocked?.some(b => same(b, cell))) return state;
        if (i > 0 && !adjacent(cells[i - 1], cell)) return state;
        if (cells.findIndex(x => same(x, cell)) !== i) return state;
        if (otherEnds.some(e => same(e, cell)) || otherWires.some(w => same(w, cell))) return state;
    }
    return { ...state, paths: { ...state.paths, [color]: cells.map(x => ({ ...x })) } };
}

export type WirePair = WiresLevel['pairs'][number];

export function joinsPair(cells: Cell[], pair: WirePair): boolean {
    const first = cells[0], last = cells[cells.length - 1];
    return cells.length > 1 && (same(first, pair.a) && same(last, pair.b) || same(first, pair.b) && same(last, pair.a));
}

/** Extend or undo one cell, for both continuous dragging and sequential taps. */
export function extendWirePath(state: WiresState, pair: WirePair, cells: Cell[], cell: Cell): Cell[] {
    const last = cells[cells.length - 1];
    if (!last || !adjacent(last, cell)) return cells;
    if (cells.length > 1 && same(cells[cells.length - 2], cell)) return cells.slice(0, -1);
    if (joinsPair(cells, pair)) return cells;
    const next = [...cells, cell];
    return drawPath(state, pair.color, next) !== state ? next : cells;
}

/** A restarted touch cable releases its previous cells even before its next segment is drawn. */
export function commitTouchPath(state: WiresState, pair: WirePair, cells: Cell[]): WiresState {
    if (cells.length === 1 && (same(cells[0], pair.a) || same(cells[0], pair.b))) {
        const paths = { ...state.paths };
        delete paths[pair.color];
        return { ...state, paths };
    }
    return drawPath(state, pair.color, cells);
}

/** Не-заклёпанные клетки, по которым не проходит ни один провод. */
export function emptyCells(state: WiresState): Cell[] {
    const n = state.level.size;
    const used = Object.values(state.paths).flatMap(v => v ?? []);
    const out: Cell[] = [];
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
        const cell = { r, c };
        if (state.level.blocked?.some(b => same(b, cell))) continue;
        if (!used.some(u => same(u, cell))) out.push(cell);
    }
    return out;
}

function enumerate(level: WiresLevel, limit: number, onSolution?: (paths: Record<WireColor, Cell[]>) => void): number {
    const n = level.size;
    const blocked = new Set((level.blocked ?? []).map(b => `${b.r},${b.c}`));
    const used = new Set<string>(blocked);
    const key = (x: Cell) => `${x.r},${x.c}`;
    for (const p of level.pairs) { used.add(key(p.a)); used.add(key(p.b)); }
    const total = n * n - blocked.size;
    const paths = {} as Record<WireColor, Cell[]>;
    let found = 0;
    const colorStep = (i: number, covered: number): void => {
        if (found >= limit) return;
        if (i === level.pairs.length) {
            if (!level.fillAll || covered === total) { found++; onSolution?.({ ...paths }); }
            return;
        }
        const { a, b, color } = level.pairs[i];
        const cur: Cell[] = [a];
        const walk = (at: Cell): void => {
            if (found >= limit) return;
            for (const [dr, dc] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) {
                const nx = { r: at.r + dr, c: at.c + dc };
                if (nx.r < 0 || nx.c < 0 || nx.r >= n || nx.c >= n) continue;
                if (same(nx, b)) { paths[color] = [...cur, b]; colorStep(i + 1, covered + cur.length + 1); continue; }
                if (used.has(key(nx))) continue;
                used.add(key(nx)); cur.push(nx);
                walk(nx);
                cur.pop(); used.delete(key(nx));
            }
        };
        walk(a);
    };
    colorStep(0, 0);
    return found;
}

/** Сколько есть решений (останавливается на `limit`). */
export function countSolutions(level: WiresLevel, limit = 2): number {
    return enumerate(level, limit);
}

/** Первое решение (для e2e и подсказки): провода по цветам. */
export function solveWires(level: WiresLevel): Record<WireColor, Cell[]> | null {
    let out: Record<WireColor, Cell[]> | null = null;
    enumerate(level, 1, p => { out = p; });
    return out;
}

/** Решено, когда каждый провод соединяет оба конца своей пары (и при fillAll покрыты все свободные клетки). */
export function isSolved(state: WiresState): boolean {
    if (state.level.fillAll && emptyCells(state).length > 0) return false;
    return state.level.pairs.every(p => {
        const path = state.paths[p.color];
        if (!path || path.length < 2) return false;
        const first = path[0], last = path[path.length - 1];
        return (same(first, p.a) && same(last, p.b)) || (same(first, p.b) && same(last, p.a));
    });
}

/** Обратная цепь гирлянды. Даже соседние красные контакты требуют обхода. */
export const RETURN_CIRCUIT: WiresLevel = {
    size: 6, fillAll: true,
    pairs: [
        { color: 'red', a: { r: 3, c: 5 }, b: { r: 2, c: 5 } },
        { color: 'yellow', a: { r: 2, c: 0 }, b: { r: 2, c: 3 } },
        { color: 'blue', a: { r: 4, c: 4 }, b: { r: 2, c: 1 } },
    ],
    blocked: [{ r: 0, c: 3 }, { r: 3, c: 3 }, { r: 5, c: 2 }, { r: 1, c: 1 }],
};

// --- Мини-игры после прохождения: случайные панели -----------------------------------------------------

export type Rng = () => number;
const COLORS: readonly WireColor[] = ['red', 'yellow', 'blue'];
const randInt = (rng: Rng, n: number) => Math.min(n - 1, Math.floor(rng() * n));

/** Случайный путь через все клетки поля n×n (алгоритм backbite от «змейки»). */
export function randomHamiltonPath(n: number, rng: Rng = Math.random): Cell[] {
    const path: Cell[] = [];
    for (let r = 0; r < n; r++) for (let i = 0; i < n; i++) path.push({ r, c: r % 2 ? n - 1 - i : i });
    const index = new Map<string, number>();
    const key = (x: Cell) => `${x.r},${x.c}`;
    const reindex = (from: number, to: number) => { for (let i = from; i <= to; i++) index.set(key(path[i]), i); };
    reindex(0, path.length - 1);
    const reverse = (from: number, to: number) => {
        for (let a = from, b = to; a < b; a++, b--) [path[a], path[b]] = [path[b], path[a]];
        reindex(from, to);
    };
    for (let step = 0; step < 40 * n * n; step++) {
        const fromEnd = rng() < 0.5;
        const end = fromEnd ? path[path.length - 1] : path[0];
        const [dr, dc] = [[0, 1], [1, 0], [0, -1], [-1, 0]][randInt(rng, 4)];
        const next = { r: end.r + dr, c: end.c + dc };
        if (next.r < 0 || next.c < 0 || next.r >= n || next.c >= n) continue;
        const i = index.get(key(next))!;
        if (fromEnd) { if (i !== path.length - 2) reverse(i + 1, path.length - 1); }
        else if (i !== 1) reverse(0, i - 1);
    }
    return path;
}

/**
 * Случайная панель 6×6 «заполнить всё». Путь через всё поле режется на три провода, клетки на стыках и конец пути
 * становятся заклёпками, так что решение есть всегда. Отбрасываются слишком простые: концы провода рядом
 * или провод, который можно протянуть кратчайшим путём. Единственность решения не проверяется: перебор слишком долгий.
 */
export function randomWiresLevel(round: number, rng: Rng = Math.random, size = 6): WiresLevel {
    const rivets = round % 3 === 2 ? 2 : 3;
    const min = 5;
    let fallback: WiresLevel | null = null;
    for (let attempt = 0; attempt < 200; attempt++) {
        const path = randomHamiltonPath(size, rng);
        const usable = path.length - rivets;   // две заклёпки на стыках, остальные — в конце пути
        const first = min + randInt(rng, usable - 3 * min + 1);
        const second = min + randInt(rng, usable - first - 2 * min + 1);
        const pieces = [path.slice(0, first), path.slice(first + 1, first + 1 + second), path.slice(first + second + 2, path.length - (rivets - 2))];
        const blocked = [path[first], path[first + second + 1], ...path.slice(path.length - (rivets - 2))];
        const colors = [...COLORS].sort(() => rng() - 0.5);
        const level: WiresLevel = {
            size, fillAll: true, blocked,
            pairs: pieces.map((piece, i) => ({ color: colors[i], a: piece[0], b: piece[piece.length - 1] })),
        };
        fallback ??= level;
        const easy = pieces.some(piece => {
            const a = piece[0], b = piece[piece.length - 1];
            return piece.length <= Math.abs(a.r - b.r) + Math.abs(a.c - b.c) + 1 || adjacent(a, b);
        });
        if (!easy) return level;
    }
    return fallback!;
}
