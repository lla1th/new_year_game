import type { LevelScript, Step } from '../script/types';

/** Ксюша берёт Василису на руки, слёзы размораживают, разговор, детали Часов, в Часовую башню к механизму (`docs/CASE_FILE.md` §7). */
const HUG: Step[] = [
    { say: 'ksyusha', key: 'cave_hug.1' },
    { cutscene: 'vasilisa_thaw' },
    { setFlag: 'CAVE_DONE' },
    { say: 'ksyusha', key: 'cave_hug.2' },
    { dialog: 'cave_talk' },
    { givePart: 'PART_SPRING' }, { givePart: 'PART_GEAR' }, { givePart: 'PART_HANDS' },
    { checkpoint: true },
    { goto: { level: 'CHAPEL', screen: 'tower' } },
];

/** Пещера — убежище Василисы (`docs/WORLD_MAP.md` §3 (9)). Головоломок нет, только разговор. */
export const CAVE: LevelScript = {
    levelId: 'CAVE',
    firstScreen: 'cave',
    screens: {
        cave: {
            map: 'assets/maps/cave_inside.json',
            hotspots: [
                { hotspot: 'sack', when: 'CAVE_DONE', onInspect: [{ say: 'ksyusha', key: 'cave.sack.empty' }] },
                { hotspot: 'vasilisa', unless: 'CAVE_DONE', onUse: HUG, onInspect: [{ say: 'ksyusha', key: 'cave.vasilisa.inspect' }] },
                { hotspot: 'vasilisa', onUse: [{ say: 'vasilisa', key: 'cave.vasilisa.after' }] },
                { hotspot: 'to_forest', onUse: [{ goto: { level: 'FOREST' } }] },
            ],
        },
    },
};
