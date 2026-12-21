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
