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
    contextualHint: flag === 'FAIR_LIT' ? fairHint : flag === 'FACTORY_DONE' ? giftHint : flag === 'CAVE_FOUND' ? forestHint : flag === 'EXPRESS_SOLVED' ? expressHint : undefined,
}));

/** Лопату даёт Морковкин. Крюк можно подобрать до визита к нему. */
function fairHint(has: (flag: FlagId) => boolean): string {
    if (has('FAIR_BULBS_IN')) return 'hint.fair.wires';
    if (!has('FAIR_SNOWMAN_NOSE')) return has('SQUARE_BAR_DUEL_WON') ? 'hint.fair.cork' : 'hint.fair.nose';
    if (!has('FAIR_DRIFT_BULB')) return 'hint.fair.snow';
    if (!has('FAIR_BLESK_HUNG')) return has('FAIR_HOOK_TAKEN') ? 'hint.fair.hang' : 'hint.fair.hook';
    return 'hint.fair.install';
}

/** Где искать памятную вещь и когда возвращаться к саням. */
function giftHint(hasFlag: (flag: FlagId) => boolean): string | undefined {
    if (!hasFlag('FACTORY_PRYANYA_HEARD')) return undefined;
    if (hasFlag('FACTORY_RECONCILED')) return 'hint.FACTORY_DONE.valve';
    const things: [id: string, gone: FlagId, memory: FlagId][] = [
        ['hat', 'FAIR_GIFT_HAT_GONE', 'FACTORY_MEM_HAT'], ['wheel', 'FACTORY_GIFT_WHEEL_GONE', 'FACTORY_MEM_WHEEL'],
        ['star', 'FAIR_GIFT_STAR_GONE', 'FACTORY_MEM_STAR'], ['bell', 'SQUARE_GIFT_BELL_GONE', 'FACTORY_MEM_BELL'],
    ];
    const missing = things.filter(([, , memory]) => !hasFlag(memory));
    if (missing.length <= 1) return 'hint.FACTORY_DONE.sleigh';
    if (missing.some(([, gone]) => hasFlag(gone))) return 'hint.FACTORY_DONE.show';
    return `hint.FACTORY_DONE.find_${missing[0][0]}`;   // не хватает хотя бы двух, поэтому колокольчик первым не бывает
}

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
        if ((hasFlag('EXP_GROMOV_HEARD') || stageOf(hasFlag) === 'visits') && !hasFlag('EXP_GROMOV_BOOK')) {
            if (hasFlag('EXP_GROMOV_READY') || hasFlag('EXP_GROMOV_OPEN')) return 'goal.book';
            if (hasFlag('EXP_GROMOV_TOLD')) return 'goal.sign';
            if (hasFlag('EXP_GROMOV_NAME')) return 'goal.marquis';
            return hasFlag('EXP_GROMOV_LIST') ? 'goal.steam' : 'goal.name';
        }
    }
    return `goal.${flag}`;
}
