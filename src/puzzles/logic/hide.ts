export interface Cookie {
    hair: 'curl' | 'zigzag';
    sleeves: boolean;
    buttons: 2 | 3;
    bow: boolean;
}
export type Trait = keyof Cookie;
export type Clue = { [K in Trait]: { trait: K; value: Cookie[K] } }[Trait];
export type Rng = () => number;

const c = (hair: Cookie['hair'], sleeves: boolean, buttons: Cookie['buttons'], bow = false): Cookie => ({ hair, sleeves, buttons, bow });

/** Порядок совпадает с листом `pz_hide_cookies.png` (docs/PUZZLES_CHATGPT.md, № 26): два ряда по шесть. */
export const COOKIES: readonly Cookie[] = [
    c('curl', true, 2), c('zigzag', true, 3), c('zigzag', false, 2, true), c('curl', false, 3), c('curl', true, 2, true), c('zigzag', true, 2),
    c('zigzag', true, 3, true), c('curl', false, 2), c('curl', false, 3, true), c('curl', true, 3), c('zigzag', false, 2), c('zigzag', true, 2, true),
];
/** Пряня: завиток, рукава в глазури, две пуговицы, без бабочки. */
export const PRYANYA = 0;

export const fits = (cookie: Cookie, clue: Clue): boolean => cookie[clue.trait] === clue.value;

// В сюжете все пряники выглядят одинаково. Номера обозначают места на двух лентах.
export const COLUMNS = 4;
export const COUNT = COLUMNS * 2;
type Turn = readonly number[];
export interface HideState {
    phase: 'watch' | 'moving' | 'choose' | 'milk' | 'catch' | 'done';
    target: number;
    turns: Turn[];
    solved: boolean;
}

export function rotate(slot: number, turn: Turn): number {
    const index = turn.indexOf(slot);
    return index < 0 ? slot : turn[(index + 1) % turn.length];
}

// Три шага по соседним местам меняют цвет клетки на шахматной раскраске.
// Поэтому ответ никогда не совпадает с исходной позицией.
export function route(start: number): Turn[] {
    const turns: Turn[] = [];
    let previous = -1, current = start;
    for (let step = 0; step < 3; step++) {
        const choices: Turn[] = [];
        for (let i = 0; i < COLUMNS - 1; i++) {
            const square = [i, i + 1, i + 1 + COLUMNS, i + COLUMNS];
            if (!square.includes(current)) continue;
            for (const turn of [square, [...square].reverse()]) {
                if (rotate(current, turn) !== previous) choices.push(turn);
            }
        }
        const turn = choices[Math.floor(Math.random() * choices.length)];
        turns.push(turn);
        previous = current;
        current = rotate(current, turn);
    }
    return turns;
}

export function createHide(): HideState {
    return { phase: 'watch', target: Math.floor(Math.random() * COUNT), turns: [], solved: false };
}

export function stopBelt(state: HideState): HideState {
    if (state.phase !== 'moving') return state;
    return { ...state, phase: 'choose', target: state.turns.reduce(rotate, state.target), turns: [] };
}

export function showMilk(state: HideState): HideState {
    return state.phase === 'milk' ? { ...state, phase: 'catch' } : state;
}

export function tap(state: HideState, slot: number): HideState {
    if (!Number.isInteger(slot) || slot < 0 || slot >= COUNT) return state;
    const right = slot === state.target;
    switch (state.phase) {
        case 'watch':
            return right ? { ...state, phase: 'moving', turns: route(slot) } : createHide();
        case 'choose':
            return right ? { ...createHide(), phase: 'milk' } : createHide();
        case 'catch':
            return right ? { ...state, phase: 'done', solved: true } : { ...createHide(), phase: 'milk' };
        default:
            return state;
    }
}

// --- Мини-игра после прохождения: приметы верные и названы сразу, искать надо быстро ---

export interface ArcadeRound { cookies: Cookie[]; hider: number; clues: Clue[] }

function shuffle<T>(items: readonly T[], rng: Rng): T[] {
    const out = [...items];
    for (let i = out.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1)) % (i + 1);
        [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
}

export function createArcadeRound(rng: Rng = Math.random): ArcadeRound {
    const cookies = shuffle(COOKIES, rng);
    const hider = Math.floor(rng() * cookies.length) % cookies.length;
    const clues: Clue[] = [];
    let left = cookies;
    for (const trait of shuffle<Trait>(['hair', 'sleeves', 'buttons', 'bow'], rng)) {
        const clue = { trait, value: cookies[hider][trait] } as Clue;
        const next = left.filter(cookie => fits(cookie, clue));
        if (next.length === left.length) continue;   // примета ничего не отсеяла
        clues.push(clue);
        left = next;
    }
    return { cookies, hider, clues };
}
