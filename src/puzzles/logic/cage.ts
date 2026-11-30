/** P-CAGE: шпиц толкает коробки в лесенку к клетке, лает Тику и Таку «в глаза», тянет стопор (спека §5). */

export type BoxId = 's' | 'm' | 'l';
/**
 * 4 ряда × 6 колонок: ряд 0 — у клетки (там строится лесенка), ряды 1–2 — рабочие, ряд 3 — проход шпица.
 * Коробку нельзя вернуть из ряда 3 (не встать за ней), поэтому ряд лесенки — крайний, а проход — отдельный ряд.
 */
export interface Cell { row: 0 | 1 | 2 | 3; col: number }
export interface BoxesState { boxes: Record<BoxId, Cell>; spitz: Cell }
export type Dir = 'left' | 'right' | 'back' | 'front';

export const ROWS = 4;
export const COLS = 6;
const BOX_IDS: readonly BoxId[] = ['s', 'm', 'l'];
const DELTA: Record<Dir, { dr: number; dc: number }> = { left: { dr: 0, dc: -1 }, right: { dr: 0, dc: 1 }, back: { dr: -1, dc: 0 }, front: { dr: 1, dc: 0 } };
const DIRS = Object.keys(DELTA) as Dir[];

/** Рабочий ряд 1: большая в колонке 1, средняя в 2, малая в 3; шпиц в проходе, колонка 0. */
export const BOXES_START: BoxesState = {
    boxes: { l: { row: 1, col: 1 }, m: { row: 1, col: 2 }, s: { row: 1, col: 3 } },
    spitz: { row: 3, col: 0 },
};

const same = (a: Cell, b: Cell) => a.row === b.row && a.col === b.col;
const inField = (r: number, c: number) => r >= 0 && r < ROWS && c >= 0 && c < COLS;
const cell = (r: number, c: number): Cell => ({ row: r as Cell['row'], col: c });
const occupied = (s: BoxesState, c: Cell, except?: BoxId) => BOX_IDS.some(b => b !== except && same(s.boxes[b], c));

/** Может ли шпиц дойти до `to` по свободным клеткам (коробки — стены). */
function reachable(s: BoxesState, to: Cell): boolean {
    const seen = new Set<string>([`${s.spitz.row},${s.spitz.col}`]);
    const queue = [s.spitz];
    while (queue.length) {
        const cur = queue.shift() as Cell;
        if (same(cur, to)) return true;
        for (const d of DIRS) {
            const r = cur.row + DELTA[d].dr, c = cur.col + DELTA[d].dc;
            const k = `${r},${c}`;
            if (!inField(r, c) || seen.has(k) || occupied(s, cell(r, c))) continue;
            seen.add(k); queue.push(cell(r, c));
        }
    }
    return false;
}

/** Шпиц может дойти до клетки за коробкой по свободным клеткам, цель в поле и свободна. */
export function canPush(s: BoxesState, box: BoxId, dir: Dir): boolean {
    const b = s.boxes[box];
    const { dr, dc } = DELTA[dir];
    const tr = b.row + dr, tc = b.col + dc;
    const br = b.row - dr, bc = b.col - dc;     // клетка, с которой толкают
    if (!inField(tr, tc) || !inField(br, bc)) return false;
    if (occupied(s, cell(tr, tc), box) || occupied(s, cell(br, bc))) return false;
    return reachable(s, cell(br, bc));
}

/** Коробка на одну клетку, шпиц встаёт на её прежнее место. Недопустимый толчок состояние не меняет. */
export function push(s: BoxesState, box: BoxId, dir: Dir): BoxesState {
    if (!canPush(s, box, dir)) return s;
    const b = s.boxes[box];
    const { dr, dc } = DELTA[dir];
    return { boxes: { ...s.boxes, [box]: cell(b.row + dr, b.col + dc) }, spitz: { ...b } };
}

/** Лесенка у клетки: ряд 0, колонки 3,4,5 (5 — у клетки): s, m, l → ok; заняты все три колонки не по росту → wrong. */
export function staircase(s: BoxesState): 'ok' | 'wrong' | 'none' {
    const at = (col: number) => BOX_IDS.find(b => same(s.boxes[b], cell(0, col)));
    const [a, b, c] = [at(3), at(4), at(5)];
    if (!a || !b || !c) return 'none';
    return a === 's' && b === 'm' && c === 'l' ? 'ok' : 'wrong';
}

const keyOf = (s: BoxesState) => `${BOX_IDS.map(b => `${s.boxes[b].row}${s.boxes[b].col}`).join('')}|${s.spitz.row}${s.spitz.col}`;

