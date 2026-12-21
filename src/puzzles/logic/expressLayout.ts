import type { BoardNode } from './expressBoard';

export type Position = { x: number; y: number };
export type Placement = Position & { id: BoardNode };
export const HALF_VIEW = 560;
export const CARD_W = 320;
export const CARD_H = 90;
export const STEP = HALF_VIEW * 2;

export const HAND_SIZE = 5;

export function fanPosition(index: number, count: number) {
    const offset = index - (count - 1) / 2;
    const angle = offset * 0.19;
    const radius = 1050;
    return { x: radius * Math.sin(angle), y: 12 + radius * (1 - Math.cos(angle)), angle };
}

export function panRange(layout: Placement[]) {
    const rings = layout.map(card => Math.round(card.x / STEP));
    return { left: (Math.min(0, ...rings) - 1) * STEP, right: (Math.max(0, ...rings) + 1) * STEP };
}

export function clampPan(layout: Placement[], x: number) {
    const { left, right } = panRange(layout);
    return Math.max(left, Math.min(right, x));
}

export function positionAt(point: Position, scroll: number): Position {
    const limit = HALF_VIEW - CARD_W / 2;
    return {
        x: Math.round(scroll + Math.max(-limit, Math.min(limit, point.x))),
        y: Math.round(Math.max(-198, Math.min(162, point.y))),
    };
}

export function canPlace(layout: Placement[], item: Placement) {
    return !layout.some(other => other.id !== item.id &&
        Math.abs(other.x - item.x) < CARD_W + 6 && Math.abs(other.y - item.y) < CARD_H + 12);
}

/** Phone board: every record is on one screen, so a thread can be pulled between any two cards without scrolling. */
export const MOBILE_FIELD = { left: -676, right: 676, top: -414, bottom: 132 } as const;

export function mobileGrid(count: number) {
    const columns = count <= 6 ? 3 : count <= 12 ? 4 : 5;
    const rows = Math.max(count <= 6 ? 2 : count <= 12 ? 3 : 4, Math.ceil(count / columns));
    const pitchX = (MOBILE_FIELD.right - MOBILE_FIELD.left) / columns;
    const pitchY = (MOBILE_FIELD.bottom - MOBILE_FIELD.top) / rows;
    // The gap above every row holds the pins, so threads do not start on top of the text.
    const width = Math.min(330, pitchX - 26);
    const height = Math.min(150, pitchY - 32);
    const cells = Array.from({ length: count }, (_, i) => ({
        x: MOBILE_FIELD.left + pitchX * (i % columns + .5),
        y: MOBILE_FIELD.top + pitchY * (Math.floor(i / columns) + .5) + 10,
    }));
    return { width, height, cells };
}

/** Index of the card under a finger; `slack` forgives a release just outside the card. */
export function mobileCardAt({ width, height, cells }: ReturnType<typeof mobileGrid>, point: Position, slack = 0): number {
    let best = -1;
    let distance = Infinity;
    cells.forEach((cell, i) => {
        const dx = Math.abs(cell.x - point.x), dy = Math.abs(cell.y - point.y);
        if (dx > width / 2 + slack || dy > height / 2 + slack || Math.hypot(dx, dy) >= distance) return;
        best = i;
        distance = Math.hypot(dx, dy);
    });
    return best;
}

/** Place a card selected from the mobile list into an ordinary desktop-compatible board slot. */
export function nextMobilePlacement(layout: Placement[], id: BoardNode): Placement {
    const existing = layout.find(card => card.id === id);
    if (existing) return existing;
    for (let page = 0; ; page++) {
        for (const y of [-150, -20, 110]) for (const x of [-345, 0, 345]) {
            const card = { id, x: x + page * STEP, y };
            if (canPlace(layout, card)) return card;
        }
    }
}

// Keep older manual positions where possible. Move only cards that would overlap at the new size.
export function restoreLayout(raw: unknown, available: BoardNode[]): Placement[] {
    const layout: Placement[] = [];
    if (!Array.isArray(raw)) return layout;
    raw.forEach((value, i) => {
        const item = typeof value === 'string'
            ? { id: value, x: (i % 4 - 1.5) * 280, y: -224 + Math.floor(i / 4) * 70 }
            : value;
        if (!item || !available.includes(item.id) || layout.some(c => c.id === item.id)
            || !Number.isFinite(item.x) || !Number.isFinite(item.y) || Math.abs(item.x) > 1e7) return;
        const card = { id: item.id, x: item.x, y: positionAt(item, 0).y };
        while (!canPlace(layout, card)) card.x += CARD_W + 8;
        layout.push(card);
    });
    return layout;
}
