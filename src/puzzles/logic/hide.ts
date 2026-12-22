// P-HIDE «Который из них Пряня?»: двенадцать пряников, рассеянный Кондитер вспоминает приметы.
// Правила: docs/superpowers/specs/2026-12-22-factory-puzzles-design.md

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

/** Последняя примета неверна: Кондитер забыл, сколько у Пряни пуговиц. */
export const STORY_CLUES: readonly Clue[] = [
    { trait: 'bow', value: false },
    { trait: 'hair', value: 'curl' },
    { trait: 'sleeves', value: true },
    { trait: 'buttons', value: 3 },
];
/** После стольких промахов шпиц сам убирает лишнего (или возвращает убранного зря). */
export const HELP_AFTER_MISSES = 2;

export type HideResult = 'removed' | 'returned' | 'snort' | 'ask_first' | 'extra' | 'missing' | 'spitz' | null;

export interface HideState {
    asked: number;
    removed: readonly number[];
    misses: number;
    result: HideResult;
    /** Кого взял игрок, когда осталось двое. Дальше Пряня не выдерживает и выдаёт себя сам. */
    picked: number | null;
    solved: boolean;
}

export const fits = (cookie: Cookie, clue: Clue): boolean => cookie[clue.trait] === clue.value;

export function createHide(): HideState {
    return { asked: 0, removed: [], misses: 0, result: null, picked: null, solved: false };
}

export const remaining = (state: HideState): number[] => COOKIES.map((_, i) => i).filter(i => !state.removed.includes(i));

/** Названы все приметы и остались двое: теперь нажатие — это выбор. */
export const choosing = (state: HideState): boolean => state.asked === STORY_CLUES.length;

/** Подходит под всё, что уже сказал Кондитер. Последняя примета неверна и никого не отсеивает. */
const suits = (state: HideState, index: number) => STORY_CLUES.slice(0, Math.min(state.asked, STORY_CLUES.length - 1)).every(clue => fits(COOKIES[index], clue));

/** Стоят на ленте, хотя под приметы не подходят. */
export const impostors = (state: HideState): number[] => remaining(state).filter(i => !suits(state, i));
/** Убраны зря: под приметы подходят. */
export const wronged = (state: HideState): number[] => state.removed.filter(i => suits(state, i));

/** Промах; на втором подряд шпиц исправляет одну ошибку. */
function miss(state: HideState, result: HideResult): HideState {
    if (state.misses + 1 < HELP_AFTER_MISSES) return { ...state, misses: state.misses + 1, result };
    const [extra] = impostors(state);
    const [back] = wronged(state);
    const removed = extra === undefined ? state.removed.filter(i => i !== back) : [...state.removed, extra];
    return { ...state, removed, misses: 0, result: 'spitz' };
}

/** Следующую примету Кондитер вспоминает, когда с прежними разобрались. */
export function ask(state: HideState): HideState {
    if (state.solved || choosing(state)) return state;
    if (impostors(state).length) return miss(state, 'extra');
    if (wronged(state).length) return miss(state, 'missing');
    return { ...state, asked: state.asked + 1, misses: 0, result: null };
}

/** Нажатие на пряника: отвернуть, вернуть, а когда осталось двое — выбрать. */
export function tap(state: HideState, index: number): HideState {
    if (state.solved || !COOKIES[index]) return state;
    if (choosing(state)) return state.removed.includes(index) ? state : { ...state, picked: index, solved: true, result: null };
    if (state.asked === 0) return { ...state, result: 'ask_first' };
    if (state.removed.includes(index)) return { ...state, removed: state.removed.filter(i => i !== index), result: 'returned' };
    return { ...state, removed: [...state.removed, index], result: index === PRYANYA ? 'snort' : 'removed' };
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
