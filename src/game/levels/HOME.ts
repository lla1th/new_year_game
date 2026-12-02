import type { LevelScript, Step } from '../script/types';

const TAKE_TANGERINE: Step[] = [
    { giveItem: 'ITEM_TANGERINE' },
    { say: 'ksyusha', key: 'home.table.take' },
];

/**
 * Пролог: квартира Ксюши и улица у дома (`docs/QUESTS.md` §2, пролог). Улица в первый раз — катсцена
 * и сразу Часовня; после открытия шкафчика — обычный проход между домом и площадью.
 */
export const HOME: LevelScript = {
    levelId: 'HOME',
    firstScreen: 'apartment',
    screens: {
        apartment: {
            map: 'assets/maps/home_apartment.json',
            onEnter: [{ ifFlag: 'HOME_SPITZ_FREED', then: [], else: [{ cutscene: 'prologue_clock' }] }],
            hotspots: [
                {
                    hotspot: 'sofa',
                    unless: 'HOME_SPITZ_FREED',
                    onUse: [{ say: 'ksyusha', key: 'home.sofa.use' }],
                    onItem: {
                        ITEM_TANGERINE: [
                            { anim: 'spitz_sneeze' },
                            { say: 'spitz', key: 'home.sofa.tangerine.spitz' },
                            { removeItem: 'ITEM_TANGERINE' }, { setFlag: 'HOME_TANGERINE_EATEN' },
                            { say: 'ksyusha', key: 'home.sofa.tangerine.eat' },
                        ],
                        ITEM_SAUSAGE: [
                            { removeItem: 'ITEM_SAUSAGE' },
                            { say: 'spitz', key: 'home.sofa.sausage', mood: 'happy' },
                            { anim: 'spitz_out' },
                            { setFlag: 'HOME_SPITZ_FREED' },
                            { dialog: 'home_intro_a' },
                            { chooseName: true },
                            { setFlag: 'HOME_NAME_CHOSEN' },
                            { ifSpitzName: 1, then: [{ say: 'spitz', key: 'home.name.opt1.reaction' }] },
                            { ifSpitzName: 2, then: [{ say: 'spitz', key: 'home.name.opt2.reaction' }] },
                            { dialog: 'home_intro_b' },
                            { checkpoint: true },
                        ],
                    },
                },
                { hotspot: 'sofa', onInspect: [{ say: 'ksyusha', key: 'home.sofa.freed.inspect' }] },
                {
                    hotspot: 'table',
                    unless: 'HOME_NOTEBOOK_GOT',
                    onInspect: [{ say: 'ksyusha', key: 'home.table.notebook.inspect' }],
                    onUse: [
                        { setFlag: 'HOME_NOTEBOOK_GOT' },
                        { notebookArrive: true },
                        { say: 'ksyusha', key: 'home.table.notebook' },
                        {
                            ifFlag: 'HOME_TANGERINE_EATEN',
                            then: [],
                            else: [{ ifItem: 'ITEM_TANGERINE', then: [], else: TAKE_TANGERINE }],
                        },
                    ],
                },
                { hotspot: 'table', unless: 'HOME_TANGERINE_EATEN', onUse: TAKE_TANGERINE },
                { hotspot: 'fridge', unless: 'HOME_SPITZ_FREED', onUse: [{ sfx: 'sfx_fridge' }, { giveItem: 'ITEM_SAUSAGE' }, { say: 'ksyusha', key: 'home.fridge.take' }] },
                {
                    hotspot: 'door',
                    when: 'HOME_SPITZ_FREED',
                    onUse: [{
                        ifFlag: 'HOME_NOTEBOOK_GOT',
                        then: [{ setFlag: 'HOME_LEFT' }, { goto: { level: 'HOME', screen: 'street' } }],
                        else: [{ say: 'ksyusha', key: 'home.door.notebook' }],
                    }],
                },
                { hotspot: 'door', onUse: [{ say: 'ksyusha', key: 'home.door.locked' }] },
            ],
        },
        party: {
            map: 'assets/maps/home_party.json',
            hotspots: [],
            illustration: true,
            onEnter: [
                { ifFlag: 'GAME_COMPLETED', then: [], else: [
                    { dialog: 'finale_party' },
                    { setFlag: 'GAME_COMPLETED' },
                    { checkpoint: true },
                ] },
                { anim: 'finale_ending' },
            ],
        },
        street: {
            map: 'assets/maps/home_street.json',
            onEnter: [{
                ifFlag: 'TOWER_CABINET_OPEN', then: [],
                else: [{ cutscene: 'prologue_street' }, { goto: { level: 'CHAPEL' } }],
            }],
            hotspots: [
                { hotspot: 'to_apartment', onUse: [{ goto: { level: 'HOME', screen: 'apartment' } }] },
                { hotspot: 'to_square', when: 'TOWER_CABINET_OPEN', onUse: [{ goto: { level: 'SQUARE' } }] },
                { hotspot: 'to_square', onUse: [{ say: 'spitz', key: 'home.street.to_square.locked' }] },
            ],
        },
    },
};
