// P-CAGE «Пятнашки-замок» на дверце клетки (`docs/GAMEPLAY.md` §12б).
// Поле SIZE×SIZE, плашки 1…15, 0 — пустое окно. Цель: 1…15 по порядку, окно внизу справа.

export const SIZE = 4;
export const CELLS = SIZE * SIZE;
/** Сколько случайных ходов от собранного поля даёт расклад: всегда решаем и не слишком длинный. */
export const SCRAMBLE_MOVES = 40;

export type Board = readonly number[];
export type Rng = () => number;

export const SOLVED: Board = Array.from({ length: CELLS }, (_, i) => (i + 1) % CELLS);

const rowOf = (i: number) => Math.floor(i / SIZE);
const colOf = (i: number) => i % SIZE;

function neighbours(i: number): number[] {
    const out: number[] = [];
    if (rowOf(i) > 0) out.push(i - SIZE);
    if (rowOf(i) < SIZE - 1) out.push(i + SIZE);
    if (colOf(i) > 0) out.push(i - 1);
    if (colOf(i) < SIZE - 1) out.push(i + 1);
    return out;
}

export const emptyIndex = (board: Board) => board.indexOf(0);

export function isSolved(board: Board): boolean {
    return board.every((v, i) => v === SOLVED[i]);
}

/** Плашку можно двинуть, если она в одном ряду или столбце с окном: съедет вся цепочка до окна. */
export function canSlide(board: Board, index: number): boolean {
    const e = emptyIndex(board);
    if (index === e || index < 0 || index >= CELLS) return false;
    return rowOf(index) === rowOf(e) || colOf(index) === colOf(e);
}

/**
 * Сдвиг по тапу. Возвращает новое поле и сколько плашек сдвинулось (каждая — один ход),
 * либо null, если тап не по линии окна.
 */
export function slide(board: Board, index: number): { board: Board; moved: number } | null {
    if (!canSlide(board, index)) return null;
    const next = [...board];
    let e = emptyIndex(board);
    const step = rowOf(index) === rowOf(e) ? (index < e ? -1 : 1) : (index < e ? -SIZE : SIZE);
    let moved = 0;
    while (e !== index) {
        next[e] = next[e + step];
        next[e + step] = 0;
        e += step;
        moved++;
    }
    return { board: next, moved };
}

/** Расклад: случайные ходы окна от собранного поля без шага назад. Первый ряд не остаётся целым. */
export function scramble(rng: Rng = Math.random, moves = SCRAMBLE_MOVES): Board {
    for (;;) {
        const board = [...SOLVED];
        let e = emptyIndex(board);
        let prev = -1;
        for (let n = 0; n < moves; n++) {
            const options = neighbours(e).filter(i => i !== prev);
            const pick = options[Math.floor(rng() * options.length) % options.length];
            board[e] = board[pick];
            board[pick] = 0;
            prev = e;
            e = pick;
        }
        if (!isSolved(board) && solvedRows(board) === 0) return board;
    }
}

/** Сколько верхних рядов собрано подряд (для реплик шпица). */
export function solvedRows(board: Board): number {
    let rows = 0;
    for (let r = 0; r < SIZE; r++) {
        for (let c = 0; c < SIZE; c++) {
            const i = r * SIZE + c;
            if (board[i] !== SOLVED[i]) return rows;
        }
        rows++;
    }
    return rows;
}

/** Плашка value стоит на своём месте. */
export const inPlace = (board: Board, value: number) => board[value - 1] === value;

/** Чётность раскладки: решаемы только те, что получаются ходами из собранного поля. */
export function isSolvable(board: Board): boolean {
    let inversions = 0;
    const tiles = board.filter(v => v !== 0);
    for (let a = 0; a < tiles.length; a++) for (let b = a + 1; b < tiles.length; b++) if (tiles[a] > tiles[b]) inversions++;
    const emptyRowFromBottom = SIZE - rowOf(emptyIndex(board));
    return (inversions + emptyRowFromBottom) % 2 === 1;
}

