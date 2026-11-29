import { DISTRICT_ORDER, type LevelId } from '../data/types';
import type { LevelScript } from '../script/types';

/** Район-заглушка: один экран, выход ведёт на площадь. Настоящие районы подменяют свою запись в LEVELS. */
function stub(levelId: LevelId): LevelScript {
    return {
        levelId,
        firstScreen: 'stub',
        screens: {
            stub: {
                map: 'assets/maps/stub.json',
                hotspots: [{ hotspot: 'exit', onUse: [{ goto: { level: levelId === 'SQUARE' ? 'HOME' : 'SQUARE' } }] }],
            },
        },
    };
}

export const LEVELS: Record<LevelId, LevelScript> =
    Object.fromEntries(DISTRICT_ORDER.map(d => [d, stub(d)])) as Record<LevelId, LevelScript>;

/** Screen to start a district on from a save: an unknown (old or tampered) screen id falls back to the first screen. */
export function startScreen(level: LevelId, screenId: string | null): string | undefined {
    return screenId !== null && screenId in LEVELS[level].screens ? screenId : undefined;
}
