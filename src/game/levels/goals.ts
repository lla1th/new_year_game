import type { FlagId } from '../data/types';
import { stageOf } from '../../puzzles/logic/expressBoard';
import { doorHint } from './doorHints';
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
    contextualHint: flag === 'CAVE_FOUND' ? forestHint : flag === 'EXPRESS_SOLVED' ? expressHint : undefined,
}));

function expressHint(hasFlag: (flag: FlagId) => boolean): string | undefined {
    if (hasFlag('EXPRESS_BRYUZGIN_THAWED')) return 'hint.EXPRESS_SOLVED.star';
    if (!hasFlag('EXPRESS_ENTERED')) return undefined;
    const stage = stageOf(hasFlag);
    return doorHint(stage, hasFlag) ?? `hint.EXPRESS_SOLVED.${stage}`;
}

function forestHint(hasFlag: (flag: FlagId) => boolean): string | undefined {
    if (!hasFlag('FOREST_HEARD')) return undefined;
    if (hasFlag('FOREST_FORK_2')) return 'hint.CAVE_FOUND.ahead';
    if (hasFlag('FOREST_FORK_1')) return 'hint.CAVE_FOUND.left';
    return 'hint.CAVE_FOUND.right';
}

/** Текст текущей цели для Дневника. Про дело в экспрессе не говорим, пока Ксюша не вошла в купе. */
export function currentGoalKey(hasFlag: (flag: FlagId) => boolean): string | null {
    const flag = ORDER.find(f => !hasFlag(f));
    if (!flag) return null;
    if (flag === 'EXPRESS_SOLVED') {
        if (hasFlag('EXPRESS_BRYUZGIN_THAWED')) return 'goal.EXPRESS_SOLVED.star';
        if (!hasFlag('EXPRESS_ENTERED')) return 'goal.EXPRESS_SOLVED.train';
    }
    return `goal.${flag}`;
}
