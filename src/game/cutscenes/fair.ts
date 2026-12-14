import type { GameObjects } from 'phaser';
import { isPlaceholder } from '../assets/placeholder';
import type { LevelScene } from '../scenes/LevelScene';
import { registerAnim, registerCutscene, registerLevelVisual } from '../scenes/registry';
import { playVideo } from './video';

const SCOOP_MS = 420;

// Оставшийся снег лежит низко вдоль порога и прикрывает край лопаты.
registerLevelVisual('FAIR', scene => {
    if (scene.currentScreenId !== 'backyard') return;
    for (const name of ['shed_snow_left', 'shed_snow_right']) {
        const bank = scene.getSprite(name);
        if (bank) bank.setScale(bank.scaleX, bank.scaleX * 0.4).setTint(0xb9caff);
    }
    scene.getSprite('shovel_in_drift')?.setTint(0xa6c0ff);
});

function scatterSnow(scene: LevelScene, drift: GameObjects.Sprite, direction: number): void {
    const surface = drift.y - drift.displayHeight * 0.6;
    for (let i = 0; i < 7; i++) {
        const x = drift.x + 30 + (i - 3) * 11;
        const y = surface + (i % 3) * 12;
        const distance = direction * (120 + i * 19);
        const lift = 55 + (i % 4) * 17;
        const chunk = scene.add.image(x, y, drift.texture.key)
            .setDepth(drift.depth + 1).setScale(0.018 + (i % 3) * 0.009);
        scene.tweens.addCounter({
            from: 0, to: 1, duration: SCOOP_MS - 30,
            onUpdate: tween => {
                const t = tween.getValue() ?? 1;
                chunk.setPosition(x + distance * t, y + (drift.y - y) * t - Math.sin(Math.PI * t) * lift);
                chunk.setAngle(direction * t * (50 + i * 14)).setAlpha(Math.min(1, (1 - t) * 4));
            },
            onComplete: () => chunk.destroy(),
        });
    }
}

registerAnim('fair_dig_shed', async scene => {
    const drift = scene.getSprite('shed_snowdrift');
    if (!drift?.visible || isPlaceholder(drift.texture.key)) return;

    const scoops = [
        { width: 0.94, height: 0.68, alpha: 1, direction: -1, bank: 'shed_snow_left' },
        { width: 0.76, height: 0.36, alpha: 1, direction: 1, bank: 'shed_snow_right' },
        { width: 0.52, height: 0.05, alpha: 0, direction: 1 },
    ];
    await new Promise<void>(resolve => {
        const finish = () => { drift.off('destroy', finish); resolve(); };
        drift.once('destroy', finish);
        scene.tweens.chain({
            targets: drift,
            tweens: scoops.map(scoop => ({
                scaleX: drift.scaleX * scoop.width, scaleY: drift.scaleY * scoop.height, alpha: scoop.alpha,
                ease: 'Sine.easeInOut', duration: SCOOP_MS,
                onStart: () => {
                    scene.playSfx('sfx_step_snow');
                    scatterSnow(scene, drift, scoop.direction);
                    const bank = scoop.bank && scene.getSprite(scoop.bank);
                    if (bank) {
                        bank.setVisible(true).setAlpha(0);
                        scene.tweens.add({ targets: bank, alpha: 1, delay: 140, duration: 220 });
                    }
                },
            })),
            onComplete: finish,
        });
    });
});

/**
 * Ролик «Свет на ярмарке» (`docs/cutscenes/CUTSCENES.md` §2, `public/assets/video/fair_lights.mp4`,
 * собирается `tools/cutscenes/render_fair.py`): рубильник, генератор, свет по проводу, ярмарка загорается, Ника оттаивает.
 */
registerCutscene('fair_lights', async (_scene, skipped) => {
    await playVideo('fair_lights', skipped);
}, { video: true });
