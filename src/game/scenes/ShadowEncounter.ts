import type { GameObjects, Scene } from 'phaser';
import { isPlaceholder } from '../assets/placeholder';
import type { FlagId } from '../data/types';
import type { Vec2 } from '../nav/geometry';
import type { ShadowSighting, ShadowSpot } from '../systems/shadowSightings';

const TEXTURES = { walk: 'm_shadow_walk', peek: 'm_shadow_peek', watch: 'm_shadow' } as const;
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
            this.sprite?.setVisible(false).anims.pause();
            return;
        }

        if (!this.spot) {
            const view = this.scene.cameras.main.worldView;
            const spot = this.sighting.spots.find(({ opening }) =>
                opening.left >= view.left + 20 && opening.right <= view.right - 20);
            if (!spot) return;
            this.elapsed += delta;
            if (this.elapsed < this.sighting.delay) return;

            const texture = TEXTURES[spot.pose];
            if (!this.scene.textures.exists(texture) || isPlaceholder(texture)) {
                this.end();
                return;
            }
            this.spot = spot;
            this.sprite = this.scene.add.sprite(spot.fromX, spot.feet.y, texture, spot.pose === 'walk' ? 0 : undefined)
                .setOrigin(0.5, FEET_ORIGIN).setDepth(spot.feet.y).setName('shadow-sighting');
            this.sprite.setScale(spot.height / this.sprite.height).setFlipX(spot.fromX > spot.feet.x);
            if (spot.pose === 'walk') this.sprite.play('m_shadow_walk_loop');
        } else {
            this.elapsed += delta;
        }

        const progress = (this.elapsed - this.sighting.delay) / this.sighting.duration;
        if (progress >= 1) {
            this.end();
            return;
        }

        const { pose, feet, fromX, opening, opacity = 0.92 } = this.spot;
        const sprite = this.sprite!;
        if (sprite.anims.isPaused) sprite.anims.resume();

        // Peeking: lean out, hold the pose, then duck back into cover.
        const lean = Math.min(1, progress / 0.26, (1 - progress) / 0.22);
        const travel = pose === 'walk' ? progress : lean * lean * (3 - 2 * lean);
        sprite.setX(fromX + (feet.x - fromX) * travel)
            .setAlpha(opacity * Math.min(1, progress * 9, (1 - progress) * 9));

        const left = sprite.x - sprite.displayWidth * sprite.originX;
        const top = sprite.y - sprite.displayHeight * sprite.originY;
        const visible = {
            left: Math.max(left, opening.left),
            right: Math.min(left + sprite.displayWidth, opening.right),
            top: Math.max(top, opening.top ?? top),
            bottom: Math.min(top + sprite.displayHeight, opening.bottom ?? Infinity),
        };
        const width = visible.right - visible.left;
        const height = visible.bottom - visible.top;
        this.visibleBounds = width > 0 && height > 0 ? visible : null;
        sprite.setVisible(!!this.visibleBounds);
        if (this.visibleBounds) {
            const scale = sprite.scaleX;
            sprite.setCrop((visible.left - left) / scale, (visible.top - top) / scale, width / scale, height / scale);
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
            const column = Math.floor((x - left) / sprite.scaleX);
            const row = Math.floor((point.y - top) / sprite.scaleY);
            const textureX = sprite.flipX ? sprite.width - 1 - column : column;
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
