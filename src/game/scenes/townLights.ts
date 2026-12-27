import { newlyLitDistricts } from './squareMotion';
import { moonlight } from './moonlight';
import { wantsMobileAssets } from '../assets/mobile';
import type { Scene } from 'phaser';
import { GAME_HEIGHT, type FlagId } from '../data/types';

type Has = (flag: FlagId) => boolean;
type Zone = [end: number, flag: FlagId];

// У ярмарки свои рисованные холодные фоны. Для остальных экранов иней строится из тёплого фона.
const thawFlags: Partial<Record<string, FlagId>> = {
    bg_street_home: 'MIDNIGHT',
    bg_chapel: 'MIDNIGHT',
    bg_tower_mechanism: 'MIDNIGHT',
    bg_factory_yard: 'FACTORY_VALVE_ON',
    bg_factory_hall: 'FACTORY_VALVE_ON',
    bg_factory_storage: 'FACTORY_VALVE_ON',
    bg_forest: 'CAVE_DONE',
    bg_cave: 'CAVE_DONE',
};

// Границы районов в мировых координатах. Холодный слой плавно сходит на нет у соседнего фасада.
const zones: Partial<Record<string, Zone[]>> = {
    bg_square: [[1540, 'FACTORY_VALVE_ON'], [2100, 'EXPRESS_SOLVED'], [3440, 'SQUARE_STAR_LIT'],
        [4320, 'CAVE_DONE'], [4800, 'FAIR_LIT']],
    bg_square_tree: [[553, 'EXPRESS_SOLVED'], [1080, 'SQUARE_STAR_LIT'], [1920, 'FAIR_LIT']],
    bg_square_gate: [[1920, 'GATES_OPEN']],
    bg_square_sleigh: [[1920, 'FACTORY_VALVE_ON']],
    bg_station: [[880, 'STATION_TURNSTILE_OPEN'], [2880, 'EXPRESS_SOLVED']],
};

function areasFor(key: string): Zone[] | undefined {
    const flag = thawFlags[key];
    return flag ? [[Infinity, flag]] : zones[key];
}

export function locationThawed(key: string, has: Has): boolean {
    if (has('MIDNIGHT')) return true;
    if (key.startsWith('bg_fair_')) return has('FAIR_LIT');
    if (key === 'bg_station') return has('EXPRESS_SOLVED');
    const flag = thawFlags[key];
    return flag ? has(flag) : (zones[key]?.every(([, f]) => has(f)) ?? true);
}

// Полилинии в координатах игры. Ширина перехода узкая на камне, широкая на снегу и воде.
type Edge = [y: number, x: number, softness: number][];
const edges: Record<string, Edge[]> = {
    bg_square: [
        [[0, 1540, 30], [720, 1550, 22], [1080, 1580, 112]],
        [[0, 2100, 60], [760, 2130, 16], [1080, 2180, 124]],
        [[0, 3510, 42], [340, 3450, 14], [455, 3418, 12], [750, 3420, 40], [1080, 3480, 110]],
        [[0, 4320, 42], [670, 4310, 26], [1080, 4300, 108]],
    ],
};

function slice(edge: Edge, y: number) {
    for (let i = 1; i < edge.length; i++) {
        const [bottom, x, softness] = edge[i];
        if (y > bottom) continue;
        const [top, start, s] = edge[i - 1];
        const t = Math.max(0, (y - top) / (bottom - top));
        return { x: start + (x - start) * t, softness: s + (softness - s) * t };
    }
    const [, x, softness] = edge[edge.length - 1];
    return { x, softness };
}

// Условия и контуры вычисляются один раз для строки.
function frostRow(key: string, y: number, has: Has) {
    const areas = areasFor(key);
    if (!areas || locationThawed(key, has)) return () => 0;
    if (areas.length === 1) return () => 1;
    const cold = areas.map(([, flag]) => has(flag) ? 0 : 1);
    const cuts = areas.slice(0, -1).map(([x], i) => edges[key] ? slice(edges[key][i], y) : { x, softness: 110 });
    return (x: number) => {
        for (let i = 0; i < cuts.length; i++) {
            const { x: end, softness } = cuts[i];
            if (x > end + softness) continue;
            if (x <= end - softness || cold[i] === cold[i + 1]) return cold[i];
            const t = (x - end + softness) / (2 * softness);
            return cold[i] + (cold[i + 1] - cold[i]) * t * t * (3 - 2 * t);
        }
        return cold[cold.length - 1];
    };
}

