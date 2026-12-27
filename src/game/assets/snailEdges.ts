// На листах улитки осталась светлая кайма от фона. Проверяем соседей
// по исходной альфе, чтобы очистка не распространялась внутрь силуэта.
export function clearSnailFringe(data: Uint8ClampedArray, width: number): void {
    const stride = width * 4;
    const neighbors = [-stride - 4, -stride, -stride + 4, -4, 4, stride - 4, stride, stride + 4];
    const fringe: number[] = [];
    for (let i = 3; i < data.length; i += 4) {
        if (!data[i] || data[i] >= 245 || data[i - 1] < 100 || data[i - 2] < 125 || data[i - 3] < 145) continue;
        // У сиреневого дыма синий канал сильнее зелёного.
        if (data[i - 1] > data[i - 2] + 8) continue;
        if (neighbors.some(offset => data[i + offset] < 12)) fringe.push(i);
    }
    for (const i of fringe) data[i] = 0;
}

export interface SheetSource {
    image: unknown;
    updateSource(canvas: HTMLCanvasElement): void;
}

export function cleanSnailSheet(source: SheetSource, key: string): void {
    const image = source.image;
    if (!(image instanceof HTMLImageElement || image instanceof ImageBitmap || image instanceof HTMLCanvasElement)) return;
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(image, 0, 0);
    if (key === 'snail_idle') {
        // В третьем кадре зрачок пробит до прозрачности. Берём глаз из
        // первого кадра: центр монокля поднялся с (232, 224) до (232, 215).
        const scale = canvas.width / (4 * 384);
        const x = Math.round(217 * scale);
        const size = 30 * scale;
        ctx.drawImage(image, x, Math.round(209 * scale), size, size,
            canvas.width / 2 + x, Math.round(200 * scale), size, size);
    }
    const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height);
    clearSnailFringe(pixels.data, canvas.width);
    ctx.putImageData(pixels, 0, 0);
    source.updateSource(canvas);
}
