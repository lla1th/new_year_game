// P-SACKS «Завал на складе»: лебёдкой собрать на тележке три мешка сахара.
// Правила: docs/superpowers/specs/2026-12-22-factory-puzzles-design.md

export type SackKind = 'sugar' | 'salt' | 'flour';
export interface Sack { id: number; kind: SackKind }

export const PALLETS = 3;
export const CART = 3;          // номер места тележки
export const PLACES = 4;
export const CAPACITY = 3;
/** После стольких ходов приходит записка М3, дальше экран показывает следующий ход. */
export const HELP_AFTER = 15;

/** Расклад снизу вверх. Кратчайшее решение — 10 ходов (проверяет тест). */
const START: readonly (readonly SackKind[])[] = [
    ['sugar', 'salt', 'flour'],
    ['salt', 'sugar', 'flour'],
    ['flour', 'sugar', 'salt'],
    [],
];
/** Таблички, которые перевесил Дух: над поддоном врёт каждая (внизу лежит не то, что написано). */
export const TAGS: readonly SackKind[] = ['salt', 'flour', 'sugar'];

export interface SacksState {
    places: readonly (readonly Sack[])[];
    /** Место, с которого поднят верхний мешок. */
    held: number | null;
    /** Мешки, с которых уже осыпалась мука: рисунок виден. */
    seen: readonly number[];
    moves: number;
    solved: boolean;
}

function startPlaces(): Sack[][] {
    let id = 0;
    return START.map(place => place.map(kind => ({ id: id++, kind })));
}

export function createSacks(): SacksState {
    const places = startPlaces();
    return { places, held: null, seen: places.flatMap(p => p.slice(-1).map(s => s.id)), moves: 0, solved: false };
}

/** Начать сначала: мешки на местах, но что уже увидели — помним. Счёт ходов для подсказки не сбрасывается. */
export function resetSacks(state: SacksState): SacksState {
    return state.solved ? state : { ...createSacks(), seen: state.seen, moves: state.moves };
}

const cartIsReady = (places: SacksState['places']) => places[CART].length === CAPACITY && places[CART].every(s => s.kind === 'sugar');

/** Нажатие на место: поднять верхний мешок, поставить поднятый или вернуть его. */
export function press(state: SacksState, place: number): SacksState {
    const { held, places } = state;
    if (state.solved || !places[place]) return state;
    if (held === null) {
        const top = places[place].at(-1);
        if (!top) return state;
        return { ...state, held: place, seen: state.seen.includes(top.id) ? state.seen : [...state.seen, top.id] };
    }
    if (held === place) return { ...state, held: null };
    if (places[place].length >= CAPACITY) return state;
    const sack = places[held].at(-1)!;
    const next = places.map((p, i) => (i === held ? p.slice(0, -1) : i === place ? [...p, sack] : p));
    return { ...state, places: next, held: null, moves: state.moves + 1, solved: cartIsReady(next) };
}

export interface Move { from: number; to: number }

/** Кратчайшее решение перебором в ширину: всего около 13 тысяч раскладов. */
export function solveSacks(places: SacksState['places']): Move[] {
    const letter = { sugar: 'S', salt: 'C', flour: 'F' } as const;
    const start = places.map(p => p.map(s => letter[s.kind]).join(''));
    const seen = new Map<string, { prev: string; move: Move } | null>([[start.join('|'), null]]);
    const queue = [start];
    for (const at of queue) {
        const key = at.join('|');
        if (at[CART] === 'SSS') {
            const path: Move[] = [];
            for (let step = seen.get(key); step; step = seen.get(step.prev)) path.unshift(step.move);
            return path;
        }
        for (let from = 0; from < PLACES; from++) for (let to = 0; to < PLACES; to++) {
            if (from === to || !at[from] || at[to].length >= CAPACITY) continue;
            const next = [...at];
            next[to] += at[from].at(-1);
            next[from] = at[from].slice(0, -1);
            const nextKey = next.join('|');
            if (seen.has(nextKey)) continue;
            seen.set(nextKey, { prev: key, move: { from, to } });
            queue.push(next);
        }
    }
    return [];
}
