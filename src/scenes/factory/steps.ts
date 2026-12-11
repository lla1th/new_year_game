import type { Step } from '../../game/script/types';

// Цепочка выдачи билета и проверка пробной партии — в старом формате шагов, вызывается через `g.run`.

/** Кондитер отдаёт билет на вокзал (и забирает ключ от турникета у старых сохранений). */
export const FACTORY_TICKET: Step[] = [{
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

export const TEST_BATCH: Step = {
    ifFlag: 'FACTORY_SACKS_DONE', then: [{ ifFlag: 'FACTORY_VALVE_ON', then: [
        // В старых сохранениях герои могли помириться до выполнения заказов.
        { ifFlag: 'FACTORY_ORDERS_DONE', then: FINISH_FACTORY, else: [
            { say: 'konditer', key: 'factory.bake.legacy_request' },
            { openPuzzle: 'P-BAKE', onSolved: [{ setFlag: 'FACTORY_ORDERS_DONE' }, ...FINISH_FACTORY] },
        ] },
    ], else: [{ say: 'konditer', key: 'factory.need.glaze' }] }],
    else: [{
        ifFlag: 'FACTORY_VALVE_ON',
        then: [{ say: 'konditer', key: 'factory.need.sugar' }],
        else: [{ say: 'konditer', key: 'factory.need.both' }],
    }],
};
