import type { LevelScript, Step } from '../script/types';
import { compileScreen } from '../scene/compile';
import squareScreen from '../../scenes/square/square';
import gateScreen from '../../scenes/square/gate';
import sleighScreen from '../../scenes/square/sleigh';
import { HANG_STAR, SVETA_STAR_STORY, SVETA_STORY } from './squareSteps';

const BACK: Step = { goto: { level: 'SQUARE', screen: 'square' } };


const INSPECT_STAR_HAIR: Step[] = [
    { ifFlag: 'EXPRESS_SOLVED',
        then: [{ say: 'ksyusha', key: 'square.star_hair.solved' }],
        else: [{ say: 'ksyusha', key: 'square.star_hair.inspect' }] },
    { ifClue: 'CLUE_STAR_HAIR', then: [], else: [{ giveClue: 'CLUE_STAR_HAIR' }, { checkpoint: true }] },
];

/**
 * Центральная площадь — хаб и место возвращения звезды Свете (`docs/QUESTS.md` §2).
 */
export const SQUARE: LevelScript = {
    levelId: 'SQUARE',
    firstScreen: 'square',
    screens: {
        // Новый формат: src/scenes/square/square.ts
        square: compileScreen(squareScreen).script,
        // Под ёлкой: Света замерла у левого края бортика (ART_BIBLE T23, «Под ёлкой»).
        tree: {
            map: 'assets/maps/square_tree.json',
            onEnter: [{
                ifFlag: 'FACTORY_SLEIGH_DEPARTED',
                then: [{
                    ifFlag: 'FACTORY_PRYANYA_RODE', then: [],
                    else: [{
                        ifFlag: 'MIDNIGHT', then: [],
                        else: [{ cutscene: 'pryanya_sleigh_crash' }, { setFlag: 'FACTORY_PRYANYA_RODE' }, { checkpoint: true }],
                    }],
                }],
            }],
            hotspots: [
                {
                    hotspot: 'sveta', unless: 'SVETA_THAWED',
                    onInspect: [{ say: 'ksyusha', key: 'square.sveta.frozen' }],
                    onUse: [{ say: 'ksyusha', key: 'square.sveta.frozen' }],
                    onItem: { ITEM_STAR: HANG_STAR },
                },
                { hotspot: 'sveta', unless: 'SQUARE_STAR_LIT', onUse: SVETA_STORY, onInspect: SVETA_STORY,
                    onItem: { ITEM_STAR: HANG_STAR } },
                { hotspot: 'sveta', onUse: SVETA_STAR_STORY, onInspect: SVETA_STAR_STORY },
                { hotspot: 'sveta_tinsel', onUse: [{ say: 'ksyusha', key: 'square.sveta_tinsel.inspect' }] },
                { hotspot: 'star_hair', onUse: INSPECT_STAR_HAIR, onInspect: INSPECT_STAR_HAIR,
                    onItem: { ITEM_LOUPE: INSPECT_STAR_HAIR } },
                ...(['woman', 'boy', 'man'] as const).map(guest => {
                    const inspect: Step[] = [{
                        ifFlag: 'MIDNIGHT',
                        then: [{ say: 'ksyusha', key: `square.guests.${guest}.happy` }],
                        else: [{ say: 'ksyusha', key: `square.guests.${guest}` }],
                    }];
                    return { hotspot: `square_guest_${guest}`, onInspect: inspect, onUse: inspect };
                }),
                { hotspot: 'tree', when: 'SQUARE_STAR_LIT', onInspect: [{ say: 'ksyusha', key: 'square.tree.lit' }],
                    onUse: [{ say: 'ksyusha', key: 'square.tree.lit' }] },
                { hotspot: 'tree', onInspect: [{ say: 'ksyusha', key: 'square.tree.inspect' }],
                    onUse: [{ say: 'ksyusha', key: 'square.tree.inspect' }], onItem: { ITEM_STAR: HANG_STAR } },
                {
                    hotspot: 'sleigh_wreck',
                    onInspect: [{ say: 'ksyusha', key: 'square.sleigh_wreck.inspect' }],
                    onUse: [{ say: 'ksyusha', key: 'square.sleigh_wreck.inspect' }],
                },
                {
                    hotspot: 'pryanya_after_ride',
                    onInspect: [{ say: 'ksyusha', key: 'square.pryanya_after_ride.inspect' }],
                    onUse: [{ say: 'pryanya', key: 'square.pryanya_after_ride.talk' }],
                },
                { hotspot: 'to_fair', onUse: [{ goto: { level: 'FAIR' } }] },
                { hotspot: 'to_square', onUse: [BACK] },
            ],
        },
        // Городские ворота и переулок с санями: src/scenes/square/{gate,sleigh}.ts
        gate: compileScreen(gateScreen).script,
        sleigh: compileScreen(sleighScreen).script,
    },
};
