import type { LevelScript, Step } from '../script/types';
import { compileScreen } from '../scene/compile';
import squareScreen from '../../scenes/square/square';
import { HANG_STAR, SVETA_STAR_STORY, SVETA_STORY, TO_TREE } from './squareSteps';

const BACK: Step = { goto: { level: 'SQUARE', screen: 'square' } };


const INSPECT_STAR_HAIR: Step[] = [
    { ifFlag: 'EXPRESS_SOLVED',
        then: [{ say: 'ksyusha', key: 'square.star_hair.solved' }],
        else: [{ say: 'ksyusha', key: 'square.star_hair.inspect' }] },
    { ifClue: 'CLUE_STAR_HAIR', then: [], else: [{ giveClue: 'CLUE_STAR_HAIR' }, { checkpoint: true }] },
];

/** Сова-бабушка спит: лай шпица будит её, «В лес идите и орите!» — ворота открыты (`docs/QUESTS.md` 5.6). */
const GATE_SCENE: Step[] = [
    { dialog: 'gate_owl_1' }, { anim: 'spitz_bark' }, { dialog: 'gate_owl_2' },
    { cutscene: 'open_town_gate' }, { setFlag: 'GATES_OPEN' }, { checkpoint: true },
];
const TRY_GATE: Step[] = [{
    ifFlag: 'SQUARE_STAR_LIT',
    then: [{
        ifFlag: 'DEDUCED', then: GATE_SCENE,
        else: [{ say: 'ksyusha', key: 'square.gate.need_deduction' }],
    }],
    else: [{ say: 'ksyusha', key: 'square.gate.need_star' }],
}];
const INSPECT_GATE: Step[] = [{ say: 'ksyusha', key: 'square.gate.inspect' }];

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
        // Городские ворота: Сова-бабушка на левом столбе (ART_BIBLE T23, «Отдельный экран Ворота»).
        gate: {
            map: 'assets/maps/square_gate.json',
            hotspots: [
                { hotspot: 'to_forest', when: 'GATES_OPEN', onUse: [{ goto: { level: 'FOREST' } }], onInspect: INSPECT_GATE },
                { hotspot: 'gate', unless: 'GATES_OPEN', onUse: TRY_GATE, onInspect: INSPECT_GATE },
                {
                    hotspot: 'owl', when: 'GATES_OPEN',
                    onUse: [{ say: 'owl', key: 'square.owl.after' }],
                    onInspect: [{ say: 'ksyusha', key: 'square.owl.awake.inspect' }],
                },
                { hotspot: 'owl', onUse: TRY_GATE, onInspect: [{ say: 'ksyusha', key: 'square.owl.inspect' }] },
                { hotspot: 'to_square', onUse: [BACK] },
            ],
        },
        // Переулок с санями: ключ Ники сдвигает сани в карман справа (ART_BIBLE T23, «Переулок с санями»).
        sleigh: {
            map: 'assets/maps/square_sleigh.json',
            onEnter: [{
                ifFlag: 'FACTORY_RECONCILED',
                then: [{
                    ifFlag: 'FACTORY_PRYANYA_RODE', then: [],
                    else: [{
                        ifFlag: 'MIDNIGHT', then: [],
                        else: [{ setFlag: 'FACTORY_SLEIGH_DEPARTED' }, { cutscene: 'pryanya_sleigh_ride' }, TO_TREE],
                    }],
                }],
            }],
            hotspots: [
                {
                    hotspot: 'sleigh',
                    onUse: [{ say: 'ksyusha', key: 'square.to_factory.locked' }],
                    onItem: { ITEM_SLEIGH_KEY: [{ cutscene: 'nika_sleigh_park' }, { setFlag: 'SLEIGH_MOVED' }, { say: 'ksyusha', key: 'square.sleigh.moved' }, { checkpoint: true }] },
                },
                { hotspot: 'sleigh_parked', onUse: [{ say: 'ksyusha', key: 'square.sleigh_parked.inspect' }] },
                { hotspot: 'to_factory', when: 'SLEIGH_MOVED', onUse: [{ goto: { level: 'FACTORY' } }] },
                { hotspot: 'to_factory', onUse: [{ say: 'ksyusha', key: 'square.to_factory.locked' }] },
                { hotspot: 'to_square', onUse: [BACK] },
            ],
        },
    },
};
