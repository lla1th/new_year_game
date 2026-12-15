import type { Step } from '../script/types';

/** Башня: детали встают в механизм на втором этаже, шпиц и Василиса вместе крутят заводной ключ, бьют часы (спека §4.3). */
export const FINALE_CLOCK: Step[] = [
    { say: 'ksyusha', key: 'finale_clock.start' },
    { dialog: 'finale_clock' },
    { removePart: 'PART_SPRING' }, { removePart: 'PART_GEAR' }, { removePart: 'PART_HANDS' },
    // ролик «Полночь» (docs/cutscenes/CUTSCENES.md §10): детали, ключ, бой часов, город оживает, салют
    { cutscene: 'midnight' },
    { setFlag: 'MIDNIGHT' },
    { goto: { level: 'SQUARE', screen: 'tree' } },
];

/** Под ёлкой Ксюша встречает друзей, читает М5 и зовёт всех домой. */
export const FINALE_TREE: Step[] = [
    { ifFlag: 'MIDNIGHT_SQUARE', then: [], else: [
        { anim: 'finale_tree_gathering' },
        { ifFlag: 'MIDNIGHT_SQUARE_INTRO_SEEN', then: [], else: [
            { dialog: 'finale_midnight' },
            { setFlag: 'MIDNIGHT_SQUARE_INTRO_SEEN' },
            { checkpoint: true },
        ] },
        { ifNote: 'NOTE_M5', then: [], else: [{ note: 'NOTE_M5' }, { checkpoint: true }] },
        { say: 'ksyusha', key: 'finale.home' },
        { setFlag: 'MIDNIGHT_SQUARE' },
        { checkpoint: true },
    ] },
    { goto: { level: 'HOME', screen: 'party' } },
];
