import { bus } from '../../events';
import { playVisualOnce, showVisual } from '../assets/anims';
import { characterLighting, createContactShadow } from '../scenes/characterGrounding';
import { registerAnim, registerCutscene } from '../scenes/registry';
import { playVideo } from './video';

/** Ксюша берёт Василису на руки — слёзы размораживают её (кадры vasilisa_in_arms, `docs/CASE_FILE.md` §7). */
registerCutscene('vasilisa_thaw', async (scene, skipped) => {
    const texture = 'vasilisa_in_arms';
    const clip = 'vasilisa_in_arms_once';
    const heroine = scene.ksyusha;
    const cat = scene.getSprite('vasilisa');
    const { hug_floor: floor, vasilisa_after_hug: landing } = scene.map.points;
    if (!heroine.active || !heroine.visible || !cat?.active || !cat.visible
        || !floor || !landing || !scene.anims.exists(clip)) return;

    scene.placeKsyusha(floor);
    const { tint, shadow: shadowTint, opacity } = characterLighting(scene.map);
    const scale = heroine.scaleX * 0.9;
    // The four shared poses use (202, 378) as the midpoint of Ksyusha's soles.
    const hug = scene.add.sprite(floor.x, floor.y, texture, 0).setName('vasilisa_hug_pair')
        .setOrigin(202 / 384, 378 / 384).setScale(scale).setDepth(floor.y).setTint(tint);
    const shadow = createContactShadow(scene, shadowTint, 92 * heroine.scaleX, 26 * heroine.scaleY)
        .setName('vasilisa_hug_shadow').setPosition(floor.x, floor.y).setDepth(floor.y - 0.5)
        .setAlpha(opacity).setVisible(true);
    // The drop travels from Ksyusha's cheek to the cat just before her eyes open.
    const tear = scene.add.ellipse(floor.x + (220 - 202) * scale, floor.y + (103 - 378) * scale,
        4 * scale, 7 * scale, 0xc4e5ff, 0.95).setName('vasilisa_hug_tear').setDepth(floor.y + 0.25);
    const drop = scene.tweens.add({
        targets: tear, x: floor.x + (244 - 202) * scale, y: floor.y + (140 - 378) * scale,
        duration: 190, ease: 'Quad.easeIn', onComplete: () => { tear.setVisible(false); },
    });

    heroine.setVisible(false);
    cat.setVisible(false);
    try {
        await Promise.race([playVisualOnce(hug, clip), skipped]);
    } finally {
        drop.stop();
        tear.destroy();
        shadow.destroy();
        hug.destroy();
        if (heroine.active && scene.ksyusha === heroine) {
            scene.setFacing('dr', 'r');
            heroine.setVisible(true);
        }
        if (cat.active && scene.getSprite('vasilisa') === cat) {
            cat.setPosition(landing.x, landing.y).setDepth(landing.y).setFlipX(true).setVisible(true);
            if (scene.anims.exists('vasilisa_idle_loop')) showVisual(cat, 'vasilisa_idle_loop');
        }
    }
});

/** Финал: карточка с поздравлением автора, затем титры и возврат в меню. */
registerAnim('finale_ending', async () => {
    const off = bus.on('ending:post', () => { off(); bus.emit('ending:done'); });
    bus.emit('ending:card');
});

// «Полночь» (docs/cutscenes/CUTSCENES.md §10): последний кадр — площадь в полночь в том окне, которое игра покажет
// сразу после перехода (Ксюша у башни).
registerCutscene('midnight', async (_scene, skipped) => playVideo('midnight', skipped));

// «Все дома» (docs/cutscenes/CUTSCENES.md §11): эпилог в квартире, последний кадр — bg_apartment_finale_t23.
registerCutscene('home_party', async (_scene, skipped) => playVideo('home_party', skipped));
