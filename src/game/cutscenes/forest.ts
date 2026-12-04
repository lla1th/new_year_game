import { registerAnim } from '../scenes/registry';

/** Снег осыпается с ветки на той стороне, откуда мяукнули: направление видно и без звука (спека §6). */
for (const side of ['left', 'ahead', 'right'] as const) {
    registerAnim(`snow_${side}`, async scene => {
        const sprite = scene.getSprite(`snow_${side}`);
        if (!sprite) return;
        if (scene.spitz?.visible) void scene.playSpitzAction(scene.spitz, 'listen');
        const x0 = sprite.x;
        await new Promise<void>(resolve => scene.tweens.add({ targets: sprite, x: x0 + 10, duration: 60, yoyo: true, repeat: 5, onComplete: () => { sprite.x = x0; resolve(); } }));
        // Лист `forest_snow` (4 кадра): ком снега срывается с ветки, затем ветка снова в покое.
        if (scene.anims.exists('forest_snow_fall')) {
            sprite.play('forest_snow_fall');
            sprite.once('animationcomplete', () => sprite.setFrame(0));
        }
        for (let i = 0; i < 16; i++) {
            const flake = scene.add.circle(sprite.x + (Math.random() - 0.5) * 160, sprite.y - 120, 5 + Math.random() * 5, 0xffffff, 0.95).setDepth(sprite.depth + 1);
            scene.tweens.add({ targets: flake, y: sprite.y + 120, alpha: 0, duration: 900 + Math.random() * 500, onComplete: () => flake.destroy() });
        }
        await new Promise<void>(resolve => scene.time.delayedCall(800, () => resolve()));
    });
}
