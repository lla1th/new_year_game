import type { LevelScript, Step } from '../script/types';

const FACTORY_TICKET: Step[] = [{
    ifFlag: 'STATION_TURNSTILE_OPEN', then: [], else: [{
        ifItem: 'ITEM_TRAIN_TICKET', then: [], else: [
            { say: 'konditer', key: 'factory.konditer.ticket' },
            { removeItem: 'ITEM_TURNSTILE_KEY' }, { giveItem: 'ITEM_TRAIN_TICKET' }, { checkpoint: true },
        ],
    }],
}];

/** Кондитер открывает маршрут к вокзалу после проверки пробной партии. */
const FINISH_FACTORY: Step[] = [
    { sfx: 'sfx_chime' }, { setFlag: 'FACTORY_DONE' },
    ...FACTORY_TICKET, { checkpoint: true },
];

const TEST_BATCH: Step = {
    ifFlag: 'FACTORY_SACKS_DONE', then: [{ ifFlag: 'FACTORY_VALVE_ON', then: [
        { say: 'konditer', key: 'factory.bake.request' },
        { openPuzzle: 'P-BAKE', onSolved: FINISH_FACTORY },
    ], else: [{ say: 'konditer', key: 'factory.need.glaze' }] }],
    else: [{
        ifFlag: 'FACTORY_VALVE_ON',
        then: [{ say: 'konditer', key: 'factory.need.sugar' }],
        else: [{ say: 'konditer', key: 'factory.need.both' }],
    }],
};

/** Старые сохранения могли записать ошибки, пока игрок ещё не увидел М3. */
const SACKS_HINT: Step[] = [
    { ifFlag: 'FACTORY_SACKS_HELP', then: [{
        ifFlag: 'FACTORY_HINT_NOTED', then: [],
        else: [{ setFlag: 'FACTORY_HINT_NOTED' }, { note: 'NOTE_M3' }, { checkpoint: true }],
    }] },
];

