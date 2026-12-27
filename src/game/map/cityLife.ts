import type { FlagId } from '../data/types';

/** Что на карте меняется от дел Ксюши. */
export type MapSight = 'fair' | 'factory' | 'star' | 'forest' | 'cave';

const SIGHTS: Record<MapSight, { when: FlagId; seen: FlagId }> = {
    fair: { when: 'FAIR_LIT', seen: 'SQUARE_MAP_FAIR' },
    factory: { when: 'FACTORY_VALVE_ON', seen: 'SQUARE_MAP_FACTORY' },
    star: { when: 'SQUARE_STAR_LIT', seen: 'SQUARE_MAP_STAR' },
    // Туман над лесом и над пещерой расходится
    forest: { when: 'GATES_OPEN', seen: 'SQUARE_MAP_FOREST' },
    cave: { when: 'CAVE_FOUND', seen: 'SQUARE_MAP_CAVE' },
};

export interface MapLife { awake: MapSight[]; fresh: MapSight[]; seen: FlagId[] }

/** `awake` — уже случилось; `fresh` — игрок видит это на карте впервые, показать на глазах; `seen` — какие флаги после этого поставить. */
export function mapLife(has: (flag: FlagId) => boolean): MapLife {
    const awake = (Object.keys(SIGHTS) as MapSight[]).filter(sight => has(SIGHTS[sight].when));
    const fresh = awake.filter(sight => !has(SIGHTS[sight].seen));
    return { awake, fresh, seen: fresh.map(sight => SIGHTS[sight].seen) };
}
