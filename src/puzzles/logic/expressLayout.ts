import type { BoardNode } from './expressBoard';

export type Position = { x: number; y: number };
export type Placement = Position & { id: BoardNode };
export const HALF_VIEW = 560;
export const CARD_W = 212;
export const CARD_H = 141;
export const STEP = HALF_VIEW * 2;

/** Записи раскладываются рядами: до трёх в ряд, с лёгким наклоном. */
export const HAND_SIZE = 6;
const HAND_ROW = 3;

export function handPosition(index: number, count: number) {
    const row = Math.floor(index / HAND_ROW);
    const inRow = Math.min(HAND_ROW, count - row * HAND_ROW);
    const rows = Math.ceil(count / HAND_ROW);
    return {
        x: (index % HAND_ROW - (inRow - 1) / 2) * 470,
        y: 30 + (row - (rows - 1) / 2) * 312,
        angle: (index % 2 ? 1 : -1) * .025,
    };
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
        y: Math.round(Math.max(-186, Math.min(146, point.y))),
    };
}

export function canPlace(layout: Placement[], item: Placement) {
    return !layout.some(other => other.id !== item.id &&
        Math.abs(other.x - item.x) < CARD_W + 6 && Math.abs(other.y - item.y) < CARD_H + 10);
}

/** Phone board: every record is on one screen, so a thread can be pulled between any two cards without scrolling. */
export const MOBILE_FIELD = { left: -752, right: 752, top: -344, bottom: 228 } as const;
/** Бумажки на листе 3:2; на полной доске они могут быть чуть шире. */
const PAPER_RATIO = 1.9;

export function mobileGrid(count: number) {
    const [columns, rows] = count <= 6 ? [3, 2] : count <= 8 ? [4, 2] : count <= 15 ? [5, 3] : [5, Math.ceil(count / 5)];
    const pitchX = (MOBILE_FIELD.right - MOBILE_FIELD.left) / columns;
    const pitchY = (MOBILE_FIELD.bottom - MOBILE_FIELD.top) / rows;
    // The gap above every row holds the pins, so threads do not start on top of the text.
    const height = Math.min(220, pitchY - 24);
    const width = Math.min(pitchX - 22, height * PAPER_RATIO);
    const cells = Array.from({ length: count }, (_, i) => ({
        x: MOBILE_FIELD.left + pitchX * (i % columns + .5),
        y: MOBILE_FIELD.top + pitchY * (Math.floor(i / columns) + .5) + 6,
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
        for (const y of [-186, -30, 126]) for (const x of [-440, -220, 0, 220, 440]) {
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
