import type { ExpressClueId, SpeakerId } from '../../game/data/types';
import type { ScreenGame } from '../../game/scene/types';
import type { Step } from '../../game/script/types';

/** Осмотр находки: улика выдаётся один раз, лупа действует так же (`docs/QUESTS.md` 4.2). */
export function clueActions(clue: ExpressClueId, speaker: SpeakerId = 'ksyusha', magnifiable = true) {
    const inspect = async (g: ScreenGame) => {
        if (g.hasClue(clue)) return;
        g.clue(clue);
        await g.say(speaker, `express.find.${clue}`);
        g.checkpoint();
    };
    return { onUse: inspect, onInspect: inspect, ...(magnifiable ? { onItem: { ITEM_LOUPE: inspect } } : {}) };
}

/** Финал расследования целиком проходит в вагоне-ресторане — длинная цепочка в старом формате шагов, вызывается через `g.run`. */
export const FINISH_CASE: Step[] = [
    { ifFlag: 'EXPRESS_VERDICT_EXPLAINED', then: [], else: [
        // Если Брюзгина уже перенесли в старой версии, сцена объяснения завершилась.
        { ifFlag: 'EXPRESS_BODY_MOVED', then: [], else: [
            { dialog: 'express_verdict' },
            { dialog: 'express_lekha_correction' },
        ] },
        { setFlag: 'EXPRESS_VERDICT_EXPLAINED' },
        { checkpoint: true },
    ] },
    { ifFlag: 'EXPRESS_BODY_MOVED', then: [], else: [
        { dialog: 'express_gifts' },
        { say: 'samovarova', key: 'express.gifts.move' },
    ] },
    { ifFlag: 'EXPRESS_BRYUZGIN_THAWED', then: [], else: [
        { walkTo: 'gifts_lookout' },
        { ifFlag: 'EXPRESS_BODY_MOVED', then: [], else: [
            { anim: 'express_move_bryuzgin' },
            { setFlag: 'EXPRESS_BODY_MOVED' },
            { checkpoint: true },
        ] },
        { say: 'samovarova', key: 'express.gifts.arrive' },
        { ifItem: 'ITEM_COCOA',
            then: [{ say: 'ksyusha', key: 'express_gifts.6' }],
            else: [{ say: 'ksyusha', key: 'express.gifts.tea' }],
        },
        { anim: 'express_thaw_staging' },
        { sfx: 'sfx_chime' },
        { setFlag: 'EXPRESS_BRYUZGIN_THAWED' },
        { checkpoint: true },
    ] },
    { ifClue: 'CLUE_TWO_SPIRITS', then: [], else: [
        { dialog: 'express_thaw' },
        { say: 'lekha', key: 'express.lekha.two_spirits' },
        { say: 'lekha', key: 'express.lekha.ask_fifa' },
        { giveClue: 'CLUE_TWO_SPIRITS' },
        { checkpoint: true },
    ] },
];

export const RETURN_STAR: Step[] = [
    { ifClue: 'CLUE_STAR_HAIR',
        then: [{ say: 'ksyusha', key: 'express.fifa.ask_star_hair' }],
        else: [{ say: 'ksyusha', key: 'express.fifa.ask_star' }],
    },
    { anim: 'express_fifa_apology' },
    { setFlag: 'EXPRESS_FIFA_STOOD' },
    { dialog: 'express_fifa_sorry' },
    { walkTo: 'award_lookout' },
    { say: 'lekha', key: 'express.lekha.award' },
    { anim: 'express_lekha_award' },
    { giveItem: 'ITEM_STAR' },
    { say: 'ksyusha', key: 'express.lekha.recognize_star' },
    { say: 'lekha', key: 'express.lekha.return_star' },
    { setFlag: 'EXPRESS_SOLVED' },
    { checkpoint: true },
];

/** После вердикта: объяснение, подарки, оттаивание Брюзгина. */
export const VERDICT_SCENE: Step[] = [{ setFlag: 'EXPRESS_VERDICT' }, ...FINISH_CASE];
