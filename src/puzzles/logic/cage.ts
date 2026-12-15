/**
 * Эпизод в башне (P-CAGE). Стопор Тика и Така держит щеколду и сидит на перемешанном замке-пятнашках внизу дверцы.
 * Шпиц прогоняет близнецов лаем, собирает замок (P-LOCK15), стопор выскакивает, Ксюша открывает щеколду изнутри.
 * Ходьба по комнате остаётся в навигации сцены.
 */
export interface CageState {
    twinsGone: boolean;
    free: boolean;
}

export type CageAction = 'bark' | 'unlock';
export const CAGE_TEXT_KEYS = [
    'chapel.cage.tictac_flee', 'chapel.cage.sniff', 'chapel.cage.unlatch',
] as const;
export type CageLine = typeof CAGE_TEXT_KEYS[number];
type CageResult = { state: CageState; line?: CageLine };

export const CAGE_START: CageState = { twinsGone: false, free: false };

export function cageAct (state: CageState, action: CageAction): CageResult
{
    if (state.free) return { state };
    switch (action) {
        case 'bark':
            if (state.twinsGone) return { state };
            return { state: { ...state, twinsGone: true }, line: 'chapel.cage.tictac_flee' };
        case 'unlock':
            return { state: { twinsGone: true, free: true }, line: 'chapel.cage.unlatch' };
    }
}
