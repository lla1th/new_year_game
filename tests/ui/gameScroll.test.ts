import { describe, expect, it } from 'vitest';
import { scrollThumb, scrollTopFor } from '../../src/ui/gameScroll';

describe('прокрутка в стиле игры', () => {
    it('список помещается — бегунка нет', () => {
        expect(scrollThumb(400, 400, 0, 384)).toBeNull();
        expect(scrollThumb(400, 401, 0, 384)).toBeNull();
        expect(scrollThumb(0, 0, 0, 0)).toBeNull();
    });

    it('размер бегунка — доля видимого, края совпадают с краями желобка', () => {
        expect(scrollThumb(400, 800, 0, 400)).toEqual({ size: 200, offset: 0 });
        expect(scrollThumb(400, 800, 400, 400)).toEqual({ size: 200, offset: 200 });
        expect(scrollThumb(400, 800, 900, 400)).toEqual({ size: 200, offset: 200 });   // «резинка» Safari за краем
        expect(scrollThumb(400, 800, -50, 400)).toEqual({ size: 200, offset: 0 });
    });

    it('очень длинный список — бегунок не короче 56', () => {
        expect(scrollThumb(400, 40_000, 39_600, 400)).toEqual({ size: 56, offset: 344 });
    });

    it('потянули бегунок — список встаёт на то же место', () => {
        expect(scrollTopFor(100, 400, 800, 400)).toBe(200);
        expect(scrollTopFor(999, 400, 800, 400)).toBe(400);
        expect(scrollTopFor(-5, 400, 800, 400)).toBe(0);
        expect(scrollTopFor(50, 400, 300, 400)).toBe(0);
    });
});
