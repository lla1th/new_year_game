import type { FlagId } from '../data/types';
import type { StageId } from '../../puzzles/logic/expressBoard';

type Has = (flag: FlagId) => boolean;

/** Ведёрко со снегом для Пломбира — общее начало двух задач. */
function coolHint(has: Has): string | undefined {
    if (has('EXP_PLOMBIR_COOLED')) return undefined;
    if (!has('EXP_BUCKET_TAKEN')) return 'bucket';
    return has('EXP_BUCKET_FILLED') ? 'cool' : 'snow';
}

function peacockHint(has: Has): string | undefined {
    return has('EXP_DOOR_PEACOCK') ? undefined : coolHint(has) ?? 'key';
}

function plombirHint(has: Has): string | undefined {
    if (has('EXP_DOOR_PLOMBIR')) return undefined;
    return coolHint(has) ?? (has('EXP_HEATER_GOT') ? 'heater' : 'water');
}

function fifaHint(has: Has): string | undefined {
    if (has('EXP_DOOR_FIFA')) return undefined;
    if (!has('EXP_KEY_SHAPE')) return peacockHint(has) ?? (has('EXP_FEATHER_TAKEN') ? 'shape' : 'feather');
    if (!has('EXP_CANE_TAKEN')) return plombirHint(has) ?? (has('EXP_ICICLE_TAKEN') ? 'swap' : 'icicle');
    return 'candy';
}

/** Следующий шаг к купе, без которого на текущий вопрос дела не ответить. */
export function doorHint(stage: StageId, has: Has): string | undefined {
    const step = stage === 'cry' ? peacockHint(has)
        : stage === 'snow' || stage === 'prank' ? plombirHint(has)
            : stage === 'theft' ? fifaHint(has) : undefined;
    return step && `hint.EXPRESS_DOORS.${step}`;
}
