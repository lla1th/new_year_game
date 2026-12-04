import type { LevelScript, Step } from '../script/types';

/** Свет вернулся: на вход ярмарки, огни, Ника оттаивает и даёт какао и ключ от саней (`docs/QUESTS.md` 2.6–2.7). */
const LIGHTS_ON: Step[] = [
    { sfx: 'sfx_garland_on' },
    { goto: { level: 'FAIR', screen: 'entrance' } },
    { setFlag: 'FAIR_LIT' },
    { wait: 900 },
    { dialog: 'fair_nika_thaw' },
    { giveItem: 'ITEM_COCOA' },
    { giveItem: 'ITEM_SLEIGH_KEY' },
    { checkpoint: true },
];

/** Ярмарка — акт 2 (`docs/QUESTS.md` §2): три лампочки, P-GEN, разморозка Ники. */
export const FAIR: LevelScript = {
    levelId: 'FAIR',
    firstScreen: 'entrance',
    screens: {
        entrance: {
            map: 'assets/maps/fair_entrance.json',
            hotspots: [
                { hotspot: 'nika', unless: 'FAIR_LIT', onInspect: [{ say: 'ksyusha', key: 'fair.nika.frozen' }], onUse: [{ say: 'ksyusha', key: 'fair.nika.frozen' }] },
                { hotspot: 'nika', onUse: [{ openTalk: 'nika' }] },
                { hotspot: 'vendor', unless: 'FAIR_LIT', onUse: [{ say: 'vendor', key: 'fair.vendor.dark' }] },
                { hotspot: 'vendor', onUse: [{ openPuzzle: 'X1-GALLERY', onSolved: [] }] },
                {
                    hotspot: 'blesk', unless: 'FAIR_BLESK_HUNG',
                    onUse: [{ say: 'ball', key: 'fair.blesk.talk' }],
                    onItem: { ITEM_HOOK: [{ removeItem: 'ITEM_HOOK' }, { setFlag: 'FAIR_BLESK_HUNG' }, { say: 'ball', key: 'fair.blesk.hung' }, { giveItem: 'ITEM_BULB' }, { say: 'ksyusha', key: 'fair.bulb.got' }] },
                },
                { hotspot: 'blesk_hung', onUse: [{ say: 'ball', key: 'fair.blesk.after' }], onInspect: [{ say: 'ksyusha', key: 'fair.blesk_hung.inspect' }] },
                { hotspot: 'to_square', onUse: [{ goto: { level: 'SQUARE' } }] },
                { hotspot: 'to_backyard', onUse: [{ goto: { level: 'FAIR', screen: 'backyard' } }] },
            ],
        },
        backyard: {
            map: 'assets/maps/fair_backyard.json',
            hotspots: [
                {
                    hotspot: 'shed', unless: 'FAIR_SHED_DUG',
                    onUse: [{ say: 'ksyusha', key: 'fair.shed.blocked' }],
                    onItem: { ITEM_SHOVEL: [{ removeItem: 'ITEM_SHOVEL' }, { sfx: 'sfx_step_snow' }, { setFlag: 'FAIR_SHED_DUG' }, { setFlag: 'FAIR_DRIFT_BULB' }, { giveItem: 'ITEM_BULB' }, { say: 'ksyusha', key: 'fair.shed.dug' }] },
                },
                { hotspot: 'shed', onInspect: [{ say: 'ksyusha', key: 'fair.shed.open' }] },
                { hotspot: 'generator', unless: 'FAIR_SHED_DUG', onInspect: [{ say: 'ksyusha', key: 'fair.shed.blocked' }], onUse: [{ say: 'ksyusha', key: 'fair.shed.blocked' }] },
                { hotspot: 'generator', when: 'FAIR_LIT', onUse: [{ say: 'ksyusha', key: 'fair.generator.done' }] },
                {
                    hotspot: 'generator', when: 'FAIR_BULBS_IN',
                    onUse: [{ openPuzzle: 'P-GEN', onSolved: LIGHTS_ON }],
                },
                {
                    hotspot: 'generator',
                    onUse: [{ say: 'ksyusha', key: 'fair.generator.need' }],
                    onItem: {
                        ITEM_BULB: [{
                            ifCount: 'ITEM_BULB', atLeast: 3,
                            then: [
                                { removeItem: 'ITEM_BULB' }, { removeItem: 'ITEM_BULB' }, { removeItem: 'ITEM_BULB' },
                                { sfx: 'sfx_bulb_in' }, { setFlag: 'FAIR_BULBS_IN' }, { say: 'ksyusha', key: 'fair.generator.bulbs' },
                                { openPuzzle: 'P-GEN', onSolved: LIGHTS_ON },
                            ],
                            else: [{ say: 'ksyusha', key: 'fair.generator.few' }],
                        }],
                    },
                },
                {
                    hotspot: 'lever',
                    onUse: [{ say: 'ksyusha', key: 'fair.lever.plain' }],
                    onItem: { ITEM_LOUPE: [{ giveClue: 'CLUE_FUR' }, { say: 'ksyusha', key: 'fair.lever.fur' }] },
                },
                {
                    hotspot: 'chest',
                    onUse: [{ ifClue: 'CLUE_COSTUME_TAG', then: [{ say: 'ksyusha', key: 'fair.chest.empty' }], else: [{ giveClue: 'CLUE_COSTUME_TAG' }, { say: 'ksyusha', key: 'fair.chest.tag' }] }],
                },
                { hotspot: 'hook', unless: 'FAIR_HOOK_TAKEN', onUse: [{ setFlag: 'FAIR_HOOK_TAKEN' }, { giveItem: 'ITEM_HOOK' }, { say: 'ksyusha', key: 'fair.hook.take' }] },
                { hotspot: 'hook', onUse: [{ say: 'ksyusha', key: 'fair.hook.gone' }] },
                { hotspot: 'to_entrance', onUse: [{ goto: { level: 'FAIR', screen: 'entrance' } }] },
            ],
        },
    },
};
