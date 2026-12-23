import type { Scene } from 'phaser';
import { isPlaceholder } from '../assets/placeholder';
import type { FlagId } from '../data/types';
import type { LevelMap } from '../map/parseTiledMap';

/** Вырезка с горящими огнями поверх тёмного фона площади; `seen` — это загорание игрок уже видел. */
export interface SquareLight { key: string; x: number; y: number; when: FlagId; seen: FlagId }

/** Левый верхний угол вырезок печатает `tools/assets/make_square.py`. */
const LIGHTS: readonly SquareLight[] = [
    { key: 'prop_square_fair_lit', x: 3850, y: 420, when: 'FAIR_LIT', seen: 'SQUARE_SEEN_FAIR' },
    { key: 'prop_square_garland_left_lit', x: 1631, y: 273, when: 'FAIR_LIT', seen: 'SQUARE_SEEN_FAIR' },
    { key: 'prop_square_garland_right_lit', x: 3774, y: 249, when: 'FAIR_LIT', seen: 'SQUARE_SEEN_FAIR' },
    { key: 'prop_square_factory_lit', x: 740, y: 217, when: 'FACTORY_VALVE_ON', seen: 'SQUARE_SEEN_FACTORY' },
];
const WAIT_MS = 900;            // шторка успевает открыться
const GLOW_MS = 1800;
const LIGHT_DEPTH = 1;

/** Что горит сейчас. После полуночи всё уже нарисовано на полуночном фоне. */
export function lightsUp(has: (flag: FlagId) => boolean): SquareLight[] {
    return has('MIDNIGHT') ? [] : LIGHTS.filter(light => has(light.when));
}

/** Яркость загорания: темнота, две короткие вспышки, ровный свет. */
export function glowAlpha(ms: number): number {
    const t = (ms - WAIT_MS) / GLOW_MS;
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    if (t < 0.12) return 0.7;
    if (t < 0.2) return 0.15;
    if (t < 0.32) return 0.85;
    if (t < 0.38) return 0.35;
    return 0.35 + 0.65 * (t - 0.38) / 0.62;
}

/** Огни города на площади: при первом возвращении загораются на глазах, потом просто горят. */
export function buildSquareMotion(scene: Scene, map: LevelMap, has: (flag: FlagId) => boolean, see: (flag: FlagId) => void) {
    if (map.background !== 'bg_square') return;
    const lights = LIGHTS.filter(({ key }) => scene.textures.exists(key) && !isPlaceholder(key))
        .map(light => ({ light, image: scene.add.image(light.x, light.y, light.key).setOrigin(0, 0).setDepth(LIGHT_DEPTH), fresh: !has(light.seen) }));
    if (!lights.length) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)');
    let ms = 0;
    return {
        update(delta: number): void {
            ms += delta;
            const up = new Set(lightsUp(has));
            for (const { light, image, fresh } of lights) {
                const alpha = fresh && !still.matches ? glowAlpha(ms) : 1;
                image.setVisible(up.has(light)).setAlpha(alpha);
                if (up.has(light) && alpha === 1 && !has(light.seen)) see(light.seen);
            }
        },
    };
}
