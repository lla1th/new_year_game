import { expect, test } from 'vitest';
import { MOBILE_BOARD, MOBILE_PUZZLE, boardLayout } from '../../src/puzzles/screens/mobileLayout';
import { GAME_HEIGHT, GAME_WIDTH } from '../../src/game/data/types';
import { CASE_CLUES } from '../../src/puzzles/logic/expressBoard';
import { canPlace, nextMobilePlacement, restoreLayout, type Placement } from '../../src/puzzles/logic/expressLayout';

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
