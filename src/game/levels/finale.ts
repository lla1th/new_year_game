import type { Step } from '../script/types';

/** Окно «Вызвать Курьера» → курьер спешит → все дома у Ксюши → титры (`docs/CASE_FILE.md` §9). Telegram — в самом конце разработки. */
export const COURIER: Step[] = [{
    openPuzzle: 'P-COURIER',
    onSolved: [
        { dialog: 'finale_courier' },
        { goto: { level: 'HOME', screen: 'apartment' } },
        { dialog: 'finale_party' },
        { setFlag: 'GAME_COMPLETED' },
        { checkpoint: true },
        { anim: 'finale_ending' },
    ],
}];

/** Башня: детали встают в механизм на втором этаже, шпиц и Василиса вместе крутят заводной ключ, бьют часы (спека §4.3). */
export const FINALE_CLOCK: Step[] = [
    { dialog: 'finale_clock' },
    { removePart: 'PART_SPRING' }, { removePart: 'PART_GEAR' }, { removePart: 'PART_HANDS' },
    { sfx: 'sfx_chime' },
    { setFlag: 'MIDNIGHT' },
    { wait: 1200 },
    { goto: { level: 'SQUARE' } },
];

/** Праздник на площади: все оттаивают, записка М5, пустая коробка и Курьер (`docs/MAIN_STORY.md` 30–34). Один раз. */
export const FINALE_SQUARE: Step[] = [
    { setFlag: 'MIDNIGHT_SQUARE' },
    { dialog: 'finale_midnight' },
    { note: 'NOTE_M5' },
    { dialog: 'finale_box' },
    { checkpoint: true },
    ...COURIER,
];
