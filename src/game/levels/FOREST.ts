import type { LevelScript, Step } from '../script/types';

/** Третий зов: мяуканье из пещеры, записка М4, тропа открыта (`docs/GAMEPLAY.md` §12б). */
const THIRD_CALL: Step[] = [
    { say: 'ksyusha', key: 'forest.call.3' }, { sfx: 'sfx_meow' }, { say: 'spitz', key: 'forest.call.3b' },
    { setFlag: 'CAVE_FOUND' }, { note: 'NOTE_M4' }, { say: 'ksyusha', key: 'forest.call.found' }, { checkpoint: true },
];

/** Зов на развилке: мяуканье с нужной стороны (панорама звука), снег осыпается с ветки, подпись читается без звука. */
const echo = (n: 1 | 2 | 3, side: 'left' | 'ahead' | 'right'): Step[] => [
    { say: 'ksyusha', key: `forest.call.${n}` },
    { sfx: 'sfx_meow', pan: side === 'left' ? -1 : side === 'right' ? 1 : 0 },
    { anim: `snow_${side}` },
    { say: 'ksyusha', key: `forest.echo.${n}` },
    { setFlag: 'FOREST_HEARD' },
];

const WRONG: Step[] = [{ say: 'ksyusha', key: 'forest.echo.wrong' }];
const NOT_YET: Step[] = [{ say: 'ksyusha', key: 'forest.echo.first' }];
/** Верная дорога: затемнение (перезаход на экран), следующая развилка, нужен новый зов. */
const advance = (flag: 'FOREST_FORK_1' | 'FOREST_FORK_2'): Step[] => [
    { clearFlag: 'FOREST_HEARD' }, { setFlag: flag }, { goto: { level: 'FOREST', screen: 'path' } },
];

/**
 * Тёмный лес (`docs/WORLD_MAP.md` §3 (8)): три развилки. Верная дорога — справа, слева, прямо; её подсказывает мяуканье
 * после зова «Василиса!» (`call`). Неверная — «мы тут уже были», без сброса развилки.
 */
export const FOREST: LevelScript = {
    levelId: 'FOREST',
    firstScreen: 'path',
    screens: {
        path: {
            map: 'assets/maps/forest_path.json',
            onEnter: [{ ifFlag: 'FOREST_FORK_1', then: [], else: [{ dialog: 'forest_enter' }] }],
            hotspots: [
                { hotspot: 'call', when: 'CAVE_FOUND', onUse: [{ say: 'ksyusha', key: 'forest.call.after' }] },
                { hotspot: 'call', when: 'FOREST_FORK_2', onUse: echo(3, 'ahead') },
                { hotspot: 'call', when: 'FOREST_FORK_1', onUse: echo(2, 'left') },
                { hotspot: 'call', onUse: echo(1, 'right') },

                ...(['path_left', 'path_ahead', 'path_right'] as const).flatMap(id => [
                    { hotspot: id, when: 'CAVE_FOUND' as const, onUse: [{ say: 'ksyusha' as const, key: 'forest.call.after' }] },
                ]),
                { hotspot: 'path_right', onUse: [{ ifFlag: 'FOREST_HEARD', then: [{ ifFlag: 'FOREST_FORK_1', then: WRONG, else: advance('FOREST_FORK_1') }], else: NOT_YET }] },
                {
                    hotspot: 'path_left',
                    onUse: [{ ifFlag: 'FOREST_HEARD', then: [{ ifFlag: 'FOREST_FORK_1', then: [{ ifFlag: 'FOREST_FORK_2', then: WRONG, else: advance('FOREST_FORK_2') }], else: WRONG }], else: NOT_YET }],
                },
                { hotspot: 'path_ahead', onUse: [{ ifFlag: 'FOREST_HEARD', then: [{ ifFlag: 'FOREST_FORK_2', then: THIRD_CALL, else: WRONG }], else: NOT_YET }] },

                { hotspot: 'to_cave', when: 'CAVE_FOUND', onUse: [{ goto: { level: 'CAVE' } }] },
                { hotspot: 'to_cave', onUse: [{ say: 'ksyusha', key: 'forest.cave.locked' }] },
                { hotspot: 'to_square', onUse: [{ goto: { level: 'SQUARE', screen: 'gate' } }] },
            ],
        },
    },
};
