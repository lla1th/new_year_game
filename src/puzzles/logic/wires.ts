/** P-GEN «Провода генератора» (`docs/QUESTS.md` §3): соединить три лампочки с клеммами, провода не пересекаются. */
export type WireColor = 'red' | 'yellow' | 'blue';
export interface Cell { r: number; c: number }
export interface WiresLevel { size: number; pairs: { color: WireColor; a: Cell; b: Cell }[] }
export interface WiresState { level: WiresLevel; paths: Partial<Record<WireColor, Cell[]>> }

/** Раскладка 5×5 (подобрана перебором: решение есть, но прямые провода не проходят). Лампочки — в левом столбце. */
export const WIRES_LEVEL: WiresLevel = {
    size: 5,
    pairs: [
        { color: 'red', a: { r: 1, c: 0 }, b: { r: 3, c: 3 } },
        { color: 'yellow', a: { r: 0, c: 0 }, b: { r: 1, c: 4 } },
        { color: 'blue', a: { r: 2, c: 0 }, b: { r: 2, c: 3 } },
    ],
};

const same = (x: Cell, y: Cell) => x.r === y.r && x.c === y.c;
const adjacent = (x: Cell, y: Cell) => Math.abs(x.r - y.r) + Math.abs(x.c - y.c) === 1;

export function createWires(level: WiresLevel): WiresState {
    return { level, paths: {} };
}

/**
 * Проводит провод цвета `color` по клеткам. Путь начинается у конца своего цвета, идёт по соседним клеткам,
 * не повторяется, не заходит в чужие концы и чужие провода. Неверный путь не меняет состояние.
 * Новый путь цвета заменяет прежний.
 */
export function drawPath(state: WiresState, color: WireColor, cells: Cell[]): WiresState {
    const pair = state.level.pairs.find(p => p.color === color);
    if (!pair || cells.length === 0) return state;
    const n = state.level.size;
    const start = cells[0];
    if (!same(start, pair.a) && !same(start, pair.b)) return state;
    const otherEnds = state.level.pairs.filter(p => p.color !== color).flatMap(p => [p.a, p.b]);
    const otherWires = (Object.entries(state.paths) as [WireColor, Cell[]][]).filter(([k]) => k !== color).flatMap(([, v]) => v);
    for (let i = 0; i < cells.length; i++) {
        const cell = cells[i];
        if (cell.r < 0 || cell.c < 0 || cell.r >= n || cell.c >= n) return state;
        if (i > 0 && !adjacent(cells[i - 1], cell)) return state;
        if (cells.findIndex(x => same(x, cell)) !== i) return state;
        if (otherEnds.some(e => same(e, cell)) || otherWires.some(w => same(w, cell))) return state;
    }
    return { ...state, paths: { ...state.paths, [color]: cells.map(x => ({ ...x })) } };
}

/** Решено, когда каждый провод соединяет оба конца своей пары. */
export function isSolved(state: WiresState): boolean {
    return state.level.pairs.every(p => {
        const path = state.paths[p.color];
        if (!path || path.length < 2) return false;
        const first = path[0], last = path[path.length - 1];
        return (same(first, p.a) && same(last, p.b)) || (same(first, p.b) && same(last, p.a));
    });
}
