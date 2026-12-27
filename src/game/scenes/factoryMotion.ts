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
    /** Устья печей: середина пода, ширина и высота. */
    ovens: readonly [x: number, bottom: number, width: number, height: number][];
    /** Окно бака с глазурью: центр, радиус и уровень глазури. */
    vat: { x: number; y: number; radius: number; level: number };
    /** Стеклянные трубы от тестомеса к баку, куски между медными кольцами. */
    tubes: readonly (readonly (readonly [x: number, y: number])[])[];
    /** Куда складываются готовые коробки (подошва). */
    boxes: readonly [x: number, y: number];
}

const MACHINES: Partial<Record<string, Machines>> = {
    bg_factory_hall: {
        belt: { from: 1460, to: 2815, y: 752 },
        nozzleX: 2590,
        ovens: [[505, 612, 176, 140], [754, 612, 134, 140]],
        vat: { x: 2590, y: 411, radius: 166, level: 385 },
        tubes: [
            [[1498, 236], [1498, 204]],
            [[1498, 170], [1498, 150], [1504, 133], [1518, 119], [1540, 113], [1650, 113]],
            [[1692, 113], [1814, 113]],
            [[1856, 114], [2022, 115]],
            [[2064, 115], [2160, 115]],
            [[2202, 115], [2245, 116], [2270, 126], [2284, 144], [2288, 164]],
            [[2291, 194], [2296, 210], [2309, 223], [2332, 228]],
        ],
        boxes: [2965, 850],
    },
};

const BELT_SPEED = 90;          // px/с
const COOKIE_STEP = 100;        // px между пряниками
const COOKIE_SHAPES = 3;
const FADE_PX = 60;             // пряник появляется и пропадает у края ленты
const BELT_DEPTH = 847;         // перед лентой (845), перед вентилем и струёй глазури (846)
const TUBE_WIDTH = 27;
const DROP_STEP = 64;           // px между светлыми каплями в трубах
const DROP_SPEED = 130;
const GLAZE = 0xf6dcb4;
const GLAZE_LIGHT = 0xfff6e2;
const FIRE_FRAMES = [0, 1, 2, 1];
const COOKIES = 'prop_factory_cookies';
const BOXES = 'prop_factory_boxes';
const FIRE = 'prop_factory_oven_fire';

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

/** Точка на ломаной на расстоянии `distance` от начала; `null` — ломаная короче. */
export function pointOnPath(path: readonly (readonly [number, number])[], distance: number): [number, number] | null {
    let left = distance;
    for (let i = 1; i < path.length; i++) {
        const [ax, ay] = path[i - 1], [bx, by] = path[i];
        const length = Math.hypot(bx - ax, by - ay);
        if (left <= length) return [ax + (bx - ax) * left / length, ay + (by - ay) * left / length];
        left -= length;
    }
    return null;
}

/** Глазурь в баке и трубах. Рисуется один раз, движутся только капли. */
function drawGlaze(scene: Scene, { vat, tubes }: Machines) {
    const g = scene.add.graphics().setDepth(1);
    const half = Math.sqrt(vat.radius ** 2 - (vat.y - vat.level) ** 2);
    const start = Math.asin((vat.level - vat.y) / vat.radius);
    g.fillStyle(GLAZE, 0.92).beginPath();
    g.arc(vat.x, vat.y, vat.radius, start, Math.PI - start);
    g.closePath();
    g.fillPath();
    // Мягкое затемнение по глубине без двух резких полос на стекле.
    for (let angle = 0; angle < 1.4; angle += .08) {
        g.fillStyle(0xc48455, .038).beginPath();
        g.arc(vat.x, vat.y, vat.radius, angle, Math.PI - angle);
        g.closePath();
        g.fillPath();
    }
    g.lineStyle(9, 0xffffff, 0.55).beginPath();   // блик на стекле
    g.arc(vat.x, vat.y, vat.radius - 24, 2.45, 3);
    g.strokePath();
    g.fillStyle(GLAZE_LIGHT, 1).fillEllipse(vat.x, vat.level, half * 2, 30);
    for (const path of tubes) {
        g.lineStyle(TUBE_WIDTH, GLAZE, 1).beginPath();
        for (const [i, [x, y]] of path.entries()) {
            if (i) g.lineTo(x, y); else g.moveTo(x, y);
        }
        g.strokePath();
        g.fillStyle(GLAZE, 1);
        for (const [x, y] of path.slice(1, -1)) g.fillCircle(x, y, TUBE_WIDTH / 2);   // скругляет изломы
    }
    return g;
}

