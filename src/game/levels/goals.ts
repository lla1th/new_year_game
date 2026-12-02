import type { FlagId } from '../data/types';
import type { Goal } from '../script/types';

/** Цели всей игры по порядку прохождения (`docs/QUESTS.md` §2). Текущая — первая невыполненная. */
const ORDER: FlagId[] = [
    'HOME_SPITZ_FREED', 'HOME_NOTEBOOK_GOT', 'HOME_LEFT', 'CHAPEL_BRIEFED', 'TOWER_CABINET_OPEN',
    'FAIR_LIT', 'SLEIGH_MOVED', 'FACTORY_DONE',
    'EXPRESS_SOLVED', 'SVETA_THAWED', 'CAGE_DONE', 'DEDUCED',
    'GATES_OPEN', 'CAVE_FOUND', 'CAVE_DONE', 'MIDNIGHT',
];

export const GOALS: Goal[] = ORDER.map(flag => ({
    flag,
    hintKeys: [`hint.${flag}.1`, `hint.${flag}.2`, `hint.${flag}.3`],
}));
