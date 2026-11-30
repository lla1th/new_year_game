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

/** Полночь на площади: детали в Часы, все оттаивают, записка М5, пустая коробка и Курьер (`docs/MAIN_STORY.md` 30–34). */
export const FINALE: Step[] = [
    { dialog: 'finale_clock' },
    { removePart: 'PART_SPRING' }, { removePart: 'PART_GEAR' }, { removePart: 'PART_HANDS' },
    { sfx: 'sfx_chime' },
    { setFlag: 'MIDNIGHT' },
    { wait: 1200 },
    { dialog: 'finale_midnight' },
    { note: 'NOTE_M5' },
    { dialog: 'finale_box' },
    { checkpoint: true },
    ...COURIER,
];
