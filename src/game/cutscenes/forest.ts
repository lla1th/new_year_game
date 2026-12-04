import { registerAnim } from '../scenes/registry';

/** Снег осыпается с ветки на той стороне, откуда мяукнули: направление видно и без звука (спека §6). */
for (const side of ['left', 'ahead', 'right'] as const) {
    registerAnim(`snow_${side}`, async scene => {
        const branch = scene.map.points[`snow_${side}`];
        if (!branch) return;
        if (scene.spitz?.visible) void scene.playSpitzAction(scene.spitz, 'listen');
        if (scene.anims.exists('forest_snow_fall')) {
            const snow = scene.add.sprite(branch.x, branch.y, 'forest_snow', 0)
                .setOrigin(0.5, 0).setDepth(branch.y + 1);
            snow.once('animationcomplete-forest_snow_fall', () => snow.destroy());
            snow.play('forest_snow_fall');
        }
        for (let i = 0; i < 18; i++) {
            const x = branch.x + (Math.random() - 0.5) * 132;
            const y = branch.y + Math.random() * 26;
            const flake = scene.add.circle(x, y, 3 + Math.random() * 5, 0xe4efff, 0.95)
                .setAlpha(0).setDepth(branch.y + 1);
            scene.tweens.add({
                targets: flake, delay: Math.random() * 160, alpha: 1, duration: 85,
                onComplete: () => scene.tweens.add({
                    targets: flake, x: x + (Math.random() - 0.5) * 90, y: y + 230,
                    alpha: 0, duration: 660 + Math.random() * 280, ease: 'Sine.easeIn',
                    onComplete: () => flake.destroy(),
                }),
            });
        }
        await new Promise<void>(resolve => scene.time.delayedCall(950, () => resolve()));
    });
}
