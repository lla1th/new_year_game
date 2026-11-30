import type { LevelScript, Step } from '../script/types';

/** Ксюша берёт Василису на руки, слёзы размораживают, разговор, детали Часов, возвращение на площадь (`docs/CASE_FILE.md` §7). */
const HUG: Step[] = [
    { dialog: 'cave_hug' },
    { anim: 'vasilisa_thaw' },
    { setFlag: 'CAVE_DONE' },
    { dialog: 'cave_talk' },
    { givePart: 'PART_SPRING' }, { givePart: 'PART_GEAR' }, { givePart: 'PART_HANDS' },
    { checkpoint: true },
    { goto: { level: 'SQUARE' } },
];

/** Пещера — убежище Василисы (`docs/WORLD_MAP.md` §3 (9)). Головоломок нет, только разговор. */
export const CAVE: LevelScript = {
    levelId: 'CAVE',
    firstScreen: 'cave',
    screens: {
        cave: {
            map: 'assets/maps/cave_inside.json',
            hotspots: [
                { hotspot: 'vasilisa', unless: 'CAVE_DONE', onUse: HUG, onInspect: [{ say: 'ksyusha', key: 'cave.vasilisa.inspect' }] },
                { hotspot: 'vasilisa', onUse: [{ say: 'vasilisa', key: 'cave.vasilisa.after' }] },
                { hotspot: 'to_forest', onUse: [{ goto: { level: 'FOREST' } }] },
            ],
        },
    },
};
