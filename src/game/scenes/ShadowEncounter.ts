import type { GameObjects, Scene } from 'phaser';
import { isPlaceholder } from '../assets/placeholder';
import { GAME_WIDTH, type FlagId } from '../data/types';
import type { Vec2 } from '../nav/geometry';
import type { ShadowSighting } from '../systems/shadowSightings';

const TEXTURE = 'm_shadow_walk';

export class ShadowEncounter {
    private elapsed = 0;
    private sprite: GameObjects.Sprite | null = null;
    private ended = false;

    constructor(private readonly scene: Scene, private readonly sighting: ShadowSighting) {}

    update(delta: number, canShow: boolean): void {
        if (this.ended) return;
        this.sprite?.setVisible(canShow);
        if (!canShow) return;
        this.elapsed += delta;
        const { delay, duration, fromRight, y } = this.sighting;
        if (this.elapsed < delay) return;
        const progress = (this.elapsed - delay) / duration;
        if (progress >= 1 || !this.scene.textures.exists(TEXTURE) || isPlaceholder(TEXTURE)) {
            this.end();
            return;
        }
        if (!this.sprite) {
            this.sprite = this.scene.add.sprite(0, y, TEXTURE)
                .setDisplaySize(174, 261).setScrollFactor(0).setDepth(99_000).setName('shadow-sighting');
            this.sprite.play('m_shadow_walk_loop');
        }
        const travel = -80 + Math.sin(progress * Math.PI) * 295;
        this.sprite.setPosition(fromRight ? GAME_WIDTH - travel : travel, y + progress * 43)
            .setFlipX(fromRight !== (progress > 0.5))
            .setAlpha(Math.min(0.9, progress * 5, (1 - progress) * 5));
    }

    catchAt(point: Vec2): FlagId | undefined {
        const sprite = this.sprite;
        if (!sprite?.visible || sprite.alpha < 0.3) return;
        if (Math.abs(sprite.x - point.x) > 56 || Math.abs(sprite.y - point.y) > 115) return;
        this.end();
        return this.sighting.flag;
    }

    private end(): void {
        this.ended = true;
        this.sprite?.destroy();
        this.sprite = null;
    }
}