/** Пряничная фабрика — акт 3 (`docs/QUESTS.md` 3.2–3.8): Пряня и Кондитер, вентиль, склад, P-SACKS, билет на вокзал. */
export const FACTORY: LevelScript = {
    levelId: 'FACTORY',
    firstScreen: 'hall',
    screens: {
        hall: {
            map: 'assets/maps/factory_hall.json',
            hotspots: [
                // Пряня: забастовка → после мира счастлив. Руль напрямую не берёт — ему важно, чтобы заметил Кондитер.
                {
                    hotspot: 'pryanya', unless: 'FACTORY_PRYANYA_HEARD',
                    onUse: [
                        { dialog: 'factory_pryanya_strike' },
                        { ifSpitzName: 1, then: [{ say: 'pryanya', key: 'factory.pryanya.namesake' }] },
                        { setFlag: 'FACTORY_PRYANYA_HEARD' },
                    ],
                    onItem: { ITEM_SLEIGH_KEY: [{ say: 'pryanya', key: 'factory.pryanya.key' }] },
                },
                {
                    hotspot: 'pryanya', unless: 'FACTORY_RECONCILED',
                    onUse: [{ say: 'pryanya', key: 'factory.pryanya.again' }],
                    onItem: { ITEM_SLEIGH_KEY: [{ say: 'pryanya', key: 'factory.pryanya.key' }] },
                },
                {
                    hotspot: 'pryanya_ready',
                    onInspect: [{ say: 'ksyusha', key: 'factory.pryanya_ready.inspect' }],
                    onUse: [{
                        ifFlag: 'MIDNIGHT',
                        then: [{ say: 'pryanya', key: 'factory.pryanya_ready.midnight' }],
                        else: [{ goto: { level: 'SQUARE', screen: 'sleigh' } }],
                    }],
                },

                // Кондитер: занят → узнаёт про Пряню → подарок Пряне — поездка на санях, мир, вентиль и ключ от склада.
                {
                    hotspot: 'konditer', unless: 'FACTORY_PRYANYA_HEARD',
                    onUse: [{ say: 'konditer', key: 'factory.konditer.busy' }],
                    onItem: { ITEM_SLEIGH_KEY: [{ say: 'konditer', key: 'factory.konditer.key_busy' }] },
                },
                {
                    hotspot: 'konditer', unless: 'FACTORY_RECONCILED',
                    onUse: [{ dialog: 'factory_konditer_notice' }],
                    onItem: {
                        ITEM_SLEIGH_KEY: [
                            { dialog: 'factory_reconcile' }, { removeItem: 'ITEM_SLEIGH_KEY' }, { setFlag: 'FACTORY_RECONCILED' },
                            { giveItem: 'ITEM_VALVE' }, { giveItem: 'ITEM_STORAGE_KEY' }, { checkpoint: true },
                        ],
                    },
                },
                {
                    hotspot: 'konditer_calm', unless: 'FACTORY_DONE',
                    onInspect: [{ say: 'ksyusha', key: 'factory.konditer_calm.inspect' }],
                    onUse: [TEST_BATCH],
                },
                {
                    hotspot: 'konditer_calm',
                    onInspect: [{ say: 'ksyusha', key: 'factory.konditer_calm.inspect' }],
                    onUse: [{ ifFlag: 'FACTORY_DONE', then: FACTORY_TICKET }, {
                        ifFlag: 'FACTORY_PRYANYA_RODE',
                        then: [{ say: 'konditer', key: 'factory.konditer_calm.after_ride' }],
                        else: [{ say: 'konditer', key: 'factory.konditer.after' }],
                    }],
                },

                {
                    hotspot: 'marmeladych',
                    onUse: [{ say: 'marmeladych', key: 'factory.marmeladych.shake' }],
                    onItem: { ITEM_COCOA: [{ dialog: 'factory_marmeladych_cocoa' }, { setFlag: 'FACTORY_MARM_COCOA' }, { checkpoint: true }] },
                },
                {
                    hotspot: 'marmeladych_chew',
                    onInspect: [{ say: 'ksyusha', key: 'factory.marmeladych_chew.inspect' }],
                    onUse: [{ say: 'marmeladych', key: 'factory.marmeladych_chew.after' }],
                },

                {
                    hotspot: 'vat', unless: 'FACTORY_VALVE_ON',
                    onUse: [{ say: 'ksyusha', key: 'factory.vat.empty' }],
                    onItem: {
                        ITEM_VALVE: [
                            { removeItem: 'ITEM_VALVE' }, { sfx: 'sfx_glaze_flow' }, { setFlag: 'FACTORY_VALVE_ON' }, { say: 'ksyusha', key: 'factory.vat.on' },
                            { ifFlag: 'FACTORY_SACKS_DONE', then: [{ say: 'ksyusha', key: 'factory.bake.ready' }], else: [{ say: 'ksyusha', key: 'factory.need.sugar' }] },
                            { checkpoint: true },
                        ],
                    },
                },
                { hotspot: 'vat', onUse: [{ say: 'ksyusha', key: 'factory.vat.flowing' }] },

                { hotspot: 'to_storage', when: 'FACTORY_STORAGE_OPEN', onUse: [{ goto: { level: 'FACTORY', screen: 'storage' } }] },
                {
                    hotspot: 'to_storage',
                    onUse: [{
                        ifItem: 'ITEM_STORAGE_KEY',
                        then: [{ removeItem: 'ITEM_STORAGE_KEY' }, { setFlag: 'FACTORY_STORAGE_OPEN' }, { say: 'ksyusha', key: 'factory.storage.unlock' }, { goto: { level: 'FACTORY', screen: 'storage' } }],
                        else: [{ say: 'ksyusha', key: 'factory.to_storage.locked' }],
                    }],
                    onItem: { ITEM_STORAGE_KEY: [{ removeItem: 'ITEM_STORAGE_KEY' }, { setFlag: 'FACTORY_STORAGE_OPEN' }, { say: 'ksyusha', key: 'factory.storage.unlock' }, { goto: { level: 'FACTORY', screen: 'storage' } }] },
                },
                {
                    hotspot: 'to_square', when: 'FACTORY_RECONCILED', unless: 'FACTORY_PRYANYA_RODE',
                    onUse: [{
                        ifFlag: 'MIDNIGHT',
                        then: [{ goto: { level: 'SQUARE' } }],
                        else: [{ goto: { level: 'SQUARE', screen: 'sleigh' } }],
                    }],
                },
                { hotspot: 'to_square', onUse: [{ goto: { level: 'SQUARE' } }] },
            ],
        },
        storage: {
            map: 'assets/maps/factory_storage.json',
            hotspots: [
                { hotspot: 'paws', onUse: [{ giveClue: 'CLUE_PAWS' }, { say: 'ksyusha', key: 'factory.paws.clue' }] },
                {
                    hotspot: 'sacks', unless: 'FACTORY_SACKS_DONE',
                    onUse: [
                        {
                            openPuzzle: 'P-SACKS',
                            onSolved: [
                                { setFlag: 'FACTORY_SACKS_DONE' }, { giveClue: 'CLUE_PAWS' }, { say: 'ksyusha', key: 'factory.sacks.sugar' },
                                { ifFlag: 'FACTORY_VALVE_ON', then: [{ say: 'ksyusha', key: 'factory.bake.ready' }], else: [{ say: 'ksyusha', key: 'factory.need.glaze' }] },
                                { checkpoint: true },
                            ],
                        },
                        ...SACKS_HINT,
                    ],
                },
                { hotspot: 'sacks', onUse: [{ say: 'ksyusha', key: 'factory.sacks.in_mixer' }] },
                { hotspot: 'to_hall', onUse: [{ goto: { level: 'FACTORY', screen: 'hall' } }] },
            ],
        },
    },
};
