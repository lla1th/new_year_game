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