export function frostAt(key: string, x: number, has: Has, y = 500): number {
    return frostRow(key, y, has)(x);
}

function source(scene: Scene, key: string) {
    const image = scene.textures.get(key).getSourceImage();
    if (image instanceof HTMLImageElement || image instanceof HTMLCanvasElement || image instanceof ImageBitmap) return image;
}

// Фасад одинаков на обеих панорамах. Масштабируем его относительно мостовой
// до расчёта инея, чтобы свет и тень точно совпадали с увеличенным зданием.
function squareChapel(scene: Scene, base: CanvasImageSource, width: number) {
    const id = 'town:square:chapel';
    const texture = scene.textures.createCanvas(id, 600, 720)!;
    const ctx = texture.context;
    ctx.translate(-3390, 0);
    // Уличный фонарь и книги остаются перед клумбой.
    ctx.clip(new Path2D(`M3390 0 H3990 V720 H3554 L3552 708 L3496 694 L3454 697
        L3445 666 L3442 643 L3436 641 L3436 596 L3444 585 L3453 543 L3425 507 L3390 493 Z`));
    ctx.translate(3664, 694);
    ctx.scale(1.4, 1.4);
    ctx.translate(3380 - 3664, 180 - 694);
    // Контур в локальных координатах фрагмента панорамы от (3380, 180).
    ctx.clip(new Path2D(`M254 70 C254 48 281 57 284 43 Q291 38 297 46
        C302 57 326 53 325 73 Q321 89 302 95 L307 100 Q355 105 351 131
        L344 134 Q398 157 387 185 L378 195 L379 216 Q412 226 408 244
        L418 256 Q451 263 443 286 L436 290 L442 304 L437 314 Q459 316 467 349
        L457 357 L460 445 Q483 449 486 478 Q517 484 513 501
        Q474 522 410 517 L257 518 Q171 521 95 501 Q91 486 121 478
        L122 467 L130 464 L130 356 Q109 333 151 316 L151 299 L156 288
        Q130 270 167 255 L174 244 Q167 228 195 217 L195 194 L186 184
        Q176 161 228 134 Q208 108 272 100 L277 95 Q254 87 254 70 Z`));
    ctx.drawImage(base, -3380, -180, width, GAME_HEIGHT);
    texture.refresh();
    scene.add.image(3390, 0, id).setOrigin(0, 0).setDepth(-0.9);
    return texture;
}