function heuristic(board: Board): number {
    let h = 0;
    for (let i = 0; i < CELLS; i++) {
        const v = board[i];
        if (v === 0) continue;
        const goal = v - 1;
        h += Math.abs(rowOf(i) - rowOf(goal)) + Math.abs(colOf(i) - colOf(goal));
    }
    // Линейные конфликты: две плашки своего ряда стоят в нём в обратном порядке.
    for (let r = 0; r < SIZE; r++) {
        for (let a = 0; a < SIZE; a++) {
            const va = board[r * SIZE + a];
            if (!va || rowOf(va - 1) !== r) continue;
            for (let b = a + 1; b < SIZE; b++) {
                const vb = board[r * SIZE + b];
                if (vb && rowOf(vb - 1) === r && va > vb) h += 2;
            }
        }
    }
    for (let c = 0; c < SIZE; c++) {
        for (let a = 0; a < SIZE; a++) {
            const va = board[a * SIZE + c];
            if (!va || colOf(va - 1) !== c) continue;
            for (let b = a + 1; b < SIZE; b++) {
                const vb = board[b * SIZE + c];
                if (vb && colOf(vb - 1) === c && va > vb) h += 2;
            }
        }
    }
    return h;
}

/**
 * Путь к решению: последовательность индексов плашек, которые по очереди двигать в окно.
 * Взвешенный A* — не самый короткий путь, но быстрый на любом раскладе 4×4. null — не решаемо
 * или не уложились в лимит узлов.
 */
export function solve(board: Board, nodeLimit = 300_000, weight = 2): number[] | null {
    if (isSolved(board)) return [];
    if (!isSolvable(board)) return null;
    interface Node { key: string; board: number[]; g: number; f: number; parent: Node | null; moved: number }
    const start: Node = { key: board.join(','), board: [...board], g: 0, f: weight * heuristic(board), parent: null, moved: -1 };
    const heap: Node[] = [start];
    const best = new Map<string, number>([[start.key, 0]]);
    const push = (n: Node) => {
        heap.push(n);
        let i = heap.length - 1;
        while (i > 0) {
            const p = (i - 1) >> 1;
            if (heap[p].f <= heap[i].f) break;
            [heap[p], heap[i]] = [heap[i], heap[p]];
            i = p;
        }
    };
    const pop = (): Node => {
        const top = heap[0];
        const last = heap.pop()!;
        if (heap.length) {
            heap[0] = last;
            let i = 0;
            for (;;) {
                const l = 2 * i + 1, r = l + 1;
                let m = i;
                if (l < heap.length && heap[l].f < heap[m].f) m = l;
                if (r < heap.length && heap[r].f < heap[m].f) m = r;
                if (m === i) break;
                [heap[m], heap[i]] = [heap[i], heap[m]];
                i = m;
            }
        }
        return top;
    };
    let expanded = 0;
    while (heap.length && expanded < nodeLimit) {
        const node = pop();
        if ((best.get(node.key) ?? Infinity) < node.g) continue;
        expanded++;
        const e = node.board.indexOf(0);
        for (const tile of neighbours(e)) {
            if (node.parent && tile === node.parent.board.indexOf(0)) continue;
            const next = [...node.board];
            next[e] = next[tile];
            next[tile] = 0;
            const key = next.join(',');
            const g = node.g + 1;
            if ((best.get(key) ?? Infinity) <= g) continue;
            best.set(key, g);
            const h = heuristic(next);
            const child: Node = { key, board: next, g, f: g + weight * h, parent: node, moved: tile };
            if (h === 0) {
                const path: number[] = [];
                for (let n: Node | null = child; n && n.parent; n = n.parent) path.push(n.moved);
                return path.reverse();
            }
            push(child);
        }
    }
    return null;
}

/** Какую плашку двигать следующей (индекс клетки), или null. */
export function nextMove(board: Board): number | null {
    return solve(board)?.[0] ?? null;
}
