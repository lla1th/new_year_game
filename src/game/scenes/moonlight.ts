const unit = (value: number) => Math.min(1, Math.max(0, value));

// Работаем прямо в буфере текстуры без выделения объектов на каждый пиксель.
export function moonlight(pixels: Uint8ClampedArray, i: number, pavement: number) {
    const r = pixels[i], g = pixels[i + 1], b = pixels[i + 2];
    // У ламп и янтарных отражений яркие красный и зелёный каналы.
    // У красных лент, дерева и хвои оставляем их собственный оттенок.
    const amber = unit((r - b) / 112) * (.24 + .76 * unit((g - b + 5) / 84));
    const blue = unit((b - r) / 62);
    const snow = unit((b - 108) / 100) * blue;
    const light = .26 * r + .38 * g + .36 * b - .28 * Math.max(0, r - b) * amber;
    const reflected = pavement * (1 - blue);
    const color = (.9 + .1 * blue - .79 * amber) * (1 - .77 * reflected);
    const moon = light * (1 - color);
    pixels[i] = (r * color * (.71 + .12 * blue) + moon * .48) * (1 - .22 * reflected);
    pixels[i + 1] = g * color * (.76 + .16 * blue) + moon * .67 + snow * 9;
    pixels[i + 2] = b * color * (.78 + .22 * blue) + moon * 1.06 + light * (.16 - .16 * blue) + 4;
}
