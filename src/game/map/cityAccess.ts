import { DISTRICT_ORDER, type FlagId, type LevelId } from '../data/types';
import type { GameStateModel } from '../../state/GameStateModel';

export interface DistrictAccess { open: boolean; lockKey?: string }

/** Что открывает район (`docs/WORLD_MAP.md` §2). HOME открыт всегда. */
const OPENED_BY: Record<LevelId, FlagId | null> = {
    HOME: null,
    CHAPEL: 'HOME_LEFT',
    SQUARE: 'TOWER_CABINET_OPEN',
    FAIR: 'TOWER_CABINET_OPEN',
    FACTORY: 'SLEIGH_MOVED',
    STATION: 'TOWER_CABINET_OPEN',
    FOREST: 'GATES_OPEN',
    CAVE: 'CAVE_FOUND',
};

export function districtAccess(state: GameStateModel): Record<LevelId, DistrictAccess> {
    return Object.fromEntries(DISTRICT_ORDER.map(d => {
        const flag = OPENED_BY[d];
        const access: DistrictAccess = flag === null || state.hasFlag(flag) ? { open: true } : { open: false, lockKey: `map.lock.${d}` };
        return [d, access];
    })) as Record<LevelId, DistrictAccess>;
}

/** Карту нельзя открыть, пока идёт действие, катсцена, разговор, игра за шпица или площадь ещё не открыта. */
export function canOpenMap(s: { mapUnlocked: boolean; busy: boolean; cutscene: boolean; talking: boolean; playingAsSpitz: boolean }): boolean {
    return s.mapUnlocked && !s.busy && !s.cutscene && !s.talking && !s.playingAsSpitz;
}

/** Из цеха выпускают, когда он заработал, и ещё раз — в переулок за ключом от саней (подарок Пряне). */
export function factoryHallOpen(has: (flag: FlagId) => boolean): boolean {
    return has('FACTORY_DONE') || (has('FACTORY_PRYANYA_HEARD') && !has('FACTORY_RECONCILED'));
}

/** Ксюша взялась помочь цеху и не уходит в город, пока он не заработает. До разговора с Кондитером уйти можно. */
export function factoryHoldsPlayer(has: (flag: FlagId) => boolean): boolean {
    return has('FACTORY_INTRO') && !has('FACTORY_DONE');
}
