export type BiscuitShape = 'star' | 'tree' | 'bell';
export type TraySlot = 0 | 1 | 2;
export type Station = 'oven' | 'glazer' | 'dispatch';
export type Phase = 'raw' | 'baked' | 'glazed' | 'delivered';
export type BakeFeedback = Phase | 'missing_shapes' | 'wrong_order' | 'raw_dough' | 'wrong_glaze' | 'no_glaze';

export interface Batch {
    phase: Phase;
    shapes: readonly (BiscuitShape | null)[];
    nozzles: readonly boolean[];
}

export const ORDERS = [
    { shapes: ['star', 'tree', 'bell'], plain: 'tree' },
    { shapes: ['bell', 'star', 'tree'], plain: 'bell' },
] as const;

export function createBatch(): Batch {
    return { phase: 'raw', shapes: [null, null, null], nozzles: [false, false, false] };
}

export function placeShape(batch: Batch, slot: TraySlot, shape: BiscuitShape): Batch {
    if (batch.phase !== 'raw') return batch;
    return { ...batch, shapes: batch.shapes.map((current, index) => index === slot ? shape : current) };
}

export function toggleNozzle(batch: Batch, slot: TraySlot): Batch {
    if (batch.phase !== 'baked') return batch;
    return { ...batch, nozzles: batch.nozzles.map((active, index) => index === slot ? !active : active) };
}

export function sendTray(batch: Batch, station: Station, order = 0): { batch: Batch; feedback: BakeFeedback } {
    switch (station) {
        case 'oven':
            if (batch.phase !== 'raw') return { batch, feedback: batch.phase };
            if (batch.shapes.includes(null)) return { batch, feedback: 'missing_shapes' };
            if (!ORDERS[order].shapes.every((shape, index) => batch.shapes[index] === shape)) return { batch, feedback: 'wrong_order' };
            return { batch: { ...batch, phase: 'baked' }, feedback: 'baked' };
        case 'glazer':
            if (batch.phase === 'raw') return { batch, feedback: 'raw_dough' };
            if (batch.phase !== 'baked') return { batch, feedback: batch.phase };
            if (!batch.shapes.every((shape, index) => batch.nozzles[index] === (shape !== ORDERS[order].plain))) {
                return { batch, feedback: 'wrong_glaze' };
            }
            return { batch: { ...batch, phase: 'glazed' }, feedback: 'glazed' };
        case 'dispatch':
            if (batch.phase === 'raw') return { batch, feedback: 'raw_dough' };
            if (batch.phase === 'baked') return { batch, feedback: 'no_glaze' };
            if (batch.phase === 'delivered') return { batch, feedback: 'delivered' };
            return { batch: { ...batch, phase: 'delivered' }, feedback: 'delivered' };
    }
}
