import { expect, test } from 'vitest';
import { createBatch, placeShape, sendTray, toggleNozzle, type Batch } from '../../src/puzzles/logic/bake';

function filledBatch(): Batch {
    let batch = createBatch();
    batch = placeShape(batch, 0, 'star');
    batch = placeShape(batch, 1, 'tree');
    return placeShape(batch, 2, 'bell');
}

test('противень можно переделать до печи, а после печи формы зафиксированы', () => {
    const empty = createBatch();
    expect(sendTray(empty, 'oven').feedback).toBe('missing_shapes');
    const wrong = placeShape(filledBatch(), 0, 'bell');
    expect(sendTray(wrong, 'oven')).toEqual({ batch: wrong, feedback: 'wrong_order' });
    const corrected = placeShape(wrong, 0, 'star');
    const baked = sendTray(corrected, 'oven').batch;
    expect(baked.phase).toBe('baked');
    expect(placeShape(baked, 1, 'bell')).toBe(baked);
});

test('нельзя пропустить печь или глазировку, неправильная настройка обратима', () => {
    const raw = filledBatch();
    expect(sendTray(raw, 'glazer')).toEqual({ batch: raw, feedback: 'raw_dough' });
    expect(sendTray(raw, 'dispatch')).toEqual({ batch: raw, feedback: 'raw_dough' });
    const baked = sendTray(raw, 'oven').batch;
    expect(sendTray(baked, 'dispatch')).toEqual({ batch: baked, feedback: 'no_glaze' });
    const wrong = toggleNozzle(toggleNozzle(baked, 0), 1);
    expect(sendTray(wrong, 'glazer')).toEqual({ batch: wrong, feedback: 'wrong_glaze' });
    const corrected = toggleNozzle(toggleNozzle(wrong, 1), 2);
    const glazed = sendTray(corrected, 'glazer').batch;
    expect(glazed.phase).toBe('glazed');
    const delivered = sendTray(glazed, 'dispatch').batch;
    expect(delivered.phase).toBe('delivered');
    expect(sendTray(delivered, 'dispatch').batch).toBe(delivered);
});

test('второй заказ меняет и порядок, и глазировку', () => {
    expect(sendTray(filledBatch(), 'oven', 1).feedback).toBe('wrong_order');
    const raw = placeShape(placeShape(placeShape(createBatch(), 0, 'bell'), 1, 'star'), 2, 'tree');
    const baked = sendTray(raw, 'oven', 1).batch;
    expect(sendTray(toggleNozzle(toggleNozzle(baked, 0), 2), 'glazer', 1).feedback).toBe('wrong_glaze');
    expect(sendTray(toggleNozzle(toggleNozzle(baked, 1), 2), 'glazer', 1).feedback).toBe('glazed');
});

import { arcadeOrder, arcadeOrderCard, matchingOrders, riddleClues, SHAPES, type ArcadeOrder } from '../../src/puzzles/logic/bake';

function seeded(seed: number) {
    let x = seed >>> 0 || 1;
    return () => { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 2 ** 32; };
}

function bake(order: ArcadeOrder) {
    let batch = createBatch();
    order.shapes.forEach((shape, i) => { batch = placeShape(batch, i as 0 | 1 | 2, shape); });
    batch = sendTray(batch, 'oven', order).batch;
    order.shapes.forEach((shape, i) => { if (shape !== order.plain) batch = toggleNozzle(batch, i as 0 | 1 | 2); });
    batch = sendTray(batch, 'glazer', order).batch;
    return sendTray(batch, 'dispatch', order).batch;
}

test('случайные заказы мини-игры выполнимы, загадки однозначны', () => {
    for (let seed = 1; seed <= 200; seed++) {
        const rng = seeded(seed);
        for (let round = 0; round < 12; round++) {
            const order = arcadeOrder(round, rng);
            expect(order.shapes).toHaveLength(3);
            expect(new Set(order.shapes).size).toBeGreaterThanOrEqual(2);
            if (order.plain) expect(order.shapes).toContain(order.plain);
            if (order.clues) expect(matchingOrders(order.clues)).toEqual([order.shapes]);
            if (round < 3) expect(order.clues).toBeUndefined();
            expect(bake(order).phase).toBe('delivered');
        }
    }
});

test('у каждой расстановки есть загадка из двух подсказок', () => {
    for (const a of SHAPES) for (const b of SHAPES) for (const c of SHAPES) {
        if (new Set([a, b, c]).size < 3) continue;
        const clues = riddleClues([a, b, c], seeded(7));
        expect(clues).toHaveLength(2);
        expect(matchingOrders(clues)).toEqual([[a, b, c]]);
    }
});

test('карточка заказа: порядок, загадка и глазурь словами', () => {
    const say = (id: string) => ({
        'arcade.listed': 'Слева {0}, посередине {1}, справа {2}.',
        'arcade.riddle': 'три разные фигурки: {clues}.',
        'arcade.clue_at.middle': '{a} посередине',
        'arcade.clue_right': '{a} правее {b}',
        'arcade.glaze_all': 'Всё полить.',
        'arcade.glaze_plain': '{a} оставить без глазури, остальные полить.',
        'arcade.nom.star': 'звезда', 'arcade.nom.tree': 'ёлка', 'arcade.nom.bell': 'колокольчик',
        'arcade.gen.star': 'звезды', 'arcade.acc.tree': 'ёлку', 'arcade.plural.bell': 'колокольчики',
    } as Record<string, string>)[id] ?? id;
    expect(arcadeOrderCard({ shapes: ['star', 'tree', 'bell'], plain: 'tree' }, say))
        .toEqual({ shapes: 'Слева звезда, посередине ёлка, справа колокольчик.', glaze: 'Ёлку оставить без глазури, остальные полить.' });
    expect(arcadeOrderCard({
        shapes: ['star', 'tree', 'bell'], plain: null,
        clues: [{ kind: 'at', shape: 'tree', at: 1 }, { kind: 'right', shape: 'bell', of: 'star' }],
    }, say)).toEqual({ shapes: 'Три разные фигурки: ёлка посередине, колокольчик правее звезды.', glaze: 'Всё полить.' });
    expect(arcadeOrderCard({ shapes: ['bell', 'star', 'bell'], plain: 'bell' }, say).glaze).toBe('Колокольчики оставить без глазури, остальные полить.');
});
