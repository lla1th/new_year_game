import type { LevelScript, Step } from '../script/types';

const SVETA_STORY: Step = { say: 'sveta', key: 'square.sveta.story' };

/**
 * Центральная площадь — хаб и место возвращения звезды Свете (`docs/QUESTS.md` §2).
 */
export const SQUARE: LevelScript = {
    levelId: 'SQUARE',
    firstScreen: 'square',
    screens: {
        square: {
            map: 'assets/maps/square.json',
            onEnter: [{
                ifFlag: 'SQUARE_REACHED', then: [],
                else: [
                    { setFlag: 'SQUARE_REACHED' },
                    { say: 'spitz', key: 'square.arrive.spitz', mood: 'scared' },
                    { note: 'NOTE_M1' },
                    { say: 'ksyusha', key: 'square.arrive.ksyusha' },
                    { checkpoint: true },
                ],
            }],
            hotspots: [
                { hotspot: 'bench', onUse: [{ giveItem: 'ITEM_CORK' }, { say: 'ksyusha', key: 'square.bench.take' }] },
                {
                    hotspot: 'snowman', unless: 'FAIR_SNOWMAN_NOSE',
                    onUse: [{ say: 'snowman', key: 'square.snowman.talk' }],
                    onItem: {
                        ITEM_CORK: [
                            { removeItem: 'ITEM_CORK' }, { setFlag: 'FAIR_SNOWMAN_NOSE' },
                            { say: 'snowman', key: 'square.snowman.cork' }, { say: 'snowman', key: 'square.snowman.gift' },
                            { giveItem: 'ITEM_BULB' }, { giveItem: 'ITEM_SHOVEL' }, { say: 'ksyusha', key: 'fair.bulb.got' },
                        ],
                    },
                },
                { hotspot: 'snowman', onUse: [{ say: 'snowman', key: 'square.snowman.proud' }] },
                {
                    hotspot: 'sveta', unless: 'SVETA_THAWED',
                    onInspect: [{ say: 'ksyusha', key: 'square.sveta.frozen' }],
                    onUse: [{ say: 'ksyusha', key: 'square.sveta.frozen' }],
                    onItem: {
                        ITEM_STAR: [
                            { removeItem: 'ITEM_STAR' }, { setFlag: 'SVETA_THAWED' }, { wait: 700 },
                            { anim: 'sveta_star' }, { setFlag: 'SQUARE_STAR_LIT' },
                            SVETA_STORY, { giveClue: 'CLUE_SVETA' }, { checkpoint: true },
                        ],
                    },
                },
                { hotspot: 'sveta', onUse: [SVETA_STORY], onInspect: [SVETA_STORY] },
                { hotspot: 'tree', when: 'SQUARE_STAR_LIT', onInspect: [{ say: 'ksyusha', key: 'square.tree.lit' }] },
                { hotspot: 'penguin', onUse: [{ openTalk: 'penguin' }] },
                { hotspot: 'crow', onUse: [{ say: 'crow', key: 'square.crow.talk' }] },
                { hotspot: 'to_home', onUse: [{ goto: { level: 'HOME', screen: 'street' } }] },
                { hotspot: 'to_chapel', onUse: [{ goto: { level: 'CHAPEL' } }] },
                { hotspot: 'to_fair', onUse: [{ goto: { level: 'FAIR' } }] },
                { hotspot: 'to_factory', when: 'SLEIGH_MOVED', onUse: [{ goto: { level: 'FACTORY' } }] },
                {
                    hotspot: 'to_factory',
                    onUse: [{ say: 'ksyusha', key: 'square.to_factory.locked' }],
                    onItem: { ITEM_SLEIGH_KEY: [{ removeItem: 'ITEM_SLEIGH_KEY' }, { sfx: 'sfx_ice_slide' }, { setFlag: 'SLEIGH_MOVED' }, { say: 'ksyusha', key: 'square.sleigh.moved' }, { giveItem: 'ITEM_WHEEL' }, { checkpoint: true }] },
                },
                { hotspot: 'gate', when: 'GATES_OPEN', onUse: [{ goto: { level: 'FOREST' } }] },
                { hotspot: 'gate', onUse: [{ say: 'ksyusha', key: 'square.gate.locked' }] },
            ],
        },
    },
};
