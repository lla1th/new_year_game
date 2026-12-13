import type { GameObjects, Scene } from 'phaser';
import { isPlaceholder } from '../assets/placeholder';
import type { FlagId } from '../data/types';
import { pointInPolygon, type Polygon, type Vec2 } from '../nav/geometry';
import { SHADOW_HEIGHT, SHADOW_WINDOW_MS, type ShadowSighting, type ShadowSpot } from '../systems/shadowSightings';
import { createContactShadow, type characterLighting } from './characterGrounding';

const PEEK_TEXTURE = 'm_shadow_peek';
/** Опора между подошвами в исходном кадре 288 × 432. */
const FEET_X = 96;
const FEET_ORIGIN_Y = 424 / SHADOW_HEIGHT;
/** Выглянуть и спрятаться — внутри окна `SHADOW_WINDOW_MS`, остальное время он стоит неподвижно. */
const LEAN_MS = 650;
const LEAN_DISTANCE = 48;
const HIT_PADDING = 20;

interface Bounds { left: number; top: number; right: number; bottom: number }

/** «Призрак М.»: выглядывает из-за укрытия, клик по нему — пойман. */
export class ShadowEncounter {
    private elapsed = 0;
    private sprite: GameObjects.Sprite | null = null;
    private groundShadow: GameObjects.Image | null = null;
    private openingMask: GameObjects.Graphics | null = null;
    private spot: ShadowSpot | null = null;
    private visibleBounds: Bounds | null = null;
    private ended = false;

    constructor (
        private readonly scene: Scene,
        private readonly sighting: ShadowSighting,
        /** Масштаб глубины экрана в точке (как у Ксюши). */
        private readonly scaleAt: (p: Vec2) => number,
        private readonly lighting: ReturnType<typeof characterLighting>,
    ) {}

    /** `canShow = false` (реплика, ролик, Блокнот) — прячется, и таймер стоит: 10 секунд считаются только в игре. */
    update (delta: number, canShow: boolean): void {
        if (this.ended) return;
        if (!canShow) {
            this.sprite?.setVisible(false);
            this.groundShadow?.setVisible(false);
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
            const { feet, cover } = spot;
            const scale = this.scaleAt(feet) * SHADOW_HEIGHT / this.scene.textures.getFrame(PEEK_TEXTURE).height;
            const scaleX = cover > feet.x ? -scale : scale;
            this.sprite = this.scene.add.sprite(feet.x, feet.y, PEEK_TEXTURE)
                .setOrigin(0.5, FEET_ORIGIN_Y).setScale(scaleX, scale)
                .setDepth(feet.y).setTint(this.lighting.tint).setName('shadow-sighting');
            this.groundShadow = createContactShadow(this.scene, this.lighting.shadow, 148 * scale, 25 * scale)
                .setDepth(feet.y - 0.5).setName('shadow-sighting-contact');
            if (spot.foreground) this.maskOpening(spot.foreground.opening, this.sprite, this.groundShadow);
        } else {
            this.elapsed += delta;
        }

        if (this.elapsed >= SHADOW_WINDOW_MS) {
            this.end();
            return;
        }

        const { feet, cover, foreground } = this.spot;
        const sprite = this.sprite!;
        const shadow = this.groundShadow!;

        const lean = Math.min(1, this.elapsed / LEAN_MS, (SHADOW_WINDOW_MS - this.elapsed) / LEAN_MS);
        const reveal = lean * lean * (3 - 2 * lean);
        const distance = foreground?.travel ?? LEAN_DISTANCE;
        const x = feet.x + Math.sign(cover - feet.x) * distance * sprite.scaleY * (1 - reveal);
        const centerX = x + (sprite.width * 0.5 - FEET_X) * sprite.scaleX;
        sprite.setAlpha(reveal).setPosition(centerX, feet.y);
        shadow.setAlpha(reveal * this.lighting.opacity * 0.65).setPosition(x, feet.y);
        this.visibleBounds = this.clipAtCover(sprite, this.spot, reveal);
        this.clipAtCover(shadow, this.spot, reveal);
    }

    private maskOpening (opening: Polygon, sprite: GameObjects.Sprite, shadow: GameObjects.Image): void {
        const graphics = this.scene.add.graphics().setVisible(false).fillStyle(0xffffff).beginPath();
        opening.forEach(({ x, y }, i) => i === 0 ? graphics.moveTo(x, y) : graphics.lineTo(x, y));
        graphics.closePath().fillPath();
        this.openingMask = graphics;
        for (const object of [sprite, shadow]) {
            object.enableFilters();
            if (object.filters) object.filters.external.addMask(graphics, false, this.scene.cameras.main);
            else object.setMask(graphics.createGeometryMask());
        }
    }

    private clipAtCover (sprite: GameObjects.Sprite | GameObjects.Image, spot: ShadowSpot, reveal: number): Bounds | null {
        const { feet, cover, foreground } = spot;
        const left = sprite.x - sprite.displayWidth * sprite.originX;
        const top = sprite.y - sprite.displayHeight * sprite.originY;
        const right = left + sprite.displayWidth;
        const coverRight = cover > feet.x;
        const visible = {
            left: foreground || coverRight ? left : Math.max(left, cover),
            right: foreground || !coverRight ? right : Math.min(right, cover),
            top,
            bottom: top + sprite.displayHeight,
        };
        const width = visible.right - visible.left;
        const shown = width > 0 && reveal > 0;
        sprite.setVisible(shown);
        if (!shown) return null;
        if (foreground) return visible;
        const scale = Math.abs(sprite.scaleX);
        const offsetX = sprite.scaleX < 0 ? right - visible.right : visible.left - left;
        sprite.setCrop(offsetX / scale, 0, width / scale, sprite.height);
        return visible;
    }

    catchAt (point: Vec2): FlagId | undefined {
        const sprite = this.sprite;
        const b = this.visibleBounds;
        if (!sprite?.visible || !b) return;
        const { feet, cover, foreground } = this.spot!;
        const covered = foreground ? !pointInPolygon(point, foreground.opening) : cover > feet.x ? point.x > cover : point.x < cover;
        if (covered
            || point.x < b.left - HIT_PADDING || point.x >= b.right + HIT_PADDING
            || point.y < b.top - HIT_PADDING || point.y >= b.bottom + HIT_PADDING) return;
        this.end();
        return this.sighting.flag;
    }

    private end (): void {
        this.ended = true;
        this.sprite?.clearMask(true);
        this.sprite?.destroy();
        this.sprite = null;
        this.groundShadow?.clearMask(true);
        this.groundShadow?.destroy();
        this.groundShadow = null;
        this.openingMask?.destroy();
        this.openingMask = null;
        this.visibleBounds = null;
    }
}