function bfs(start: BoxesState): { box: BoxId; dir: Dir }[] | null {
    if (staircase(start) === 'ok') return [];
    const seen = new Map<string, { prev: string | null; move: { box: BoxId; dir: Dir } | null; state: BoxesState }>();
    seen.set(keyOf(start), { prev: null, move: null, state: start });
    const queue = [start];
    while (queue.length) {
        const cur = queue.shift() as BoxesState;
        for (const box of BOX_IDS) for (const dir of DIRS) {
            if (!canPush(cur, box, dir)) continue;
            const next = push(cur, box, dir);
            const k = keyOf(next);
            if (seen.has(k)) continue;
            seen.set(k, { prev: keyOf(cur), move: { box, dir }, state: next });
            if (staircase(next) === 'ok') {
                const path: { box: BoxId; dir: Dir }[] = [];
                for (let at: string | null = k; at; at = seen.get(at)!.prev) { const m = seen.get(at)!.move; if (m) path.unshift(m); }
                return path;
            }
            queue.push(next);
        }
    }
    return null;
}

/** Кратчайшее число толчков до лесенки (-1, если недостижимо). */
export function minPushes(start: BoxesState): number { return bfs(start)?.length ?? -1; }
/** Кратчайшее решение (для e2e и 3-й подсказки). */
export function solvePushes(start: BoxesState): { box: BoxId; dir: Dir }[] { return bfs(start) ?? []; }

/** Точка клетки на полу Часовни (px): колонка 5 — у клетки слева, ряд 0 — дальний. Общая для карты, сцены и e2e. */
export function gridPoint(row: number, col: number): { x: number; y: number } {
    return { x: 1000 - col * 115, y: 790 + row * 70 };
}

// --- эпизод ---------------------------------------------------------------------------------------------------------

export interface CageState { sniffed: boolean; boxes: BoxesState; onTop: boolean; ticTacGone: boolean; stopperOut: boolean; free: boolean }
export type CageAct = { t: 'move'; to: Cell } | { t: 'sniff' } | { t: 'push'; box: BoxId; dir: Dir } | { t: 'climb' } | { t: 'bark' } | { t: 'pull' } | { t: 'reset' };
export type CageLine = { speaker: 'spitz' | 'ksyusha' | 'tik' | 'tak'; key: string };

export const CAGE_START: CageState = { sniffed: false, boxes: BOXES_START, onTop: false, ticTacGone: false, stopperOut: false, free: false };

/** Все ключи реплик эпизода (тест проверяет, что тексты есть в ru.json). */
export const CAGE_TEXT_KEYS: readonly string[] = [
    'chapel.cage.sniff', 'chapel.cage.cant_push', 'chapel.cage.up', 'chapel.cage.fall', 'chapel.cage.too_high',
    'chapel.cage.bark_floor', 'chapel.cage.tictac_flee', 'chapel.cage.bark_again', 'chapel.cage.pull_denied',
    'chapel.cage.pull_floor', 'chapel.cage.unlatch', 'chapel.cage.free', 'chapel.cage.reset',
];

/** Один ход эпизода: новое состояние и реплики (спека §5.2). */
export function cageAct(s: CageState, a: CageAct): { state: CageState; lines: CageLine[] } {
    const line = (speaker: CageLine['speaker'], key: string): CageLine => ({ speaker, key });
    if (s.free) return { state: s, lines: [] };
    switch (a.t) {
        case 'move': {
            if (s.onTop || occupied(s.boxes, a.to) || !inField(a.to.row, a.to.col) || !reachable(s.boxes, a.to)) return { state: s, lines: [] };
            return { state: { ...s, boxes: { ...s.boxes, spitz: { ...a.to } } }, lines: [] };
        }
        case 'sniff':
            return { state: { ...s, sniffed: true }, lines: [line('ksyusha', 'chapel.cage.sniff')] };
        case 'push': {
            if (s.onTop) return { state: s, lines: [] };
            if (!canPush(s.boxes, a.box, a.dir)) return { state: s, lines: [line('spitz', 'chapel.cage.cant_push')] };
            return { state: { ...s, boxes: push(s.boxes, a.box, a.dir) }, lines: [] };
        }
        case 'climb': {
            if (s.onTop) return { state: s, lines: [] };
            const st = staircase(s.boxes);
            if (st === 'ok') return { state: { ...s, onTop: true }, lines: [line('ksyusha', 'chapel.cage.up')] };
            if (st === 'wrong') return { state: { ...s, onTop: false }, lines: [line('spitz', 'chapel.cage.fall')] };
            return { state: s, lines: [line('spitz', 'chapel.cage.too_high')] };
        }
        case 'bark':
            if (!s.onTop) return { state: s, lines: [line('tik', 'chapel.cage.bark_floor')] };
            if (!s.ticTacGone) return { state: { ...s, ticTacGone: true }, lines: [line('tik', 'chapel.cage.tictac_flee'), line('tak', 'chapel.cage.tictac_flee')] };
            return { state: s, lines: [line('spitz', 'chapel.cage.bark_again')] };
        case 'pull':
            if (!s.onTop) return { state: s, lines: [line('spitz', 'chapel.cage.pull_floor')] };
            if (!s.ticTacGone) return { state: s, lines: [line('tik', 'chapel.cage.pull_denied')] };
            return { state: { ...s, stopperOut: true, free: true }, lines: [line('ksyusha', 'chapel.cage.unlatch'), line('ksyusha', 'chapel.cage.free')] };
        case 'reset':
            return { state: { ...s, boxes: BOXES_START, onTop: false }, lines: [line('ksyusha', 'chapel.cage.reset')] };
    }
}
