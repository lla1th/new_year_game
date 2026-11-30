import type { LevelScript, Step } from '../script/types';

/** Третий зов: мяуканье из пещеры, записка М4, тропа открыта (`docs/GAMEPLAY.md` §12б). */
const THIRD_CALL: Step[] = [
    { say: 'ksyusha', key: 'forest.call.3' }, { sfx: 'sfx_meow' }, { say: 'spitz', key: 'forest.call.3b' },
    { setFlag: 'CAVE_FOUND' }, { note: 'NOTE_M4' }, { say: 'ksyusha', key: 'forest.call.found' }, { checkpoint: true },
];

/** Тёмный лес — переходный экран (`docs/WORLD_MAP.md` §3 (8)): одно действие — позвать «Василиса!». */
export const FOREST: LevelScript = {
    levelId: 'FOREST',
    firstScreen: 'path',
    screens: {
        path: {
            map: 'assets/maps/forest_path.json',
            onEnter: [{ ifFlag: 'FOREST_CALL_1', then: [], else: [{ dialog: 'forest_enter' }] }],
            hotspots: [
                { hotspot: 'call', when: 'CAVE_FOUND', onUse: [{ say: 'ksyusha', key: 'forest.call.after' }] },
                { hotspot: 'call', when: 'FOREST_CALL_2', onUse: THIRD_CALL },
                { hotspot: 'call', when: 'FOREST_CALL_1', onUse: [{ say: 'ksyusha', key: 'forest.call.2' }, { setFlag: 'FOREST_CALL_2' }] },
                { hotspot: 'call', onUse: [{ say: 'ksyusha', key: 'forest.call.1' }, { setFlag: 'FOREST_CALL_1' }] },
                { hotspot: 'to_cave', when: 'CAVE_FOUND', onUse: [{ goto: { level: 'CAVE' } }] },
                { hotspot: 'to_cave', onUse: [{ say: 'ksyusha', key: 'forest.cave.locked' }] },
                { hotspot: 'to_square', onUse: [{ goto: { level: 'SQUARE' } }] },
            ],
        },
    },
};
