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

/** Заказ: фигурки слева направо и та, что остаётся без глазури (`null` — глазурь на всех). */
export interface BakeOrder {
    shapes: readonly BiscuitShape[];
    plain: BiscuitShape | null;
}

export const ORDERS: readonly BakeOrder[] = [
    { shapes: ['star', 'tree', 'bell'], plain: 'tree' },
    { shapes: ['bell', 'star', 'tree'], plain: 'bell' },
];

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

export function sendTray(batch: Batch, station: Station, order: number | BakeOrder = 0): { batch: Batch; feedback: BakeFeedback } {
    const wanted = typeof order === 'number' ? ORDERS[order] : order;
    switch (station) {
        case 'oven':
            if (batch.phase !== 'raw') return { batch, feedback: batch.phase };
            if (batch.shapes.includes(null)) return { batch, feedback: 'missing_shapes' };
            if (!wanted.shapes.every((shape, index) => batch.shapes[index] === shape)) return { batch, feedback: 'wrong_order' };
            return { batch: { ...batch, phase: 'baked' }, feedback: 'baked' };
        case 'glazer':
            if (batch.phase === 'raw') return { batch, feedback: 'raw_dough' };
            if (batch.phase !== 'baked') return { batch, feedback: batch.phase };
            if (!batch.shapes.every((shape, index) => batch.nozzles[index] === (shape !== wanted.plain))) {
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

// --- Мини-игры после прохождения: бесконечные случайные заказы -------------------------------------------

export const SHAPES: readonly BiscuitShape[] = ['star', 'tree', 'bell'];
export type Rng = () => number;
export type Position = 0 | 1 | 2;

/** Подсказка-загадка о порядке фигурок: «ёлка посередине» или «колокольчик правее звезды». */
export type OrderClue = { kind: 'at'; shape: BiscuitShape; at: Position } | { kind: 'right'; shape: BiscuitShape; of: BiscuitShape };

/** Заказ аркады. `clues` есть у заказов-загадок: тогда порядок на карточке не написан прямо. */
export interface ArcadeOrder extends BakeOrder {
    clues?: readonly OrderClue[];
}

const pickOne = <T>(list: readonly T[], rng: Rng): T => list[Math.min(list.length - 1, Math.floor(rng() * list.length))];

function shuffled<T>(list: readonly T[], rng: Rng): T[] {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) {
        const j = Math.min(i, Math.floor(rng() * (i + 1)));
        [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
}

const PERMUTATIONS: readonly (readonly BiscuitShape[])[] = SHAPES.flatMap(a => SHAPES.filter(b => b !== a)
    .map(b => [a, b, SHAPES.find(c => c !== a && c !== b)!]));

export function clueHolds(clue: OrderClue, shapes: readonly BiscuitShape[]): boolean {
    if (clue.kind === 'at') return shapes[clue.at] === clue.shape;
    return shapes.indexOf(clue.shape) > shapes.indexOf(clue.of);
}

/** Сколько расстановок трёх разных фигурок подходит под подсказки. */
export function matchingOrders(clues: readonly OrderClue[]): (readonly BiscuitShape[])[] {
    return PERMUTATIONS.filter(p => clues.every(c => clueHolds(c, p)));
}

/** Две подсказки (позиция + «правее»), которые однозначно задают порядок. */
export function riddleClues(shapes: readonly BiscuitShape[], rng: Rng = Math.random): OrderClue[] {
    const at: OrderClue[] = shapes.map((shape, i) => ({ kind: 'at', shape, at: i as Position }));
    const right: OrderClue[] = SHAPES.flatMap(shape => SHAPES.filter(of => of !== shape && shapes.indexOf(shape) > shapes.indexOf(of))
        .map(of => ({ kind: 'right' as const, shape, of })));
    const pairs = shuffled(at, rng).flatMap(a => shuffled(right, rng).map(r => [a, r]));
    return pairs.find(pair => matchingOrders(pair).length === 1) ?? at.slice(0, 2);
}

/**
 * Заказ номер `round` (с нуля). Первые три — три разные фигурки и порядок прямо на карточке.
 * Дальше чередуются загадки (порядок задан подсказками) и заказы с повторами (две одинаковые фигурки),
 * иногда глазурь нужна на всех.
 */
export function arcadeOrder(round: number, rng: Rng = Math.random): ArcadeOrder {
    if (round < 3 || round % 2 === 1) {
        const shapes = shuffled(SHAPES, rng);
        const plain = round >= 3 && rng() < 0.2 ? null : pickOne(shapes, rng);
        return round < 3 ? { shapes, plain } : { shapes, plain, clues: riddleClues(shapes, rng) };
    }
    const twice = pickOne(SHAPES, rng);
    const once = pickOne(SHAPES.filter(s => s !== twice), rng);
    const shapes = shuffled([twice, twice, once], rng);
    const plain = rng() < 0.2 ? null : pickOne([twice, once], rng);
    return { shapes, plain };
}

const POSITIONS = ['left', 'middle', 'right'] as const;
const capital = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Текст карточки (ключи `factory.bake.*` без префикса) заказа мини-игры: порядок (прямо или загадкой) и глазурь. */
export function arcadeOrderCard(order: ArcadeOrder, say: (id: string) => string): { shapes: string; glaze: string } {
    const word = (form: string, shape: BiscuitShape) => say(`arcade.${form}.${shape}`);
    const clue = (c: OrderClue) => (c.kind === 'at'
        ? say(`arcade.clue_at.${POSITIONS[c.at]}`).replace('{a}', word('nom', c.shape))
        : say('arcade.clue_right').replace('{a}', word('nom', c.shape)).replace('{b}', word('gen', c.of)));
    const shapes = order.clues
        ? capital(say('arcade.riddle').replace('{clues}', order.clues.map(clue).join(', ')))
        : say('arcade.listed').replace('{0}', word('nom', order.shapes[0])).replace('{1}', word('nom', order.shapes[1]))
            .replace('{2}', word('nom', order.shapes[2]));
    const plainCount = order.shapes.filter(shape => shape === order.plain).length;
    const glaze = order.plain === null ? say('arcade.glaze_all')
        : say('arcade.glaze_plain').replace('{a}', capital(word(plainCount > 1 ? 'plural' : 'acc', order.plain)));
    return { shapes, glaze };
}
