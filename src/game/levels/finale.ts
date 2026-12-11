import type { Step } from '../script/types';

/** Окно «Вызвать Курьера» → курьер спешит → все дома у Ксюши → титры (`docs/CASE_FILE.md` §9). Telegram — в самом конце разработки. */
export const COURIER: Step[] = [{
    openPuzzle: 'P-COURIER',
    onSolved: [
        { dialog: 'finale_courier' },
        { goto: { level: 'HOME', screen: 'party' } },
    ],
}];

export const AUTO_COURIER: Step[] = [{
    ifFlag: 'MIDNIGHT_COURIER_CLOSED', then: [], else: [
        ...COURIER,
        { setFlag: 'MIDNIGHT_COURIER_CLOSED' },
        { checkpoint: true },
    ],
}];

/** Башня: детали встают в механизм на втором этаже, шпиц и Василиса вместе крутят заводной ключ, бьют часы (спека §4.3). */
export const FINALE_CLOCK: Step[] = [
    { say: 'ksyusha', key: 'finale_clock.start' },
    { dialog: 'finale_clock' },
    { removePart: 'PART_SPRING' }, { removePart: 'PART_GEAR' }, { removePart: 'PART_HANDS' },
    // ролик «Полночь» (docs/cutscenes/CUTSCENES.md §10): детали, ключ, бой часов, город оживает, салют
    { cutscene: 'midnight' },
    { setFlag: 'MIDNIGHT' },
    { goto: { level: 'SQUARE' } },
];

/** Праздник на площади: все оттаивают, записка М5, пустая коробка и Курьер (`docs/MAIN_STORY.md` 30–34). Один раз. */
export const FINALE_SQUARE: Step[] = [
    { ifFlag: 'MIDNIGHT_SQUARE_INTRO_SEEN', then: [], else: [
        { dialog: 'finale_midnight' },
        { setFlag: 'MIDNIGHT_SQUARE_INTRO_SEEN' },
        { checkpoint: true },
    ] },
    { ifNote: 'NOTE_M5', then: [], else: [{ note: 'NOTE_M5' }, { checkpoint: true }] },
    { dialog: 'finale_box' },
    { setFlag: 'MIDNIGHT_SQUARE' },
    { checkpoint: true },
    ...AUTO_COURIER,
];
