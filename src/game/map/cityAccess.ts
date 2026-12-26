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

/** Только места для свободного возвращения. Финальная вечеринка запускается по сюжету. */
export const SHORTCUTS: Record<LevelId, string[]> = {
    HOME: ['street'], CHAPEL: ['tower'], SQUARE: ['tree', 'gate', 'sleigh', 'bar', 'post', 'rink', 'sorting', 'press', 'pond'],
    FAIR: ['backyard'], FACTORY: ['hall', 'storage'],
    STATION: ['corridor', 'corridor_rear', 'dining', 'compartment', 'samovarova', 'fifa', 'peacock', 'plombir', 'ledenchik'],
    FOREST: [], CAVE: [],
};

/** В старых сохранениях учитываем только события, требующие личного визита. */
export function previousVisits(has: (flag: FlagId) => boolean): string[] {
    const visits: string[] = [];
    if (has('SQUARE_REACHED')) visits.push('HOME.apartment', 'HOME.street', 'CHAPEL.chapel', 'CHAPEL.tower', 'SQUARE.square');
    if (has('SQUARE_BAR_HEARD') || has('SQUARE_BAR_DUEL_WON')) visits.push('SQUARE.bar');
    if (has('GATES_OPEN')) visits.push('SQUARE.gate');
    if (has('SLEIGH_MOVED')) visits.push('SQUARE.sleigh');
    if (has('SQUARE_STAR_LIT')) visits.push('SQUARE.tree');
    if (has('FAIR_LIT') || has('FAIR_SHED_DUG')) visits.push('FAIR.entrance', 'FAIR.backyard');
    if (has('FACTORY_INTRO') || has('FACTORY_DONE')) visits.push('FACTORY.yard', 'FACTORY.hall');
    if (has('FACTORY_SACKS_DONE')) visits.push('FACTORY.storage');
    if (has('STATION_TURNSTILE_OPEN') || has('STATION_BIN_SEARCHED')) visits.push('STATION.platform');
    if (has('EXPRESS_ENTERED')) visits.push('STATION.corridor', 'STATION.compartment');
    if (has('FOREST_HEARD') || has('CAVE_FOUND')) visits.push('FOREST.path');
    if (has('CAVE_DONE')) visits.push('CAVE.cave');
    return visits;
}

export function discovered(state: GameStateModel, level: LevelId): boolean {
    return state.levelId === level || state.visitedScreens.some(key => key.startsWith(`${level}.`));
}

export function travelStatus(state: GameStateModel, level: LevelId, screen?: string): 'hidden' | 'held' | 'open' {
    const has = (flag: FlagId) => state.hasFlag(flag);
    if (!districtAccess(state)[level]?.open || !discovered(state, level)) return 'hidden';
    if (screen !== undefined) {
        if (!SHORTCUTS[level].includes(screen) || !state.visitedScreens.includes(`${level}.${screen}`)) return 'hidden';
        if (screen === 'storage' && !has('FACTORY_STORAGE_OPEN')) return 'hidden';
        if (screen === 'sleigh' && has('FACTORY_RECONCILED') && !has('FACTORY_PRYANYA_RODE')) return 'hidden';
        if (level === 'STATION' && !has('STATION_TURNSTILE_OPEN')) return 'hidden';
        if (screen === 'peacock' && !has('EXP_DOOR_PEACOCK')) return 'hidden';
        if (screen === 'plombir' && !has('EXP_DOOR_PLOMBIR')) return 'hidden';
        if (screen === 'fifa' && !has('EXP_DOOR_FIFA')) return 'hidden';
    }
    if ((state.levelId === 'FACTORY' || state.screenId === 'sleigh') && factoryHoldsPlayer(has)) {
        if (level !== 'FACTORY' || (!screen && !factoryHallOpen(has))) return 'held';
    }
    return 'open';
}
