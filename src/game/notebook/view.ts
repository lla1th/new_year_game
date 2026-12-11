import { ALL_NOTE_IDS, EXPRESS_CLUE_IDS, EXTRA_CLUE_IDS, MAIN_CLUE_IDS, type ClueId, type ExpressClueId, type FlagId, type NoteId } from '../data/types';
import { GOALS } from '../levels/goals';
import type { GameStateModel } from '../../state/GameStateModel';

// Milestones are saved by the story. Restoring a game reconstructs the same diary.
const DIARY_ENTRIES = [
    { flag: 'HOME_NOTEBOOK_GOT', id: 'home', image: 'bg_apartment_t23.png' },
    { flag: 'CHAPEL_BRIEFED', id: 'snail', image: 'bg_chapel_t23.png' },
    { flag: 'TOWER_CABINET_OPEN', id: 'tower', image: 'bg_tower_mechanism_t23.png' },
    { flag: 'FAIR_LIT', id: 'fair', image: 'fair_lit.webp' },
    { flag: 'FACTORY_DONE', id: 'factory', image: 'bg_factory_hall_t23.png' },
    { flag: 'EXPRESS_SOLVED', id: 'express', image: 'bg_train_dining_t23.png' },
    { flag: 'SVETA_THAWED', id: 'sveta', image: 'bg_square_tree_t23.png' },
    { flag: 'DEDUCED', id: 'cage', image: 'bg_tower_mechanism_t23.png' },
    { flag: 'CAVE_FOUND', id: 'forest', image: 'bg_forest_t23.png' },
    { flag: 'CAVE_DONE', id: 'vasilisa', image: 'bg_cave_t23.png' },
    { flag: 'MIDNIGHT', id: 'midnight', image: 'bg_square_midnight_t23.png' },
] as const satisfies readonly { flag: FlagId; id: string; image: string }[];

export interface NotebookView {
    diary: (typeof DIARY_ENTRIES)[number][];
    /** Последняя выполненная цель (зачёркнута), затем до трёх ближайших невыполненных. Текст — `goal.<flag>`. */
    goals: { key: string; done: boolean }[];
    /** Семь ячеек У0–У6 и, если найден, волос со стремянки. */
    clues: ({ id: ClueId } | { id: null })[];
    /** Найденные карточки дела экспресса (в порядке нахождения). */
    express: ExpressClueId[];
    /** Найденные записки в порядке ALL_NOTE_IDS. */
    notes: NoteId[];
}

export function notebookView(state: GameStateModel): NotebookView {
    const firstOpen = GOALS.findIndex(g => !state.hasFlag(g.flag));
    const open = firstOpen < 0 ? [] : GOALS.slice(firstOpen).filter(g => !state.hasFlag(g.flag)).slice(0, 3);
    const lastDone = (firstOpen < 0 ? GOALS : GOALS.slice(0, firstOpen)).filter(g => state.hasFlag(g.flag)).at(-1);
    const goals = [
        ...(lastDone ? [{ key: `goal.${lastDone.flag}`, done: true }] : []),
        ...open.map(g => ({ key: `goal.${g.flag}`, done: false })),
    ];
    return {
        diary: DIARY_ENTRIES.filter(entry => state.hasFlag(entry.flag)),
        goals,
        clues: [
            ...MAIN_CLUE_IDS.map(id => (state.hasClue(id) ? { id } : { id: null })),
            ...EXTRA_CLUE_IDS.filter(id => state.hasClue(id)).map(id => ({ id })),
        ],
        express: state.clues.filter((c): c is ExpressClueId => (EXPRESS_CLUE_IDS as readonly string[]).includes(c)),
        notes: ALL_NOTE_IDS.filter(n => state.notes.includes(n)),
    };
}
