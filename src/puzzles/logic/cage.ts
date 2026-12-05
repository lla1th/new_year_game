/** Эпизод в башне. Ходьба по комнате остаётся в навигации сцены. */
export interface CageState {
    sniffed: boolean;
    boxMoved: boolean;
    onTop: boolean;
    twinsGone: boolean;
    free: boolean;
}

export type CageAction = 'sniff' | 'moveBox' | 'climb' | 'descend' | 'bark' | 'pull';
export const CAGE_TEXT_KEYS = [
    'chapel.cage.sniff', 'chapel.cage.check_latch', 'chapel.cage.box_ready', 'chapel.cage.too_high',
    'chapel.cage.bark_floor', 'chapel.cage.tictac_flee', 'chapel.cage.pull_floor', 'chapel.cage.pull_denied',
    'chapel.cage.unlatch',
] as const;
export type CageLine = typeof CAGE_TEXT_KEYS[number];
type CageResult = { state: CageState; line?: CageLine };

export const CAGE_START: CageState = {
    sniffed: false, boxMoved: false, onTop: false, twinsGone: false, free: false,
};

export function cageAct (state: CageState, action: CageAction): CageResult
{
    if (state.free) return { state };
    switch (action) {
        case 'sniff':
            return { state: { ...state, sniffed: true }, line: 'chapel.cage.sniff' };
        case 'moveBox':
            if (state.boxMoved) return { state };
            if (!state.sniffed) return { state, line: 'chapel.cage.check_latch' };
            return { state: { ...state, boxMoved: true }, line: 'chapel.cage.box_ready' };
        case 'climb':
            if (state.onTop) return { state };
            if (!state.boxMoved) return { state, line: 'chapel.cage.too_high' };
            return { state: { ...state, onTop: true } };
        case 'descend':
            return { state: { ...state, onTop: false } };
        case 'bark':
            if (!state.onTop) return { state, line: 'chapel.cage.bark_floor' };
            if (state.twinsGone) return { state };
            return { state: { ...state, twinsGone: true }, line: 'chapel.cage.tictac_flee' };
        case 'pull':
            if (!state.onTop) return { state, line: 'chapel.cage.pull_floor' };
            if (!state.twinsGone) return { state, line: 'chapel.cage.pull_denied' };
            return { state: { ...state, free: true }, line: 'chapel.cage.unlatch' };
    }
}
