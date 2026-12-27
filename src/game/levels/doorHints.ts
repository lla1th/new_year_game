import type { FlagId } from '../data/types';
import type { SuspectId } from '../../puzzles/logic/case';
import type { StageId } from '../../puzzles/logic/expressBoard';

type Has = (flag: FlagId) => boolean;

/** Ведёрко со снегом для Пломбира — общее начало двух задач. */
function coolHint(has: Has): string | undefined {
    if (has('EXP_PLOMBIR_COOLED')) return undefined;
    if (!has('EXP_BUCKET_TAKEN')) return 'bucket';
    return has('EXP_BUCKET_FILLED') ? 'cool' : 'snow';
}

function peacockHint(has: Has): string | undefined {
    if (has('EXP_DOOR_PEACOCK')) return undefined;
    return has('EXP_PEACOCK_UNLOCKED') ? gromovHint(has) : coolHint(has) ?? 'key';
}

function plombirHint(has: Has): string | undefined {
    if (has('EXP_DOOR_PLOMBIR')) return undefined;
    return coolHint(has) ?? (has('EXP_HEATER_GOT') ? 'heater' : 'water');
}

function fifaHint(has: Has): string | undefined {
    if (has('EXP_DOOR_FIFA')) return undefined;
    if (!has('EXP_KEY_SHAPE')) return has('EXP_FEATHER_TAKEN') ? 'shape' : 'feather';
    if (!has('EXP_CANE_TAKEN')) return plombirHint(has) ?? (has('EXP_ICICLE_TAKEN') ? 'swap' : 'icicle');
    return 'candy';
}

/** Порядок визитов знает только суфлёр Громов. */
function gromovHint(has: Has): string | undefined {
    if (has('EXP_GROMOV_BOOK')) return undefined;
    if (!has('EXP_GROMOV_HEARD')) return 'whisper';
    if (has('EXP_GROMOV_READY') || has('EXP_GROMOV_OPEN')) return 'enter';
    if (!has('EXP_GROMOV_NAME')) return has('EXP_GROMOV_LIST') ? 'steam' : 'list';
    if (!has('EXP_GROMOV_TOLD')) return 'tell';
    if (!has('EXP_GROMOV_TRADE')) return 'lipstick';
    if (!has('EXP_GROMOV_FOIL')) return 'foil';
    return has('EXP_GROMOV_LIPSTICK') ? 'saucer' : 'trade';
}

/** Следующий шаг к купе, без которого на текущий вопрос дела не ответить. */
export function doorHint(stage: StageId, has: Has): string | undefined {
    const step = stage === 'cry' ? peacockHint(has)
        : stage === 'snow' || stage === 'prank' ? plombirHint(has)
            : stage === 'theft' ? fifaHint(has)
                : stage === 'visits' ? peacockHint(has) ?? gromovHint(has) : undefined;
    return step && `hint.EXPRESS_DOORS.${step}`;
}

/** К кому ведёт подсказка: пассажиры не сидят на месте. */
const HINT_TARGET: Record<string, SuspectId> = {
    'EXPRESS_DOORS.tell': 'peacock', 'EXPRESS_DOORS.saucer': 'peacock',
    'EXPRESS_DOORS.cool': 'plombir', 'EXPRESS_DOORS.water': 'samovarova', 'EXPRESS_DOORS.shape': 'fifa',
    'EXPRESS_DOORS.steam': 'samovarova', 'EXPRESS_DOORS.lipstick': 'fifa', 'EXPRESS_DOORS.trade': 'fifa',
    'EXPRESS_SOLVED.tea': 'samovarova', 'EXPRESS_SOLVED.snow': 'plombir', 'EXPRESS_SOLVED.prank': 'ledenchik', 'EXPRESS_SOLVED.theft': 'fifa',
};

/** Добавка к подсказке, когда нужный пассажир ушёл из ресторана в коридор. */
export function whereHint(key: string, has: Has): string | undefined {
    const who = HINT_TARGET[key.replace(/^hint\./, '').replace(/\.[12]$/, '')];
    return who && passengerLocation(who, has);
}

export function passengerLocation(who: SuspectId, has: Has): string | undefined {
    if (has('EXP_AT_ICE') && (who === 'samovarova' || who === 'plombir')) return 'hint.EXPRESS_WHERE.front';
    if (has('EXP_AT_HAT') && (who === 'fifa' || who === 'ledenchik')) return 'hint.EXPRESS_WHERE.rear';
    if (has('EXP_AT_KEY') && (who === 'peacock' || who === 'plombir')) return 'hint.EXPRESS_WHERE.key';
    return undefined;
}
