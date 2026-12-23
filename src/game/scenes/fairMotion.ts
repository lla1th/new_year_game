import type { Scene } from 'phaser';
import { isPlaceholder } from '../assets/placeholder';
import type { FlagId } from '../data/types';
import type { LevelMap } from '../map/parseTiledMap';

/** Круг карусели на фоне `bg_fair_entrance_lit`, в пикселях мира. */
export const CAROUSEL = { x: 2148, y: 682, rx: 205, ry: 14 } as const;
const HORSES = 6;
const SKINS = 4;
const TURN_MS = 16_000;
const SPIN_UP_MS = 3000;
const HORSE_HEIGHT = 245;       // лошадка с шестом: от помоста до бахромы
const RIDE_HEIGHT = 204;        // у всадников шест обрезан у копыт
const BOB = 7;
const BACK_DEPTH = 1, COLUMN_DEPTH = 2, FRONT_DEPTH = 3, CANOPY_DEPTH = 4;
const HORSE = 'prop_carousel_horses';
const RIDE = 'ksyusha_carousel_ride';
/** Вырезки из фона и их левый верхний угол (`tools/assets/import_fair.py`). */
const COLUMN = 'prop_carousel_column';
const CANOPY = 'fg_carousel_canopy';
const COVERS = [[COLUMN, 2067, 500, COLUMN_DEPTH], [CANOPY, 1884, 420, CANOPY_DEPTH]] as const;

/** Место лошадки: `turn` — сколько оборотов сделала карусель. Нулевая при `turn = 0` стоит прямо перед нами. */
export function horseAt(turn: number, index: number, count: number) {
    const angle = (turn + index / count) * Math.PI * 2;
    const near = Math.cos(angle);
    const scale = 0.86 + 0.14 * near;
    return {
        x: CAROUSEL.x + CAROUSEL.rx * Math.sin(angle),
        y: CAROUSEL.y + CAROUSEL.ry * near,
        scale,
        /** Знак — куда скачет; к краям круга лошадка поворачивается к нам грудью или хвостом и сужается. */
        scaleX: (near < 0 ? -1 : 1) * (0.54 + 0.46 * Math.abs(near)) * scale,
        front: near >= 0,
    };
}

/** Доля полного хода: разгон три секунды, без света — стоит. */
export function nextSpeed(speed: number, on: boolean, delta: number): number {
    return on ? Math.min(1, speed + delta / SPIN_UP_MS) : 0;
}

/** Карусель ярмарки: крутится, пока горит свет. */
export function buildFairMotion(scene: Scene, map: LevelMap, has: (flag: FlagId) => boolean) {
    const ready = (key: string) => scene.textures.exists(key) && !isPlaceholder(key);
    if (map.background !== 'bg_fair_entrance' || ![HORSE, COLUMN, CANOPY].every(ready)) return;
    const horses = Array.from({ length: HORSES }, (_, i) => scene.add.image(0, 0, HORSE, i % SKINS).setOrigin(0.5, 1));
    const cover = COVERS.map(([key, x, y, depth]) => scene.add.image(x, y, key).setOrigin(0, 0).setDepth(depth));
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    // Экран открыт уже со светом (сохранение, возврат) — карусель сразу на полном ходу.
    let speed = has('FAIR_LIT') ? 1 : 0;
    let turn = 0;
    let ridden = -1;
    let rideSpeed = 1;

    return {
        /** Ксюша со шпицем на ближней лошадке: слева, чтобы сначала проехали перед нами. */
        ride(on: boolean, duration = 0): void {
            if (ridden >= 0) horses[ridden].setTexture(HORSE, ridden % SKINS);
            ridden = -1;
            rideSpeed = 1;
            if (!on || !ready(RIDE)) return;
            // За две реплики проезжаем перед колонной, с запасом на половину шага между лошадками.
            const arc = 0.22;
            const mount = (i: number) => Math.abs((turn + i / HORSES + (motion.matches ? 0 : arc / 2)) % 1 - 0.5);
            ridden = horses.reduce((best, _, i) => mount(i) > mount(best) ? i : best, 0);
            if (duration > 0) rideSpeed = arc * TURN_MS / duration;
            horses[ridden].setTexture(RIDE);
        },
        update(delta: number): void {
            const lit = has('FAIR_LIT');
            speed = nextSpeed(speed, lit, delta);
            if (!motion.matches) turn += speed * rideSpeed * delta / TURN_MS;
            const alpha = Math.min(1, speed * 5);   // проявляется вместе со светлым фоном
            for (const image of cover) image.setVisible(lit).setAlpha(alpha);
            for (const [i, horse] of horses.entries()) {
                const at = horseAt(turn, i, HORSES);
                const unit = (i === ridden ? RIDE_HEIGHT : HORSE_HEIGHT) / horse.frame.realHeight;
                horse.setVisible(lit).setAlpha(alpha)
                    .setPosition(at.x, at.y + BOB * Math.sin(turn * Math.PI * 8 + i * 2.1))
                    .setScale(unit * (i === ridden ? at.scale : at.scaleX), unit * at.scale)
                    .setTint(at.front ? 0xffffff : 0xb9a4ac)
                    .setDepth(i === ridden ? FRONT_DEPTH + 0.5 : at.front ? FRONT_DEPTH : BACK_DEPTH);
            }
        },
    };
}
