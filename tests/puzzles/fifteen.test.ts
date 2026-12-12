import { expect, test } from 'vitest';
import {
    CELLS, SOLVED, canSlide, emptyIndex, isSolvable, isSolved, nextMove, scramble, slide, solve, solvedRows,
    type Board,
} from '../../src/puzzles/logic/fifteen';

function seeded(seed: number) {
    let s = seed;
    return () => { s = (s * 1103515245 + 12345) & 0x7fffffff; return s / 0x80000000; };
}

function apply(board: Board, path: number[]): Board {
    let b = board;
    for (const i of path) {
        const r = slide(b, i);
        expect(r?.moved).toBe(1);
        b = r!.board;
    }
    return b;
}

test('собранное поле: 1…15 и окно внизу справа', () => {
    expect(SOLVED).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 0]);
    expect(isSolved(SOLVED)).toBe(true);
    expect(solvedRows(SOLVED)).toBe(4);
    expect(isSolvable(SOLVED)).toBe(true);
});

test('тап по плашке в линии окна сдвигает всю цепочку, по диагонали — ничего', () => {
    expect(canSlide(SOLVED, 14)).toBe(true);
    expect(canSlide(SOLVED, 10)).toBe(false);
    const row = slide(SOLVED, 12)!;
    expect(row.moved).toBe(3);
    expect(row.board.slice(12)).toEqual([0, 13, 14, 15]);
    const col = slide(SOLVED, 3)!;
    expect(col.moved).toBe(3);
    expect([col.board[3], col.board[7], col.board[11], col.board[15]]).toEqual([0, 4, 8, 12]);
    expect(slide(SOLVED, 15)).toBeNull();
});

test('расклад решаем, не собран и первый ряд перемешан', () => {
    for (let seed = 1; seed < 40; seed++) {
        const b = scramble(seeded(seed));
        expect(b).toHaveLength(CELLS);
        expect(new Set(b).size).toBe(CELLS);
        expect(isSolved(b)).toBe(false);
        expect(solvedRows(b)).toBe(0);
        expect(isSolvable(b)).toBe(true);
    }
});

test('решатель доводит до конца любой расклад и подсказывает соседнюю с окном плашку', () => {
    for (let seed = 1; seed < 15; seed++) {
        const b = scramble(seeded(seed));
        const path = solve(b)!;
        expect(path).not.toBeNull();
        expect(isSolved(apply(b, path))).toBe(true);
        const hint = nextMove(b)!;
        expect(slide(b, hint)?.moved).toBe(1);
    }
});

test('решатель справляется с далеко ушедшим раскладом (игрок долго путал плашки)', () => {
    const far = scramble(seeded(7), 400);
    const started = Date.now();
    const path = solve(far);
    expect(path).not.toBeNull();
    expect(isSolved(apply(far, path!))).toBe(true);
    expect(Date.now() - started).toBeLessThan(2000);
});

test('нерешаемый расклад (переставлены 14 и 15) решатель не ищет', () => {
    const broken = [...SOLVED];
    [broken[13], broken[14]] = [broken[14], broken[13]];
    expect(isSolvable(broken)).toBe(false);
    expect(solve(broken)).toBeNull();
    expect(emptyIndex(broken)).toBe(15);
});
