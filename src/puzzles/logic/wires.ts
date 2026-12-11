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
