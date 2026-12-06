import type { GameObjects, Scene } from 'phaser';
import { isPlaceholder } from '../assets/placeholder';
import type { FlagId } from '../data/types';
import type { Vec2 } from '../nav/geometry';
import type { ShadowSighting, ShadowSpot } from '../systems/shadowSightings';

const PEEK_TEXTURE = 'm_shadow_peek';
const FEET_ORIGIN = 426 / 432;
const HIT_PADDING = 12;

interface Bounds { left: number; top: number; right: number; bottom: number }

export class ShadowEncounter {
    private elapsed = 0;
    private sprite: GameObjects.Sprite | null = null;
    private spot: ShadowSpot | null = null;
    private visibleBounds: Bounds | null = null;
    private ended = false;

    constructor(private readonly scene: Scene, private readonly sighting: ShadowSighting) {}

    update(delta: number, canShow: boolean): void {
        if (this.ended) return;
        if (!canShow) {
            this.sprite?.setVisible(false);
            return;
        }

        if (!this.spot) {
            const view = this.scene.cameras.main.worldView;
            const spot = this.sighting.spots.find(({ opening }) =>
                opening.left >= view.left + 20 && opening.right <= view.right - 20);
            if (!spot) return;
            this.elapsed += delta;
            if (this.elapsed < this.sighting.delay) return;

            if (!this.scene.textures.exists(PEEK_TEXTURE) || isPlaceholder(PEEK_TEXTURE)) {
                this.end();
                return;
            }
            this.spot = spot;
            this.sprite = this.scene.add.sprite(spot.fromX, spot.feet.y, PEEK_TEXTURE)
                .setOrigin(0.5, FEET_ORIGIN).setDepth(spot.feet.y).setName('shadow-sighting')
                .setAlpha(spot.opacity ?? 0.92);
            const scale = spot.height / this.sprite.height;
            // Mirror the transform so both renderers crop in the original texture's coordinates.
            this.sprite.setScale(spot.fromX > spot.feet.x ? -scale : scale, scale);
        } else {
            this.elapsed += delta;
        }

        const progress = (this.elapsed - this.sighting.delay) / this.sighting.duration;
        if (progress >= 1) {
            this.end();
            return;
        }

        const { feet, fromX, opening } = this.spot;
        const sprite = this.sprite!;

        // Peeking: lean out, hold the pose, then duck back into cover.
        const lean = Math.min(1, progress / 0.26, (1 - progress) / 0.22);
        const travel = lean * lean * (3 - 2 * lean);
        sprite.setX(fromX + (feet.x - fromX) * travel);

        const left = sprite.x - sprite.displayWidth * sprite.originX;
        const top = sprite.y - sprite.displayHeight * sprite.originY;
        const visible = {
            left: Math.max(left, opening.left),
            right: Math.min(left + sprite.displayWidth, opening.right),
            top,
            bottom: Math.min(top + sprite.displayHeight, opening.bottom ?? Infinity),
        };
        const width = visible.right - visible.left;
        const height = visible.bottom - visible.top;
        this.visibleBounds = width > 0 && height > 0 ? visible : null;
        sprite.setVisible(!!this.visibleBounds);
        if (this.visibleBounds) {
            const scale = Math.abs(sprite.scaleX);
            const offsetX = sprite.scaleX < 0 ? left + sprite.displayWidth - visible.right : visible.left - left;
            sprite.setCrop(offsetX / scale, 0, width / scale, height / scale);
        }
    }

    catchAt(point: Vec2): FlagId | undefined {
        const sprite = this.sprite;
        const bounds = this.visibleBounds;
        if (!sprite?.visible || sprite.alpha < 0.3 || !bounds) return;
        if (point.x < bounds.left || point.x >= bounds.right || point.y < bounds.top || point.y >= bounds.bottom) return;

        const left = sprite.x - sprite.displayWidth * sprite.originX;
        const top = sprite.y - sprite.displayHeight * sprite.originY;
        const hit = [point.x, point.x - HIT_PADDING, point.x + HIT_PADDING].some(x => {
            if (x < bounds.left || x >= bounds.right) return false;
            const column = Math.floor((x - left) / Math.abs(sprite.scaleX));
            const row = Math.floor((point.y - top) / sprite.scaleY);
            const textureX = sprite.scaleX < 0 ? sprite.width - 1 - column : column;
            return (sprite.texture.manager.getPixelAlpha(textureX, row, sprite.texture.key, sprite.frame.name) ?? 0) > 24;
        });
        if (!hit) return;

        this.end();
        return this.sighting.flag;
    }

    private end(): void {
        this.ended = true;
        this.sprite?.destroy();
        this.sprite = null;
    }
}
