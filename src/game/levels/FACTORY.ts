import type { LevelScript, Step } from '../script/types';

const LEKHA_TICKET: Step[] = [
    { say: 'lekha', key: 'factory.lekha.ticket' },
    { removeItem: 'ITEM_TURNSTILE_KEY' },
    { giveItem: 'ITEM_TRAIN_TICKET' },
    { checkpoint: true },
];

/** Глазурь и сахар на месте: Лёха оттаивает и открывает задние ворота к вокзалу (`docs/QUESTS.md` 3.8). */
const LEKHA_THAW: Step[] = [
    { goto: { level: 'FACTORY', screen: 'hall' } },
    { sfx: 'sfx_chime' },
    { setFlag: 'FACTORY_DONE' },
    { wait: 900 },
    { dialog: 'factory_lekha_thaw' },
    ...LEKHA_TICKET,
    { checkpoint: true },
];

/** Записка М3 — после двух ошибок в мешках, один раз (флаг ставит экран P-SACKS). */
const SACKS_HINT: Step[] = [
    { ifFlag: 'FACTORY_SACKS_HELP', then: [{ ifFlag: 'FACTORY_HINT_NOTED', then: [], else: [{ setFlag: 'FACTORY_HINT_NOTED' }, { note: 'NOTE_M3' }] }] },
];

/** Пряничная фабрика — акт 3 (`docs/QUESTS.md` 3.2–3.8): Пряня и Кондитер, вентиль, склад, P-SACKS, Лёха. */
export const FACTORY: LevelScript = {
    levelId: 'FACTORY',
    firstScreen: 'hall',
    screens: {
        hall: {
            map: 'assets/maps/factory_hall.json',
            hotspots: [
                { hotspot: 'lekha', unless: 'FACTORY_DONE', onInspect: [{ say: 'ksyusha', key: 'factory.lekha.frozen' }], onUse: [{ say: 'ksyusha', key: 'factory.lekha.frozen' }] },
                { hotspot: 'lekha', onUse: [{
                    ifFlag: 'STATION_TURNSTILE_OPEN', then: [{ openTalk: 'lekha' }],
                    else: [{ ifItem: 'ITEM_TRAIN_TICKET', then: [{ openTalk: 'lekha' }], else: LEKHA_TICKET }],
                }] },

                // Пряня: забастовка → после мира счастлив. Руль напрямую не берёт — ему важно, чтобы заметил Кондитер.
                {
                    hotspot: 'pryanya', unless: 'FACTORY_PRYANYA_HEARD',
                    onUse: [
                        { dialog: 'factory_pryanya_strike' },
                        { ifSpitzName: 1, then: [{ say: 'pryanya', key: 'factory.pryanya.namesake' }] },
                        { setFlag: 'FACTORY_PRYANYA_HEARD' },
                    ],
                    onItem: { ITEM_WHEEL: [{ say: 'pryanya', key: 'factory.pryanya.wheel' }] },
                },
                {
                    hotspot: 'pryanya', unless: 'FACTORY_RECONCILED',
                    onUse: [{ say: 'pryanya', key: 'factory.pryanya.again' }],
                    onItem: { ITEM_WHEEL: [{ say: 'pryanya', key: 'factory.pryanya.wheel' }] },
                },
                { hotspot: 'pryanya', onUse: [{ say: 'pryanya', key: 'factory.pryanya.happy' }] },

                // Кондитер: занят → узнаёт про Пряню → руль-подарок, мир, вентиль и ключ от склада.
                {
                    hotspot: 'konditer', unless: 'FACTORY_PRYANYA_HEARD',
                    onUse: [{ say: 'konditer', key: 'factory.konditer.busy' }],
                    onItem: { ITEM_WHEEL: [{ say: 'konditer', key: 'factory.konditer.wheel_busy' }] },
                },
                {
                    hotspot: 'konditer', unless: 'FACTORY_RECONCILED',
                    onUse: [{ dialog: 'factory_konditer_notice' }],
                    onItem: {
                        ITEM_WHEEL: [
                            { removeItem: 'ITEM_WHEEL' }, { dialog: 'factory_reconcile' }, { setFlag: 'FACTORY_RECONCILED' },
                            { giveItem: 'ITEM_VALVE' }, { giveItem: 'ITEM_STORAGE_KEY' }, { checkpoint: true },
                        ],
                    },
                },
                { hotspot: 'konditer', onUse: [{ say: 'konditer', key: 'factory.konditer.after' }] },

                { hotspot: 'marmeladych', onUse: [{ say: 'marmeladych', key: 'factory.marmeladych.shake' }], onItem: { ITEM_COCOA: [{ dialog: 'factory_marmeladych_cocoa' }] } },

                {
                    hotspot: 'vat', unless: 'FACTORY_VALVE_ON',
                    onUse: [{ say: 'ksyusha', key: 'factory.vat.empty' }],
                    onItem: {
                        ITEM_VALVE: [
                            { removeItem: 'ITEM_VALVE' }, { sfx: 'sfx_glaze_flow' }, { setFlag: 'FACTORY_VALVE_ON' }, { say: 'ksyusha', key: 'factory.vat.on' },
                            { ifFlag: 'FACTORY_SACKS_DONE', then: LEKHA_THAW, else: [{ say: 'ksyusha', key: 'factory.need.sugar' }] },
                        ],
                    },
                },
                { hotspot: 'vat', onUse: [{ say: 'ksyusha', key: 'factory.vat.flowing' }] },

                { hotspot: 'to_station', when: 'FACTORY_DONE', onUse: [{ goto: { level: 'STATION' } }] },
                { hotspot: 'to_station', onUse: [{ say: 'ksyusha', key: 'factory.to_station.locked' }] },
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
                                { ifFlag: 'FACTORY_VALVE_ON', then: LEKHA_THAW, else: [{ say: 'ksyusha', key: 'factory.need.glaze' }] },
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
