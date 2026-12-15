export type SackLabel = 'sugar' | 'salt' | 'mix';
export const LABELS: readonly SackLabel[] = ['sugar', 'salt', 'mix'];
export type Observation = 'caramel' | 'crystal';

// There are two ways to arrange all three ingredients so that every old label lies.
const CONTENTS: readonly Readonly<Record<SackLabel, SackLabel>>[] = [
    { sugar: 'salt', salt: 'mix', mix: 'sugar' },
    { sugar: 'mix', salt: 'sugar', mix: 'salt' },
];

export interface SacksState {
    contents: Readonly<Record<SackLabel, SackLabel>>;
    sample: { sack: SackLabel; observation: Observation | null } | null;
    placements: Record<SackLabel, SackLabel | null>;
    mistakes: number;
    solved: boolean;
    error: 'wrong' | 'ambiguous' | null;
}

export function createSacks(reverse = false): SacksState {
    return {
        contents: CONTENTS[reverse ? 1 : 0], sample: null,
        placements: { sugar: null, salt: null, mix: null }, mistakes: 0, solved: false, error: null,
    };
}

/** Only a grain from the sack labelled "mix" is conclusive: that label lies, so the sack holds a pure ingredient. */
export function isConclusive(state: SacksState): boolean {
    return state.sample?.sack === 'mix' && Boolean(state.sample.observation);
}

/** A new grain can be taken when the spoon is empty or holds a heated grain that proves nothing. */
export function canScoop(state: SacksState): boolean {
    const { sample } = state;
    return !state.solved && (!sample || (Boolean(sample.observation) && sample.sack !== 'mix'));
}

export function scoop(state: SacksState, sack: SackLabel): SacksState {
    if (!canScoop(state)) return state;
    return { ...state, sample: { sack, observation: null }, error: null };
}

export function heatSample(state: SacksState): SacksState {
    const { sample, contents } = state;
    if (state.solved || !sample || sample.observation) return state;
    const ingredient = contents[sample.sack];
    // The sample is a single grain. A mixed sack can yield the same result as a pure one.
    const grain = ingredient === 'mix' ? contents.mix : ingredient;
    return { ...state, sample: { ...sample, observation: grain === 'sugar' ? 'caramel' : 'crystal' } };
}

/** A displaced label goes to the vacated hook if there is one, otherwise back to its place on the bench. */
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
    return !state.solved && Boolean(state.sample?.observation) && LABELS.every(sack => state.placements[sack] !== null);
}

export function submit(state: SacksState): SacksState {
    if (!canSubmit(state)) return state;
    if (state.sample?.sack !== 'mix') {
        return { ...state, sample: null, mistakes: state.mistakes + 1, error: 'ambiguous' };
    }
    if (LABELS.every(sack => state.placements[sack] === state.contents[sack])) {
        return { ...state, solved: true, error: null };
    }
    return { ...state, sample: null, mistakes: state.mistakes + 1, error: 'wrong' };
}
