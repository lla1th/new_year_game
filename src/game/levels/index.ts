import { DISTRICT_ORDER, type LevelId } from '../data/types';
import type { LevelScript } from '../script/types';
import { HOME } from './HOME';
import { CHAPEL } from './CHAPEL';
import { SQUARE } from './SQUARE';
import { FAIR } from './FAIR';
import { FACTORY } from './FACTORY';
import { STATION } from './STATION';
import { FOREST } from './FOREST';
import { CAVE } from './CAVE';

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

const READY: Partial<Record<LevelId, LevelScript>> = { HOME, CHAPEL, SQUARE, FAIR, FACTORY, STATION, FOREST, CAVE };

export const LEVELS: Record<LevelId, LevelScript> =
    Object.fromEntries(DISTRICT_ORDER.map(d => [d, READY[d] ?? stub(d)])) as Record<LevelId, LevelScript>;

/** Screen to start a district on from a save: an unknown (old or tampered) screen id falls back to the first screen. */
export function startScreen(level: LevelId, screenId: string | null): string | undefined {
    return screenId !== null && screenId in LEVELS[level].screens ? screenId : undefined;
}
