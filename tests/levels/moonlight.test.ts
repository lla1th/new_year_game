import { expect, test } from 'vitest';
import { moonlight } from '../../src/game/scenes/moonlight';

function shade(r: number, g: number, b: number, pavement = 0) {
    const pixel = new Uint8ClampedArray([r, g, b, 170]);
    moonlight(pixel, 0, pavement);
    expect(pixel[3]).toBe(170);
    return pixel;
}

test('красные ленты и хвоя сохраняют разные оттенки при лунном свете', () => {
    const ribbon = shade(154, 30, 42);
    const pine = shade(21, 95, 48);
    expect(ribbon[0]).toBeGreaterThan(ribbon[2]);
    expect(pine[1]).toBeGreaterThan(pine[2]);
});

test('тёплые окна и блики гаснут, снег остаётся светлым', () => {
    const lamp = shade(255, 171, 33);
    const stone = shade(145, 85, 68, 1);
    const snow = shade(160, 202, 255, 1);
    expect(lamp[0]).toBeLessThan(lamp[2]);
    expect(stone[0]).toBeLessThan(stone[2]);
    expect(snow[2]).toBeGreaterThan(230);
    expect(snow[1]).toBeGreaterThan(lamp[1] + 80);
});
