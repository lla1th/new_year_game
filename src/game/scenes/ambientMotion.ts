import type { Scene } from 'phaser';
import { GAME_HEIGHT, type FlagId } from '../data/types';
import type { LevelMap } from '../map/parseTiledMap';
import { createContactShadow } from './characterGrounding';
import { locationThawed } from './townLights';

type Glow = [x: number, y: number, size: number, flag?: FlagId];
type Plume = {
    x: number; y: number; drift: number; rise: number; size: number;
    color: number; alpha: number; flag?: FlagId;
    /** Дым колечками вместо клубов. */
    rings?: boolean;
};

// World coordinates of painted lamps and bulbs, including the full width of panoramas.
const WARM_LIGHTS: Partial<Record<string, Glow[]>> = {
    bg_apartment: [[446, 428, 142], [617, 337, 66], [734, 348, 60], [829, 342, 62]],
    bg_apartment_party: [[446, 428, 142], [617, 337, 66], [734, 348, 60], [829, 342, 62]],
    bg_street_home: [[98, 440, 145], [263, 398, 210], [685, 521, 180], [1745, 561, 106]],
    bg_square: [[103, 484, 100], [426, 484, 100], [1350, 540, 130, 'FACTORY_VALVE_ON'], [1762, 507, 154, 'EXPRESS_SOLVED'],
        [2497, 111, 170, 'SQUARE_STAR_LIT'], [4470, 470, 145, 'FAIR_LIT'],
        [862, 606, 100, 'SQUARE_BAR_COASTER']],
    bg_square_tree: [[307, 365, 154, 'EXPRESS_SOLVED'], [1066, 496, 68, 'SQUARE_STAR_LIT'],
        [1316, 408, 120, 'FAIR_LIT'], [788, 277, 170, 'SQUARE_STAR_LIT']],
    bg_square_sleigh: [[563, 317, 148, 'FACTORY_VALVE_ON'], [1220, 458, 105, 'FACTORY_VALVE_ON'], [1765, 479, 188, 'FACTORY_VALVE_ON']],
    bg_square_gate: [[349, 458, 185, 'GATES_OPEN'], [1218, 478, 114, 'GATES_OPEN'], [1470, 509, 68, 'GATES_OPEN']],
    // Бар: фонари, лампы, свечи и камин.
    bg_bar: [[194, 284, 150], [597, 284, 150], [1259, 172, 210], [1829, 172, 210], [2749, 300, 150],
        [317, 564, 90], [563, 532, 90], [2600, 532, 90], [2288, 628, 330], [2288, 850, 420]],
    bg_fair_entrance: [[723, 307, 87, 'FAIR_LIT'], [876, 350, 82, 'FAIR_LIT'], [1071, 352, 88, 'FAIR_LIT'],
        [1278, 353, 86, 'FAIR_LIT'], [1430, 332, 84, 'FAIR_LIT'], [1778, 338, 83, 'FAIR_LIT'],
        [1894, 346, 74, 'FAIR_LIT'], [1981, 412, 80, 'FAIR_LIT'], [2120, 436, 86, 'FAIR_LIT'],
        [2268, 430, 80, 'FAIR_LIT'], [2391, 411, 74, 'FAIR_LIT']],
    // Лампа сарая, фонари на столбиках ограды, рампа сцены.
    bg_fair_backyard: [[107, 464, 350, 'FAIR_LIT'], [1219, 700, 150, 'FAIR_LIT'], [1891, 700, 150, 'FAIR_LIT'], [2580, 700, 150, 'FAIR_LIT'],
        [2042, 677, 84, 'FAIR_LIT'], [2215, 677, 84, 'FAIR_LIT'], [2397, 677, 84, 'FAIR_LIT']],
    bg_factory_hall: [[54, 312, 150], [966, 214, 150], [1008, 528, 120], [3288, 208, 155]],
    bg_factory_yard: [[681, 602, 130], [1320, 598, 130], [445, 600, 270, 'FACTORY_VALVE_ON'], [1566, 600, 270, 'FACTORY_VALVE_ON'],
        [853, 282, 120, 'FACTORY_VALVE_ON'], [1004, 254, 150, 'FACTORY_VALVE_ON'], [1156, 282, 120, 'FACTORY_VALVE_ON'],
        [1000, 700, 420, 'FACTORY_VALVE_ON']],
    bg_factory_storage: [[1368, 179, 215]],
    bg_chapel: [[394, 440, 178], [1608, 241, 150], [1095, 800, 480]],
    bg_tower_mechanism: [[256, 270, 165], [1704, 307, 168], [1196, 336, 490, 'MIDNIGHT']],
    bg_station: [[196, 309, 144, 'STATION_TURNSTILE_OPEN'], [1171, 475, 105, 'EXPRESS_SOLVED'], [1710, 311, 100, 'EXPRESS_SOLVED'], [2220, 325, 117, 'EXPRESS_SOLVED'], [2630, 336, 117, 'EXPRESS_SOLVED']],
    bg_forest: [[86, 484, 100]],
    bg_cave: [[1020, 641, 266, 'CAVE_DONE']],
};

