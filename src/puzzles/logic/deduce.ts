import type { ClueId } from '../../game/data/types';

/** P-DEDUCE: три вопроса озарения (`docs/QUESTS.md` §3). Нужные улики обязательны, лишними могут быть только `extra`. */
export interface DeduceQuestion { id: 'who' | 'where' | 'hide'; need: readonly ClueId[]; extra: readonly ClueId[] }

export const QUESTIONS: readonly DeduceQuestion[] = [
    { id: 'who', need: ['CLUE_CAT_HAT', 'CLUE_FUR', 'CLUE_PAWS'], extra: ['CLUE_COSTUME_TAG'] },
    { id: 'where', need: ['CLUE_SVETA', 'CLUE_TWO_SPIRITS'], extra: ['CLUE_COSTUME_TAG'] },
    { id: 'hide', need: ['CLUE_CAGE'], extra: [] },
];

export function checkAnswer(q: DeduceQuestion, picked: readonly ClueId[]): boolean {
    return q.need.every(c => picked.includes(c)) && picked.every(c => q.need.includes(c) || q.extra.includes(c));
}

/** Хватает ли улик, чтобы вообще начать озарение. */
export const canDeduce = (has: (c: ClueId) => boolean): boolean => QUESTIONS.every(q => q.need.every(has));
