import type { PuzzleId } from './types';

/** Приближённые экраны, в которые можно перетаскивать предметы из инвентаря (инвентарь остаётся видимым). Планы 2–4 дополняют. */
export const PUZZLES_WITH_ITEMS: readonly PuzzleId[] = [];

export type ArcadePuzzle = 'P-FROST' | 'P-BAKE' | 'P-GEN' | 'X1-GALLERY' | 'P-HIDE' | 'P-LOCK15';