const PLUMES: Partial<Record<string, Plume[]>> = {
    bg_apartment_party: [{ x: 1014, y: 596, drift: 22, rise: 95, size: 40, color: 0xffe6bc, alpha: 0.28 }],
    bg_street_home: [{ x: 741, y: 117, drift: 184, rise: 92, size: 76, color: 0xb2c6e8, alpha: 0.35, flag: 'MIDNIGHT' }],
    bg_fair_entrance: [{ x: 565, y: 653, drift: 28, rise: 114, size: 43, color: 0xffe5ba, alpha: 0.34, flag: 'FAIR_LIT' }],
    bg_factory_hall: [{ x: 2610, y: 690, drift: 60, rise: 120, size: 55, color: 0xffe6c6, alpha: 0.34, flag: 'FACTORY_VALVE_ON' }],
    bg_factory_yard: [
        { x: 580, y: 58, drift: 210, rise: 42, size: 60, color: 0xdfe6f6, alpha: 0.75, flag: 'FACTORY_VALVE_ON', rings: true },
        { x: 1427, y: 46, drift: 210, rise: 34, size: 60, color: 0xdfe6f6, alpha: 0.75, flag: 'FACTORY_VALVE_ON', rings: true },
    ],
    bg_factory_storage: [{ x: 562, y: 738, drift: 272, rise: 15, size: 93, color: 0xbdddfb, alpha: 0.24 }],
    bg_station: [{ x: 826, y: 263, drift: 355, rise: 153, size: 121, color: 0xcfdefa, alpha: 0.43, flag: 'STATION_TURNSTILE_OPEN' }],
    bg_forest: [{ x: 130, y: 832, drift: 1490, rise: 45, size: 157, color: 0xa2c8fc, alpha: 0.21 }],
    bg_cave: [{ x: 55, y: 672, drift: 500, rise: 22, size: 114, color: 0xacd3fc, alpha: 0.23 }],
};

function glow(scene: Scene, [x, y, size, flag]: Glow, index: number, behindFrost: boolean) {
    const halo = createContactShadow(scene, 0xffb258, size).setPosition(x, y).setDepth(behindFrost && flag !== 'SQUARE_BAR_COASTER' ? -0.9 : 1).setBlendMode('ADD');
    return (seconds: number, has: (flag: FlagId) => boolean, reduced: boolean) => {
        halo.setVisible(!flag || has(flag) || has('MIDNIGHT'));
        if (!halo.visible) return;
        const flicker = 0.55 * Math.sin(seconds * 3.2 + index * 2.4) + 0.45 * Math.sin(seconds * 1.7 + index);
        halo.setAlpha(reduced ? 0.25 : 0.25 + 0.17 * flicker);
    };
}

function plume(scene: Scene, source: Plume) {
    const puffs = Array.from({ length: 5 }, () => createContactShadow(scene, source.color)
        .setDepth(4));
    const period = Math.abs(source.drift) > 400 ? 14 : 4.8;
    return (seconds: number, has: (flag: FlagId) => boolean, reduced: boolean) => {
        const enabled = !reduced && (!source.flag || has(source.flag));
        for (const [index, puff] of puffs.entries()) {
            puff.setVisible(enabled);
            if (!enabled) continue;
            const t = (seconds / period + index / puffs.length) % 1;
            const size = source.size * (0.32 + t * 1.1);
            puff.setPosition(source.x + source.drift * t + Math.sin(t * 11 + index) * 12 * t, source.y - source.rise * t)
                .setDisplaySize(size * (source.rise < 50 ? 3.4 : 1.35), size)
                .setAlpha(source.alpha * Math.sin(Math.PI * t) * (1 - 0.48 * t));
        }
    };
}

function smokeRings(scene: Scene, source: Plume) {
    const rings = scene.add.graphics().setDepth(4);
    const count = 4, period = 7;
    return (seconds: number, has: (flag: FlagId) => boolean, reduced: boolean) => {
        rings.setVisible(!reduced && (!source.flag || has(source.flag)));
        if (!rings.visible) return;
        rings.clear();
        for (let i = 0; i < count; i++) {
            const t = (seconds / period + i / count) % 1;
            const width = source.size * (0.5 + t * 1.1);
            const alpha = source.alpha * Math.min(1, t * 8, (1 - t) * 2.2);
            const x = source.x + source.drift * t * t, y = source.y - source.rise * t;
            // Пар рассеивается от плотной сердцевины к краям кольца.
            for (const [thickness, opacity] of [[21, .11], [14, .23], [8, .42], [4, .45]] as const) {
                rings.lineStyle(thickness * (1 - .35 * t), source.color, alpha * opacity)
                    .strokeEllipse(x, y, width, width * .42);
            }
        }
    };
}

