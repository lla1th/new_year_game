/** P-SACKS «Мешки» (`docs/QUESTS.md` §3): три мешка, все таблички врут; пробовать можно один мешок за попытку. */
export type SackLabel = 'sugar' | 'salt' | 'mix';
export const LABELS: readonly SackLabel[] = ['sugar', 'salt', 'mix'];

type Grain = Exclude<SackLabel, 'mix'>;

/** Правда под каждой табличкой: «САХАР+СОЛЬ» — сахар, «САХАР» — соль, «СОЛЬ» — смесь. */
const TRUTH: Record<SackLabel, SackLabel> = { mix: 'sugar', sugar: 'salt', salt: 'mix' };

export interface SacksState {
    tasted: { sack: SackLabel; grain: Grain } | null;
    placements: Record<SackLabel, SackLabel | null>;
    mistakes: number;
    solved: boolean;
    error: 'wrong' | null;
}

export function createSacks(): SacksState {
    return { tasted: null, placements: { sugar: null, salt: null, mix: null }, mistakes: 0, solved: false, error: null };
}

export function taste(state: SacksState, sack: SackLabel): SacksState {
    if (state.solved || state.tasted) return state;
    // В пробе одна крупинка. Из смеси в этом раскладе попадается сахар.
    const grain = TRUTH[sack] === 'salt' ? 'salt' : 'sugar';
    return { ...state, tasted: { sack, grain }, error: null };
}

/** Ярлык с занятого места перемещает прежний ярлык на освободившееся место или в лоток. */
export function moveLabel(state: SacksState, label: SackLabel, destination: SackLabel | null): SacksState {
    if (state.solved) return state;
    const source = LABELS.find(sack => state.placements[sack] === label) ?? null;
    if (source === destination) return state;

    const placements = { ...state.placements };
    if (source) placements[source] = destination ? placements[destination] : null;
    if (destination) placements[destination] = label;
    return { ...state, placements, error: null };
}

export function canSubmit(state: SacksState): boolean {
    return !state.solved && state.tasted !== null && LABELS.every(sack => state.placements[sack] !== null);
}

export function submit(state: SacksState): SacksState {
    if (!canSubmit(state)) return state;
    if (LABELS.every(sack => state.placements[sack] === TRUTH[sack])) {
        return { ...state, solved: true, error: null };
    }
    return { ...state, tasted: null, mistakes: state.mistakes + 1, error: 'wrong' };
}