/** Работающий цех: отсвет бака, огонь в печах, лента с пряниками, готовые коробки. Всё держится на `FACTORY_VALVE_ON`. */
export function buildFactoryMotion(scene: Scene, map: LevelMap, has: (flag: FlagId) => boolean) {
    const place = MACHINES[map.background];
    if (!place) return;
    const { belt } = place;
    const vat = createContactShadow(scene, 0xfff0d0, place.vat.radius * 2).setPosition(place.vat.x, place.vat.y).setDepth(2).setBlendMode('ADD');
    const glaze = drawGlaze(scene, place);
    const drops = scene.add.graphics().setDepth(2);
    const flames = scene.textures.exists(FIRE)
        ? place.ovens.map(([x, bottom, width, height]) => scene.add.image(x, bottom, FIRE).setOrigin(0.5, 1).setDepth(1).setDisplaySize(width, height)) : [];
    const fires = place.ovens.map(([x, bottom, width]) => [
        createContactShadow(scene, 0xff7a22, width * 1.7, width * 1.2).setPosition(x, bottom - 50).setDepth(2).setBlendMode('ADD'),
        createContactShadow(scene, 0xffb050, width * 2, width * 0.6).setPosition(x, bottom + 160).setDepth(2).setBlendMode('ADD'),
    ]);
    const ribs = scene.add.graphics().setDepth(BELT_DEPTH - 1);
    const count = scene.textures.exists(COOKIES) ? Math.floor((belt.to - belt.from) / COOKIE_STEP) : 0;
    const cookies = Array.from({ length: count }, () => scene.add.image(0, belt.y, COOKIES).setOrigin(0.5, 1).setDepth(BELT_DEPTH));
    const cookieShadows = cookies.map(() => createContactShadow(scene, 0x42192a, 108, 19).setDepth(BELT_DEPTH - .25));
    const boxes = scene.textures.exists(BOXES)
        ? scene.add.image(place.boxes[0], place.boxes[1], BOXES).setOrigin(0.5, 1).setDepth(place.boxes[1]) : undefined;
    const boxShadow = boxes && createContactShadow(scene, 0x291832, boxes.displayWidth * 1.16, 52)
        .setPosition(...place.boxes).setDepth(boxes.depth - .5).setAlpha(.68);

    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let launched: Set<FactoryPart> | null = null;
    let seconds = 0;

    return {
        beginLaunch(): void { launched = new Set(); },
        launch(part: FactoryPart): void { launched?.add(part); },
        endLaunch(): void { launched = null; },
        /** Куда смотрит камера, пока включается часть. */
        focusX(part: FactoryPart): number {
            if (part === 'glaze') return place.vat.x;
            if (part === 'ovens') return place.ovens.reduce((sum, oven) => sum + oven[0], 0) / place.ovens.length;
            return part === 'belt' ? place.nozzleX : place.boxes[0];
        },
        update(delta: number): void {
            const on = visibleParts(has('FACTORY_VALVE_ON'), launched);
            if (!motion.matches) seconds += delta / 1000;
            vat.setVisible(on.has('glaze')).setAlpha(0.2 + 0.05 * Math.sin(seconds * 1.6));
            glaze.setVisible(on.has('glaze'));
            drops.setVisible(on.has('glaze'));
            if (drops.visible) {
                drops.clear().fillStyle(GLAZE_LIGHT, 0.9);
                for (const path of place.tubes) {
                    let point: [number, number] | null;
                    for (let d = seconds * DROP_SPEED % DROP_STEP; (point = pointOnPath(path, d)); d += DROP_STEP) drops.fillCircle(point[0], point[1], 7);
                }
            }
            for (const [i, flame] of flames.entries()) {
                flame.setVisible(on.has('ovens')).setFrame(FIRE_FRAMES[(Math.floor(seconds * 7) + i * 2) % FIRE_FRAMES.length]);
            }
            for (const [i, fire] of fires.entries()) {
                const flicker = 0.6 * Math.sin(seconds * 9 + i * 2) + 0.4 * Math.sin(seconds * 5.3 + i);
                fire[0].setVisible(on.has('ovens')).setAlpha(0.3 + 0.1 * flicker);
                fire[1].setVisible(on.has('ovens')).setAlpha(0.4 + 0.12 * flicker);
            }
            const moving = on.has('belt');
            ribs.setVisible(moving);
            if (moving) {
                ribs.clear().fillStyle(0x0d0a14, 0.45);
                for (let x = belt.from + (seconds * BELT_SPEED) % 40; x < belt.to; x += 40) ribs.fillRect(x, belt.y - 18, 5, 18);
            }
            for (const [i, cookie] of cookies.entries()) {
                cookie.setVisible(moving);
                cookieShadows[i].setVisible(moving);
                if (!moving) continue;
                const x = cookieX(seconds, i, count, belt.from, belt.to);
                cookie.setX(x).setFrame(cookieFrame(x, i, place.nozzleX))
                    .setAlpha(Math.min(1, (x - belt.from) / FADE_PX, (belt.to - x) / FADE_PX));
                cookieShadows[i].setPosition(x, belt.y - 2).setAlpha(.7 * cookie.alpha);
            }
            boxes?.setVisible(on.has('boxes'));
            boxShadow?.setVisible(on.has('boxes'));
        },
    };
}
