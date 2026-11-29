/** P-SACKS «Мешки» (`docs/QUESTS.md` §3): три мешка, все таблички врут; пробовать можно один мешок за попытку. */
export type SackLabel = 'sugar' | 'salt' | 'mix';
export const LABELS: readonly SackLabel[] = ['sugar', 'salt', 'mix'];

/** Правда под каждой табличкой: «САХАР+СОЛЬ» — сахар, «САХАР» — соль, «СОЛЬ» — смесь. */
const TRUTH: Record<SackLabel, SackLabel> = { mix: 'sugar', sugar: 'salt', salt: 'mix' };

export interface SacksState { tasted: { sack: SackLabel; content: SackLabel } | null; mistakes: number; solved: boolean }

export function createSacks(): SacksState {
    return { tasted: null, mistakes: 0, solved: false };
}

/** Шпиц пробует мешок с табличкой `sack`. */
export function taste(state: SacksState, sack: SackLabel): SacksState & { tasted: { sack: SackLabel; content: SackLabel } } {
    return { ...state, tasted: { sack, content: TRUTH[sack] } };
}

/** Игрок раскладывает настоящие таблички (`guess[табличка на мешке] = что внутри`). Ошибка: +1, проба сбрасывается. */
export function assign(state: SacksState, guess: Record<SackLabel, SackLabel>): SacksState {
    if (state.solved) return state;
    const right = LABELS.every(l => guess[l] === TRUTH[l]);
    return right ? { ...state, solved: true } : { tasted: null, mistakes: state.mistakes + 1, solved: false };
}