export function buildTownLights(scene: Scene, key: string, width: number, has: Has, see: (flag: FlagId) => void) {
    const areas = areasFor(key);
    if (!areas) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const base = source(scene, key);
    // При смене света одновременно живут два слоя инея и буфер пикселей.
    const scaleLimit = wantsMobileAssets() ? 0.5 : 1;
    const w = Math.min(4096, base?.width || width, Math.ceil(width * scaleLimit));
    const h = Math.min(base?.height || GAME_HEIGHT, Math.ceil(GAME_HEIGHT * scaleLimit));
    let last = '';
    let serial = 0;
    let layer: Phaser.GameObjects.Image | undefined;
    const keys = new Set<string>();
    const chapel = key === 'bg_square' && base ? squareChapel(scene, base, width) : undefined;
    if (chapel) keys.add(chapel.key);
    const foreground = new Map<Phaser.GameObjects.Image, number>();
    function shadeForeground(image: Phaser.GameObjects.Image, x: number) {
        if (!frostAt(key, x, has, 900)) return;
        image.setTint(0x859fe3);
        foreground.set(image, x);
    }
    function render(active: Has, delay = 0) {
        const state = locationThawed(key, active) ? '0' : areas!.map(([, flag]) => active(flag) ? 0 : 1).join('');
        if (!base || last === state) return;
        last = state;
        const previous = layer;
        layer = undefined;
        if (state.includes('1')) {
            const id = 'town:frost:' + serial++;
            const canvas = scene.textures.createCanvas(id, w, h)!;
            keys.add(id);
            const ctx = canvas.context;
            ctx.drawImage(base, 0, 0, w, h);
            if (chapel) ctx.drawImage(chapel.canvas, 3390 * w / width, 0, 600 * w / width, 720 * h / GAME_HEIGHT);
            const pixels = ctx.getImageData(0, 0, w, h);
            const rgb = pixels.data;
            // Неровная кромка по снегу и отражениям. Небо остаётся единым над всеми крышами.
            const outdoor = key === 'bg_square' || key === 'bg_square_tree';
            const close = key === 'bg_square_tree';
            const scale = width / w;
            const rows = Array.from({ length: h }, (_, row) => {
                const y = row * GAME_HEIGHT / h;
                const shift = outdoor ? 2 * Math.sin(y / 11) + 1.5 * Math.sin(y / 4) : 0;
                const pavement = outdoor ? Math.max(0, Math.min(1, (y - 640) / 135)) : 0;
                return { frost: frostRow(key, y, active), shift, pavement };
            });
            for (let i = 0; i < rgb.length; i += 4) {
                const x = (i / 4) % w, y = Math.floor(i / 4 / w);
                const row = rows[y];
                let opacity = 255 * row.frost(x * scale + row.shift);
                if (key === 'bg_chapel') {
                    // Тёплый свет мастерской доходит до механизмов и пола под подиумом.
                    const distance = ((x * scale - 1095) / 515) ** 2 + ((y * GAME_HEIGHT / h - 790) / 325) ** 2;
                    opacity *= Math.min(1, distance * 0.85);
                }
                if (!opacity) {
                    rgb[i + 3] = 0;
                    continue;
                }
                if (outdoor) {
                    // Лунный свет сохраняет цвет хвои, игрушек и камня даже до включения огней.
                    const dx = Math.abs(x * scale - (close ? 788 : 2497));
                    const height = y * GAME_HEIGHT / h;
                    const tree = Math.min(((height - (close ? 200 : 90)) * .58 - dx) / 40, (765 - height) / 45);
                    opacity *= 1 - .18 * Math.max(0, Math.min(1, tree));
                    // Свет из переулка ложится на мостовую между фонарями.
                    if (!close && x * scale < 515) {
                        const arch = Math.min((515 - x * scale) / 140, (height - 345) / 140, (960 - height) / 230);
                        opacity *= 1 - .55 * Math.max(0, Math.min(1, arch));
                    }
                    // Позолота букв на арке и циферблат остаются различимы под инеем.
                    if (!close && x * scale > 770 && x * scale < 950 && height > 480 && height < 650) {
                        const offset = x * scale - 863;
                        const arch = Math.min(78 - Math.abs(offset), 28 - Math.abs(height - 518 - offset * offset / 190));
                        const clock = 37 - Math.sqrt(offset * offset + (height - 606) ** 2);
                        opacity *= 1 - .62 * Math.max(0, Math.min(1, Math.max(arch, clock) / 12));
                    }
                    if (y < h * 0.38 && rgb[i + 2] > rgb[i]) {
                        const blue = Math.min(1, (rgb[i + 2] - rgb[i]) / 95);
                        opacity *= 1 - blue * Math.min(1, (0.38 - y / h) * 6);
                    }
                }
                moonlight(rgb, i, row.pavement);
                rgb[i + 3] = opacity;
            }
            ctx.putImageData(pixels, 0, 0);
            canvas.refresh();
            layer = scene.add.image(0, 0, id).setOrigin(0, 0).setDepth(-0.8).setDisplaySize(width, GAME_HEIGHT);
        }
        if (previous) {
            const id = previous.texture.key;
            scene.tweens.add({ targets: previous, alpha: 0, delay, duration: reduced ? 0 : 1550, ease: 'Sine.easeInOut', onComplete: () => {
                previous.destroy();
                if (keys.delete(id)) scene.textures.remove(id);
            } });
        }
    }
    function sync() {
        render(has);
        for (const [image, x] of foreground) {
            if (frostAt(key, x, has, 900)) continue;
            foreground.delete(image);
            if (reduced) image.clearTint();
            else scene.tweens.addCounter({
                from: 1, to: 0, duration: 1550, ease: 'Sine.easeInOut',
                onUpdate: tween => {
                    const t = tween.getValue() ?? 0;
                    image.setTint(0xffffff - (Math.round(122 * t) << 16) - (Math.round(96 * t) << 8) - Math.round(28 * t));
                },
                onComplete: () => image.clearTint(),
            });
        }
    }
    // Сначала показываем остывший фасад, затем свет из окон после выхода из здания.
    const fresh = key === 'bg_square' ? newlyLitDistricts(has) : [];
    if (fresh.length && !reduced) render(flag => has(flag) && !fresh.some(([lit]) => lit === flag));
    render(has, reduced ? 0 : 450);
    for (const [, seen] of fresh) see(seen);
    return { sync, shadeForeground, destroy() {
        foreground.clear();
        for (const id of keys) scene.textures.remove(id);
        keys.clear();
    } };
}
