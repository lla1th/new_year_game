import type { Scene } from 'phaser';
import { GAME_HEIGHT, type FlagId } from '../data/types';

type Has = (flag: FlagId) => boolean;
type Zone = [end: number, flag: FlagId];
export const SQUARE_CORE = 4320;
const OVERLAP = 120;

// Границы районов в мировых координатах. Холодный слой плавно сходит на нет у соседнего фасада.
const zones: Partial<Record<string, Zone[]>> = {
    bg_square: [[1050, 'FACTORY_VALVE_ON'], [1590, 'EXPRESS_SOLVED'], [2480, 'SQUARE_STAR_LIT'],
        [3330, 'SQUARE_POST_SENT'], [3830, 'CAVE_DONE'], [4280, 'FAIR_LIT'], [5540, 'SQUARE_POST_SENT'], [6480, 'SQUARE_RINK_OPEN']],
    bg_square_tree: [[1920, 'SQUARE_STAR_LIT']],
    bg_square_gate: [[1920, 'GATES_OPEN']],
    bg_square_sleigh: [[1920, 'FACTORY_VALVE_ON']],
    bg_station: [[880, 'STATION_TURNSTILE_OPEN'], [2880, 'EXPRESS_SOLVED']],
    bg_post: [[1920, 'SQUARE_POST_SENT']],
    bg_rink: [[1920, 'SQUARE_RINK_OPEN']],
};

export function frostAt(key: string, x: number, has: Has): number {
    const areas = zones[key];
    if (!areas || has('MIDNIGHT') || (key === 'bg_station' && has('EXPRESS_SOLVED'))) return 0;
    for (const [i, [end, flag]] of areas.entries()) {
        if (x > end + 110) continue;
        const cold = has(flag) ? 0 : 1;
        if (x <= end - 110 || !areas[i + 1]) return cold;
        const next = has(areas[i + 1][1]) ? 0 : 1;
        return cold + (next - cold) * (x - end + 110) / 220;
    }
    return 0;
}

function source(scene: Scene, key: string) {
    const image = scene.textures.get(key).getSourceImage();
    if (image instanceof HTMLImageElement || image instanceof HTMLCanvasElement || image instanceof ImageBitmap) return image;
}

/** Два полотна вместо одной сверхширокой текстуры. Стык лежит за правым краем прохода к ярмарке. */
export function buildTownLights(scene: Scene, key: string, width: number, has: Has) {
    const areas = zones[key];
    if (!areas) return;
    const square = key === 'bg_square';
    const annex = square && source(scene, 'bg_annex');
    const start = SQUARE_CORE - OVERLAP;
    const edge = 'town:annex';
    if (annex) {
        const panel = scene.textures.createCanvas(edge, width - start, GAME_HEIGHT)!;
        const ctx = panel.context;
        ctx.drawImage(annex, 0, 0, width - start, GAME_HEIGHT);
        const fade = ctx.createLinearGradient(0, 0, OVERLAP, 0);
        fade.addColorStop(0, 'transparent');
        fade.addColorStop(1, 'white');
        ctx.globalCompositeOperation = 'destination-in';
        ctx.fillStyle = fade;
        ctx.fillRect(0, 0, width - start, GAME_HEIGHT);
        panel.refresh();
        scene.add.image(start, 0, edge).setOrigin(0, 0).setDepth(-0.9);
    }

    // Половинное разрешение держит слой в пределах 4096 даже на всей площади.
    const w = width / 2, h = GAME_HEIGHT / 2;
    const base = source(scene, key);
    let last = '';
    let serial = 0;
    let layer: Phaser.GameObjects.Image | undefined;
    const keys = new Set<string>();
    function sync() {
        const state = areas!.map(([end]) => frostAt(key, end - 120, has)).join('');
        if (!base || last === state) return;
        last = state;
        const previous = layer;
        layer = undefined;
        if (state.includes('1')) {
            const id = 'town:frost:' + serial++;
            const canvas = scene.textures.createCanvas(id, w, h)!;
            keys.add(id);
            const ctx = canvas.context;
            ctx.drawImage(base, 0, 0, square ? SQUARE_CORE / 2 : w, h);
            if (annex) ctx.drawImage(scene.textures.get(edge).getSourceImage() as HTMLCanvasElement, start / 2, 0, w - start / 2, h);
            const pixels = ctx.getImageData(0, 0, w, h);
            const rgb = pixels.data;
            const mask = Array.from({ length: w }, (_, x) => 255 * frostAt(key, x * 2, has));
            for (let i = 0; i < rgb.length; i += 4) {
                // Убираем янтарный свет окон, сохраняя синий снег и рисунок мостовой.
                const moon = 0.18 * rgb[i] + 0.32 * rgb[i + 1] + 0.5 * rgb[i + 2];
                const cold = Math.max(0, moon - 0.28 * Math.max(0, rgb[i] - rgb[i + 2]));
                rgb[i] = 14 + cold * 0.42;
                rgb[i + 1] = 28 + cold * 0.62;
                rgb[i + 2] = 51 + cold * 0.84;
                rgb[i + 3] = mask[(i / 4) % w];
            }
            ctx.putImageData(pixels, 0, 0);
            canvas.refresh();
            layer = scene.add.image(0, 0, id).setOrigin(0, 0).setDepth(-0.8).setDisplaySize(width, GAME_HEIGHT);
        }
        if (previous) {
            const id = previous.texture.key;
            scene.tweens.add({ targets: previous, alpha: 0, duration: 850, onComplete: () => {
                previous.destroy();
                if (keys.delete(id)) scene.textures.remove(id);
            } });
        }
    }
    sync();
    return { sync, destroy() {
        if (annex) scene.textures.remove(edge);
        for (const id of keys) scene.textures.remove(id);
        keys.clear();
    } };
}