function driftingSnow(scene: Scene, width: number) {
    // Two world-space layers pass behind and in front of the actors at distinct speeds.
    const layers = [scene.add.graphics().setDepth(3), scene.add.graphics().setDepth(GAME_HEIGHT + 1)];
    for (const layer of layers) layer.setVisible(false);
    let lastFrame = -1;
    return (seconds: number, active: boolean) => {
        const frame = active ? Math.floor(seconds * 30) : -1;
        if (frame === lastFrame) return;
        lastFrame = frame;
        for (const [layer, snow] of layers.entries()) {
            snow.setVisible(active);
            if (!active) continue;
            snow.clear();
            snow.fillStyle(0xd7efff, layer ? 0.52 : 0.39);
            const speed = layer ? 57 : 24;
            for (let i = 1; i <= width / (layer ? 112 : 56); i++) {
                const x = (i * 733 + seconds * speed + Math.sin(seconds * 0.9 + i) * 20 + width) % width;
                const y = (i * i * 31 + i * 197 + seconds * speed * (0.65 + (i % 5) * 0.14)) % GAME_HEIGHT;
                snow.fillCircle(x, y, layer ? 2.3 + i % 3 : 1.3 + i % 3 * 0.48);
            }
        }
    };
}

function chapelClock(scene: Scene) {
    const hand = (length: number, width: number) => scene.add.graphics().setPosition(1127, 309).setDepth(-0.7)
        .fillStyle(0x291824).fillTriangle(-width, 0, width, 0, 0, -length)
        .fillStyle(0x855437).fillTriangle(0, -9, width * 0.65, -9, 0, -length + 9);
    const hour = hand(104, 10);
    const minute = hand(166, 7);
    scene.add.graphics().setDepth(-0.7).fillStyle(0x251625).fillCircle(1127, 309, 13)
        .fillStyle(0xb8753d).fillCircle(1127, 309, 6);

    // Вырезаем колёса из того же фона, учитывая разрешение мобильной текстуры.
    const base = scene.textures.get('bg_chapel').getSourceImage();
    const wheel = (x: number, y: number, radius: number) => {
        const key = `chapel-wheel-${x}-${y}`;
        if (!scene.textures.exists(key)) {
            if (!(base instanceof HTMLImageElement || base instanceof HTMLCanvasElement || base instanceof ImageBitmap)) return;
            const texture = scene.textures.createCanvas(key, radius * 2, radius * 2);
            if (!texture) return;
            const ctx = texture.getContext();
            ctx.beginPath();
            ctx.arc(radius, radius, radius, 0, Math.PI * 2);
            ctx.clip();
            ctx.drawImage(base, radius - x, radius - y, 1920, GAME_HEIGHT);
            texture.refresh();
        }
        return scene.add.image(x, y, key).setDepth(-0.7);
    };
    const drive = wheel(835, 648, 55);
    const upper = wheel(896, 602, 21);
    const lower = wheel(896, 693, 21);
    return (seconds: number, midnight: boolean) => {
        hour.rotation = midnight ? 0 : -Math.PI / 360;
        minute.rotation = midnight ? 0 : -Math.PI / 30;
        if (drive) drive.rotation = seconds * 0.12;
        if (upper) upper.rotation = -seconds * 0.32;
        if (lower) lower.rotation = -seconds * 0.32;
    };
}

export function buildAmbientMotion(scene: Scene, map: LevelMap, has: (flag: FlagId) => boolean) {
    const clock = map.background === 'bg_chapel' ? chapelClock(scene) : undefined;
    const lights = (WARM_LIGHTS[map.background] ?? []).map((spec, index) => glow(scene, spec, index, !map.background.startsWith('bg_fair_')));
    const plumes = (PLUMES[map.background] ?? []).map(spec => spec.rings ? smokeRings(scene, spec) : plume(scene, spec));
    const snow = map.footsteps === 'snow' || map.background === 'bg_station'
        ? driftingSnow(scene, map.widthPx) : undefined;
    if (!lights.length && !plumes.length && !snow) return;
    let seconds = 0;
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    return (delta: number) => {
        const reduced = preference.matches;
        if (!reduced) seconds += delta / 1000;
        clock?.(seconds, has('MIDNIGHT'));
        for (const update of lights) update(seconds, has, reduced);
        for (const update of plumes) update(seconds, has, reduced);
        snow?.(seconds, !reduced && locationThawed(map.background, has));
    };
}
