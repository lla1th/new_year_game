import { EXPRESS_CLUE_IDS, EXTRA_CLUE_IDS, MAIN_CLUE_IDS, type ClueId, type ExpressClueId, type FlagId } from '../data/types';
import type { GameStateModel } from '../../state/GameStateModel';

// Milestones are saved by the story. Restoring a game reconstructs the same diary.
// Картинки — миниатюры 640 px из `public/assets/img/diary/` (делает tools/assets/png_to_webp.py).
const DIARY_ENTRIES = [
    { flag: 'HOME_NOTEBOOK_GOT', id: 'home', image: 'home.webp' },
    { flag: 'CHAPEL_BRIEFED', id: 'snail', image: 'snail.webp' },
    { flag: 'TOWER_CABINET_OPEN', id: 'tower', image: 'tower.webp' },
    { flag: 'FAIR_LIT', id: 'fair', image: 'fair.webp' },
    { flag: 'FACTORY_DONE', id: 'factory', image: 'factory.webp' },
    { flag: 'EXPRESS_SOLVED', id: 'express', image: 'express.webp' },
    { flag: 'SVETA_THAWED', id: 'sveta', image: 'sveta.webp' },
    { flag: 'DEDUCED', id: 'cage', image: 'tower.webp' },
    { flag: 'CAVE_FOUND', id: 'forest', image: 'forest.webp' },
    { flag: 'CAVE_DONE', id: 'vasilisa', image: 'cave.webp' },
    { flag: 'MIDNIGHT', id: 'midnight', image: 'midnight.webp' },
] as const satisfies readonly { flag: FlagId; id: string; image: string }[];

export interface NotebookView {
    diary: (typeof DIARY_ENTRIES)[number][];
    /** Улики поиска Духа: семь ячеек У0–У6 и найденные дополнительные (волос со стремянки, находки в башне). */
    clues: ({ id: ClueId } | { id: null })[];
    /** Вкладка «Убийство?»: есть, пока идёт расследование в экспрессе (вошли в купе — ещё не раскрыли). */
    murderOpen: boolean;
    /** Найденные карточки дела экспресса (в порядке нахождения). */
    express: ExpressClueId[];
}

export function notebookView(state: GameStateModel): NotebookView {
    return {
        diary: DIARY_ENTRIES.filter(entry => state.hasFlag(entry.flag)),
        clues: [
            ...MAIN_CLUE_IDS.map(id => (state.hasClue(id) ? { id } : { id: null })),
            ...EXTRA_CLUE_IDS.filter(id => state.hasClue(id)).map(id => ({ id })),
        ],
        murderOpen: state.hasFlag('EXPRESS_ENTERED') && !state.hasFlag('EXPRESS_SOLVED'),
        express: state.clues.filter((c): c is ExpressClueId => (EXPRESS_CLUE_IDS as readonly string[]).includes(c)),
    };
}
