import { expect, test } from 'vitest';
import { clearSnailFringe } from '../../src/game/assets/snailEdges';

test('Улитка: убираем только внешнюю светлую кайму, сохраняем блики, контур и дым', () => {
    const edge = [239, 217, 209, 138];
    const shine = [255, 250, 230, 255];
    const ink = [30, 18, 8, 160];
    const smoke = [216, 200, 217, 127];
    const clear = [0, 0, 0, 0];
    const pixels = new Uint8ClampedArray([
        clear, edge, edge, ink, ink,
        clear, shine, edge, ink, ink,
        clear, smoke, ink, ink, ink,
    ].flat());
    clearSnailFringe(pixels, 5);
    expect([...pixels]).toEqual([
        clear, [239, 217, 209, 0], edge, ink, ink,
        clear, shine, edge, ink, ink,
        clear, smoke, ink, ink, ink,
    ].flat());
});
