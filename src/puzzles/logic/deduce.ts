import type { ClueId } from '../../game/data/types';

/**
 * P-DEDUCE: три фразы с пропусками (`docs/QUESTS.md` §3). Игрок выбирает слово и прикладывает `proofs` улик из
 * `accepts`; карточки экспресса и лишние улики — отвлекающие.
 */
export interface DeducePhrase { id: 'who' | 'where' | 'hide'; options: readonly string[]; answer: number; proofs: number; accepts: readonly ClueId[] }

export const PHRASES: readonly DeducePhrase[] = [
    { id: 'who', options: ['deduce.who.child', 'deduce.who.cat', 'deduce.who.peacock'], answer: 1, proofs: 2, accepts: ['CLUE_CAT_HAT', 'CLUE_FUR', 'CLUE_PAWS'] },
    { id: 'where', options: ['deduce.where.station', 'deduce.where.forest', 'deduce.where.home'], answer: 1, proofs: 2, accepts: ['CLUE_SVETA', 'CLUE_TWO_SPIRITS'] },
    // у этой фразы одна главная улика — У6 (клетка без дверей)
    { id: 'hide', options: ['deduce.hide.warm', 'deduce.hide.no_doors', 'deduce.hide.crowd'], answer: 1, proofs: 1, accepts: ['CLUE_CAGE'] },
];

/** `word` — не то слово; `proof` — слово верное, но улики не те или не столько; `ok` — верно. */
export function checkPhrase(p: DeducePhrase, choice: number, picked: readonly ClueId[]): 'ok' | 'word' | 'proof' {
    if (choice !== p.answer) return 'word';
    const uniq = new Set(picked);
    if (uniq.size !== p.proofs || [...uniq].some(c => !p.accepts.includes(c))) return 'proof';
    return 'ok';
}

/** Хватает ли улик, чтобы вообще начать озарение: по каждой фразе нужно не меньше `proofs` подходящих. */
export const canDeduce = (has: (c: ClueId) => boolean): boolean => PHRASES.every(p => p.accepts.filter(has).length >= p.proofs);
