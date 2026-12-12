import { TintModes, type GameObjects, type Scene } from 'phaser';
import { isPlaceholder } from '../assets/placeholder';
import type { FlagId } from '../data/types';
import type { Vec2 } from '../nav/geometry';
import { SHADOW_HEIGHT, SHADOW_WINDOW_MS, type ShadowSighting, type ShadowSpot } from '../systems/shadowSightings';

const PEEK_TEXTURE = 'm_shadow_peek';
const FEET_ORIGIN = 426 / 432;
/** Выглянуть и спрятаться — внутри окна `SHADOW_WINDOW_MS`, остальное время он стоит неподвижно. */
const LEAN_MS = 650;
/** Клик рядом с фигурой тоже считается: ловить надо на скорость, а не на точность. */
const HIT_PADDING = 28;
/** Холодный контур, чтобы тёмный силуэт читался и на тёмном фоне: копии-заливки со сдвигом под фигурой. */
const RIM_COLOR = 0xcfe0ff;
const RIM_ALPHA = 0.5;
const RIM_OFFSETS: readonly Vec2[] = [{ x: -4, y: 0 }, { x: 4, y: 0 }, { x: 0, y: -4 }, { x: 0, y: 3 }];
/** В листе силуэт полупрозрачный (α 0.8); вторая копия под ним делает его плотным, чтобы контур не просвечивал. */
const BODY_LAYERS = 2;

interface Bounds { left: number; top: number; right: number; bottom: number }

/** «Призрак М.»: выглядывает из-за укрытия во весь рост на `SHADOW_WINDOW_MS`, клик по нему — пойман. */
export class ShadowEncounter {
    private elapsed = 0;
    private sprite: GameObjects.Sprite | null = null;
    /** Контур и подложка тела — копии главного спрайта. */
    private rim: GameObjects.Sprite[] = [];
    private spot: ShadowSpot | null = null;
    private visibleBounds: Bounds | null = null;
    private ended = false;

    constructor (
        private readonly scene: Scene,
        private readonly sighting: ShadowSighting,
        /** Масштаб глубины экрана в точке (как у Ксюши). */
        private readonly scaleAt: (p: Vec2) => number,
    ) {}

    /** `canShow = false` (реплика, ролик, Блокнот) — прячется, и таймер стоит: 10 секунд считаются только в игре. */
    update (delta: number, canShow: boolean): void {
        if (this.ended) return;
        if (!canShow) {
            this.sprite?.setVisible(false);
            for (const rim of this.rim) rim.setVisible(false);
            return;
        }

        if (!this.spot) {
            const view = this.scene.cameras.main.worldView;
            const spot = this.sighting.spots.find(({ feet, cover }) =>
                Math.min(feet.x, cover) >= view.left + 40 && Math.max(feet.x, cover) <= view.right - 40);
            if (!spot) return;
            this.elapsed += delta;
            if (this.elapsed < this.sighting.delay) return;

            if (!this.scene.textures.exists(PEEK_TEXTURE) || isPlaceholder(PEEK_TEXTURE)) {
                this.end();
                return;
            }
            this.spot = spot;
            this.elapsed = 0;
            const scale = SHADOW_HEIGHT * this.scaleAt(spot.feet) / this.scene.textures.getFrame(PEEK_TEXTURE).height;
            // Лист смотрит вправо; выходит влево — зеркалим.
            const scaleX = spot.fromX > spot.feet.x ? -scale : scale;
            const make = () => this.scene.add.sprite(spot.fromX, spot.feet.y, PEEK_TEXTURE)
                .setOrigin(0.5, FEET_ORIGIN).setScale(scaleX, scale).setName('shadow-sighting');
            this.rim = RIM_OFFSETS.map(() => make().setDepth(spot.feet.y - 0.01).setAlpha(RIM_ALPHA)
                .setTint(RIM_COLOR).setTintMode(TintModes.FILL));
            for (let i = 1; i < BODY_LAYERS; i++) this.rim.push(make().setDepth(spot.feet.y - 0.005));
            this.sprite = make().setDepth(spot.feet.y).setAlpha(spot.opacity ?? 1);
        } else {
            this.elapsed += delta;
        }

        if (this.elapsed >= SHADOW_WINDOW_MS) {
            this.end();
            return;
        }

        const { feet, fromX } = this.spot;

        // Выглянул, стоит, спрятался.
        const lean = Math.min(1, this.elapsed / LEAN_MS, (SHADOW_WINDOW_MS - this.elapsed) / LEAN_MS);
        const travel = lean * lean * (3 - 2 * lean);
        const x = fromX + (feet.x - fromX) * travel;
        this.visibleBounds = this.place(this.sprite!, x, feet.y);
        this.rim.forEach((copy, i) => this.place(copy, x + (RIM_OFFSETS[i]?.x ?? 0), feet.y + (RIM_OFFSETS[i]?.y ?? 0)));
    }

    /** Ставит копию фигуры и обрезает всё, что за краем укрытия. Возвращает видимый прямоугольник. */
    private place (sprite: GameObjects.Sprite, x: number, y: number): Bounds | null {
        const { feet, fromX, cover, bottom } = this.spot!;
        sprite.setPosition(x, y);
        const left = x - sprite.displayWidth * sprite.originX;
        const top = y - sprite.displayHeight * sprite.originY;
        const right = left + sprite.displayWidth;
        const fromRight = fromX > feet.x;
        const visible = {
            left: fromRight ? left : Math.max(left, cover),
            right: fromRight ? Math.min(right, cover) : right,
            top,
            bottom: Math.min(top + sprite.displayHeight, bottom ?? Infinity),
        };
        const width = visible.right - visible.left;
        const height = visible.bottom - visible.top;
        const shown = width > 0 && height > 0;
        sprite.setVisible(shown);
        if (!shown) return null;
        const scale = Math.abs(sprite.scaleX);
        const offsetX = sprite.scaleX < 0 ? right - visible.right : visible.left - left;
        sprite.setCrop(offsetX / scale, 0, width / scale, height / scale);
        return visible;
    }

    catchAt (point: Vec2): FlagId | undefined {
        const sprite = this.sprite;
        const b = this.visibleBounds;
        if (!sprite?.visible || !b) return;
        if (point.x < b.left - HIT_PADDING || point.x >= b.right + HIT_PADDING
            || point.y < b.top - HIT_PADDING || point.y >= b.bottom + HIT_PADDING) return;
        this.end();
        return this.sighting.flag;
    }

    private end (): void {
        this.ended = true;
        this.sprite?.destroy();
        this.sprite = null;
        for (const rim of this.rim) rim.destroy();
        this.rim = [];
        this.visibleBounds = null;
    }
}
