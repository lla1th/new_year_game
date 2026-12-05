import { expect, test } from 'vitest';
import { ORDER, addShape, glazeBatch } from '../../src/puzzles/logic/bake';

test('противень принимает формы по карточке и требует глазурь', () => {
    expect(addShape(0, 'bell')).toBe(0);
    expect(glazeBatch(0)).toBe(false);
    const filled = ORDER.reduce(addShape, 0);
    expect(filled).toBe(ORDER.length);
    expect(addShape(filled, 'tree')).toBe(filled);
    expect(glazeBatch(filled)).toBe(true);
});
