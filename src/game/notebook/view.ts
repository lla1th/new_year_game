import { ALL_CLUE_IDS, ALL_NOTE_IDS, type ClueId, type NoteId } from '../data/types';
import { GOALS } from '../levels/goals';
import type { GameStateModel } from '../../state/GameStateModel';

export interface NotebookView {
    /** Последняя выполненная цель (зачёркнута), затем до трёх ближайших невыполненных. Текст — `goal.<flag>`. */
    goals: { key: string; done: boolean }[];
    /** Ровно 7 ячеек У0–У6; ненайденная — `{ id: null }` (рисуется «?»). */
    clues: ({ id: ClueId } | { id: null })[];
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
        goals,
        clues: ALL_CLUE_IDS.map(id => (state.hasClue(id) ? { id } : { id: null })),
        notes: ALL_NOTE_IDS.filter(n => state.notes.includes(n)),
    };
}
