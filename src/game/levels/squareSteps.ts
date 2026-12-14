import type { Step } from '../script/types';

/** Шаги площади, общие для экранов `square` (новый формат) и `tree` (старый). */
export const TO_TREE: Step = { goto: { level: 'SQUARE', screen: 'tree' } };

export const SVETA_STORY: Step[] = [
    { say: 'sveta', key: 'square.sveta.story' },
    { say: 'sveta', key: 'square.sveta.ribbon' },
    { ifClue: 'CLUE_CAGE_TINSEL',
        then: [{ say: 'ksyusha', key: 'square.sveta.tower' }],
        else: [{ say: 'ksyusha', key: 'square.sveta.to_snail' }],
    },
];

export const SVETA_STAR_STORY: Step[] = [
    ...SVETA_STORY,
    { ifClue: 'CLUE_SVETA', then: [], else: [{ giveClue: 'CLUE_SVETA' }, { checkpoint: true }] },
];

export const HANG_STAR: Step[] = [
    { ifFlag: 'SVETA_THAWED', then: [], else: [
        { say: 'ksyusha', key: 'square.star.returned' },
        { setFlag: 'SVETA_THAWED' }, { wait: 650 },
    ] },
    { say: 'sveta', key: 'square.sveta.let_ksyusha' },
    { walkTo: 'star_ladder_start' },
    { cutscene: 'ksyusha_hang_star' },
    // Если графика сцены недоступна, всё равно завершить установку.
    { ifFlag: 'SQUARE_STAR_LIT', then: [], else: [
        { removeItem: 'ITEM_STAR' }, { setFlag: 'SQUARE_STAR_LIT' }, { checkpoint: true },
    ] },
    { walkTo: 'star_ladder_clear' },
    ...SVETA_STAR_STORY,
];

export const HANG_STAR_FROM_SQUARE: Step[] = [TO_TREE, ...HANG_STAR];

export const FIRST_VISIT: Step[] = [
    { setFlag: 'SQUARE_REACHED' },
    { say: 'spitz', key: 'square.arrive.spitz', mood: 'scared' },
    { note: 'NOTE_M1' },
    { say: 'ksyusha', key: 'square.arrive.ksyusha' },
    { checkpoint: true },
];
