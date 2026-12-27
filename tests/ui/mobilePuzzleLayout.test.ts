import { expect, test } from 'vitest';
import { MOBILE_BOARD, MOBILE_PUZZLE, boardLayout } from '../../src/puzzles/screens/mobileLayout';
import { GAME_HEIGHT, GAME_WIDTH } from '../../src/game/data/types';
import { CASE_CLUES } from '../../src/puzzles/logic/expressBoard';
import { canPlace, MOBILE_FIELD, mobileCardAt, mobileGrid, nextMobilePlacement, restoreLayout, type Placement } from '../../src/puzzles/logic/expressLayout';

test('мобильная панель помещается в холст и оставляет место для закрытия', () => {
    const { x, y, width, height, scale } = MOBILE_PUZZLE;
    expect(x - width * scale / 2).toBeGreaterThanOrEqual(0);
    expect(y - height * scale / 2).toBeGreaterThanOrEqual(0);
    expect(y + height * scale / 2).toBeLessThanOrEqual(GAME_HEIGHT);
    expect(GAME_WIDTH - (x + width * scale / 2)).toBeGreaterThanOrEqual(180);
});

test('увеличенное поле не пересекается с боковыми действиями', () => {
    const { x, y, sideX, sideWidth, maxSize } = MOBILE_BOARD;
    const board = boardLayout(110, 30, 600, 500);
    expect(board.x + 110 * board.scale).toBeCloseTo(x);
    expect(board.y + 30 * board.scale).toBeCloseTo(y);
    expect(600 * board.scale).toBeCloseTo(maxSize);
    expect(x + maxSize / 2).toBeLessThan(sideX - sideWidth / 2);
    expect(x - maxSize / 2).toBeGreaterThan(-MOBILE_PUZZLE.width / 2);
    expect(maxSize * MOBILE_PUZZLE.scale / GAME_HEIGHT * 375 / 7).toBeGreaterThan(44);
});

test('выбранные на телефоне улики сохраняются без пересечений на доске ПК', () => {
    const layout: Placement[] = [];
    for (const id of CASE_CLUES) {
        const slot = nextMobilePlacement(layout, id);
        expect(canPlace(layout, slot)).toBe(true);
        layout.push(slot);
        expect(nextMobilePlacement(layout, id)).toEqual(slot);
    }
    expect(restoreLayout(layout, [...CASE_CLUES])).toEqual(layout);
    expect(new Set(layout.map(p => p.x)).size).toBeGreaterThan(3);
});

test('доска улик на телефоне показывает все карточки разом: внутри поля, без наложений, крупнее пальца', () => {
    for (let count = 1; count <= 20; count++) {
        const { width, height, cells } = mobileGrid(count);
        expect(cells).toHaveLength(count);
        expect(width).toBeGreaterThanOrEqual(200);
        expect(height).toBeGreaterThanOrEqual(98);
        cells.forEach((a, i) => {
            expect(a.x - width / 2).toBeGreaterThanOrEqual(MOBILE_FIELD.left);
            expect(a.x + width / 2).toBeLessThanOrEqual(MOBILE_FIELD.right);
            expect(a.y - height / 2).toBeGreaterThanOrEqual(MOBILE_FIELD.top);
            expect(a.y + height / 2).toBeLessThanOrEqual(MOBILE_FIELD.bottom);
            for (const b of cells.slice(i + 1)) {
                expect(Math.abs(a.x - b.x) >= width + 20 || Math.abs(a.y - b.y) >= height + 20).toBe(true);
            }
        });
    }
});

test('доска улик на телефоне прощает промах рядом с карточкой, но не связывает с пустым местом', () => {
    const grid = mobileGrid(20);
    const { x, y } = grid.cells[7];
    expect(mobileCardAt(grid, { x, y })).toBe(7);
    expect(mobileCardAt(grid, { x: x + grid.width / 2 + 10, y }, 16)).toBe(7);
    expect(mobileCardAt(grid, { x, y: MOBILE_FIELD.bottom + 60 }, 16)).toBe(-1);
});
