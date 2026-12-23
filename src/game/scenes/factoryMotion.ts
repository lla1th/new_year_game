import type { Scene } from 'phaser';
import type { FlagId } from '../data/types';
import type { LevelMap } from '../map/parseTiledMap';
import { createContactShadow } from './characterGrounding';

/** Части цеха в том порядке, в каком их включает запуск. */
export type FactoryPart = 'glaze' | 'ovens' | 'belt' | 'boxes';
const PARTS: readonly FactoryPart[] = ['glaze', 'ovens', 'belt', 'boxes'];
const NONE: ReadonlySet<FactoryPart> = new Set();

/** Места машин на фоне цеха, в пикселях мира. */
interface Machines {
    belt: { from: number; to: number; y: number };
    /** Где струя глазури падает на ленту. */
    nozzleX: number;
    /** Устья печей: центр и ширина. */
    ovens: readonly [x: number, y: number, width: number][];
    /** Окно бака с глазурью: центр и размер отсвета. */
    vat: readonly [x: number, y: number, size: number];
    /** Куда складываются готовые коробки (подошва). */
    boxes: readonly [x: number, y: number];
}

const MACHINES: Partial<Record<string, Machines>> = {
    bg_factory_hall: {
        belt: { from: 1290, to: 2090, y: 604 },
        nozzleX: 1807,
        ovens: [[540, 535, 150], [764, 535, 130]],
        vat: [1790, 470, 300],
        boxes: [2170, 760],
    },
};

const BELT_SPEED = 90;          // px/с
const COOKIE_STEP = 100;        // px между пряниками
const COOKIE_SHAPES = 3;
const FADE_PX = 60;             // пряник появляется и пропадает у края ленты
const BELT_DEPTH = 700;         // за струёй глазури (701), перед баком
const COOKIES = 'prop_factory_cookies';
const BOXES = 'prop_factory_boxes';

/** `launched` — что уже включил запуск; `null` — запуска сейчас нет, всё решает вентиль. */
export function visibleParts(valveOn: boolean, launched: ReadonlySet<FactoryPart> | null): ReadonlySet<FactoryPart> {
    if (!valveOn) return NONE;
    return launched ?? new Set(PARTS);
}

export function cookieX(seconds: number, index: number, count: number, from: number, to: number): number {
    const length = to - from;
    return from + (seconds * BELT_SPEED + index * length / count) % length;
}

/** Лист 3×3: столбец — форма, второй ряд — испечённый, третий — в глазури. */
export function cookieFrame(x: number, index: number, nozzleX: number): number {
    return (x < nozzleX ? COOKIE_SHAPES : COOKIE_SHAPES * 2) + index % COOKIE_SHAPES;
}

/** Работающий цех: отсвет бака, огонь в печах, лента с пряниками, готовые коробки. Всё держится на `FACTORY_VALVE_ON`. */
export function buildFactoryMotion(scene: Scene, map: LevelMap, has: (flag: FlagId) => boolean) {
    const place = MACHINES[map.background];
    if (!place) return;
    const { belt } = place;
    const vat = createContactShadow(scene, 0xfff0d0, place.vat[2]).setPosition(place.vat[0], place.vat[1]).setDepth(1).setBlendMode('ADD');
    const fires = place.ovens.map(([x, y, width]) => [
        createContactShadow(scene, 0xff7a22, width * 1.5, width).setPosition(x, y).setDepth(1).setBlendMode('ADD'),
        createContactShadow(scene, 0xffd070, width * 0.8, width * 0.45).setPosition(x, y + width * 0.12).setDepth(1).setBlendMode('ADD'),
    ]);
    const ribs = scene.add.graphics().setDepth(BELT_DEPTH - 1);
    const count = scene.textures.exists(COOKIES) ? Math.floor((belt.to - belt.from) / COOKIE_STEP) : 0;
    const cookies = Array.from({ length: count }, () => scene.add.image(0, belt.y, COOKIES).setOrigin(0.5, 1).setDepth(BELT_DEPTH));
    const boxes = scene.textures.exists(BOXES)
        ? scene.add.image(place.boxes[0], place.boxes[1], BOXES).setOrigin(0.5, 1).setDepth(place.boxes[1]) : undefined;

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let launched: Set<FactoryPart> | null = null;
    let seconds = 0;

    return {
        beginLaunch(): void { launched = new Set(); },
        launch(part: FactoryPart): void { launched?.add(part); },
        endLaunch(): void { launched = null; },
        /** Куда смотрит камера, пока включается часть. */
        focusX(part: FactoryPart): number {
            if (part === 'glaze') return place.vat[0];
            if (part === 'ovens') return place.ovens.reduce((sum, oven) => sum + oven[0], 0) / place.ovens.length;
            return part === 'belt' ? belt.to : place.boxes[0];
        },
        update(delta: number): void {
            const on = visibleParts(has('FACTORY_VALVE_ON'), launched);
            if (!motion.matches) seconds += delta / 1000;
            vat.setVisible(on.has('glaze')).setAlpha(0.3 + 0.05 * Math.sin(seconds * 1.6));
            for (const [i, fire] of fires.entries()) {
                const flicker = 0.6 * Math.sin(seconds * 9 + i * 2) + 0.4 * Math.sin(seconds * 5.3 + i);
                fire[0].setVisible(on.has('ovens')).setAlpha(0.72 + 0.12 * flicker);
                fire[1].setVisible(on.has('ovens')).setAlpha(0.8 + 0.15 * flicker);
            }
            const moving = on.has('belt');
            ribs.setVisible(moving);
            if (moving) {
                ribs.clear().fillStyle(0x0d0a14, 0.45);
                for (let x = belt.from + (seconds * BELT_SPEED) % 40; x < belt.to; x += 40) ribs.fillRect(x, belt.y - 5, 5, 9);
            }
            for (const [i, cookie] of cookies.entries()) {
                cookie.setVisible(moving);
                if (!moving) continue;
                const x = cookieX(seconds, i, count, belt.from, belt.to);
                cookie.setX(x).setFrame(cookieFrame(x, i, place.nozzleX))
                    .setAlpha(Math.min(1, (x - belt.from) / FADE_PX, (belt.to - x) / FADE_PX));
            }
            boxes?.setVisible(on.has('boxes'));
        },
    };
}
