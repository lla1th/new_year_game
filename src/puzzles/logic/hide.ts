// P-HIDE «Прятки на конвейере»: Пряня притворяется пряником в ряду на ленте.
// Три раунда. В каждом он выдаёт себя своим движением: моргает, косится, вздрагивает.
// Верный клик — лента сдвигается, и Пряня прячется на новом месте. Промахи не наказываются:
// после двух промахов подсказка становится заметнее.

export type Tell = 'blink' | 'peek' | 'wiggle';

/** Сколько фигурок на ленте и чем Пряня выдаёт себя в каждом раунде. */
export const ROUNDS: readonly { slots: number; tell: Tell }[] = [
    { slots: 5, tell: 'blink' },
    { slots: 6, tell: 'peek' },
    { slots: 7, tell: 'wiggle' },
];

/** После стольких промахов в раунде подсказка становится явной. */
export const CLEAR_AFTER_MISSES = 2;

export interface HideState {
    /** Мини-игра после прохождения: раунды не кончаются, лента длиннее, подсказки короче. */
    endless?: boolean;
    round: number;
    hider: number;
    misses: number;
    solved: boolean;
    result: 'caught' | 'miss' | null;
}

export type Rng = () => number;

function pick(slots: number, rng: Rng, avoid = -1): number {
    if (slots < 2) return 0;
    let slot = Math.floor(rng() * slots) % slots;
    if (slot === avoid) slot = (slot + 1 + Math.floor(rng() * (slots - 1))) % slots;
    return slot;
}

const TELLS: readonly Tell[] = ['blink', 'peek', 'wiggle'];
/** Больше пряников на ленту не помещается (ширина ленты 960, пряник 130). */
export const MAX_SLOTS = 8;

/** Раунд бесконечных пряток: каждые два раунда на ленте на пряник больше, выдаёт себя Пряня по кругу. */
export function arcadeRound(round: number): { slots: number; tell: Tell } {
    return { slots: Math.min(MAX_SLOTS, 5 + Math.floor(round / 2)), tell: TELLS[round % TELLS.length] };
}

export function createHide(rng: Rng = Math.random, endless = false, round = 0): HideState {
    const state: HideState = { round, hider: 0, misses: 0, solved: false, result: null };
    if (endless) state.endless = true;
    state.hider = pick(roundInfo(state).slots, rng);
    return state;
}

export function roundInfo(state: Pick<HideState, 'round' | 'endless'>) {
    return state.endless ? arcadeRound(state.round) : ROUNDS[Math.min(state.round, ROUNDS.length - 1)];
}

/** Подсказка в текущем раунде: тонкая или явная (после промахов). */
export function tellStrength(state: HideState): 'subtle' | 'clear' {
    return state.misses >= CLEAR_AFTER_MISSES ? 'clear' : 'subtle';
}

export function guess(state: HideState, slot: number, rng: Rng = Math.random): HideState {
    if (state.solved) return state;
    if (slot !== state.hider) return { ...state, misses: state.misses + 1, result: 'miss' };
    const round = state.round + 1;
    if (!state.endless && round >= ROUNDS.length) return { ...state, round, misses: 0, solved: true, result: 'caught' };
    // Новое место не совпадает со старым номером: игрок видит, что Пряня перебрался.
    const hider = pick(roundInfo({ round, endless: state.endless }).slots, rng, state.hider);
    return { ...state, round, hider, misses: 0, solved: false, result: 'caught' };
}
