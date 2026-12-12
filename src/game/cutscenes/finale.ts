import { bus } from '../../events';
import { showVisual } from '../assets/anims';
import { registerAnim, registerCutscene } from '../scenes/registry';
import { playVideo } from './video';

/**
 * «Слёзы Ксюши» (docs/cutscenes/CUTSCENES.md §9): ролик, затем мизансцена игры — Ксюша у пледа, Василиса,
 * живая, сидит рядом на полу справа. И при пропуске.
 */
registerCutscene('vasilisa_thaw', async (scene, skipped) => {
    await playVideo('vasilisa_thaw', skipped);
    const heroine = scene.ksyusha;
    const cat = scene.getSprite('vasilisa');
    const { hug_floor: floor, vasilisa_after_hug: landing } = scene.map.points;
    if (floor && heroine.active) {
        scene.placeKsyusha(floor);
        scene.setFacing('dr', 'r');
        heroine.setVisible(true);
    }
    if (landing && cat?.active) {
        cat.setPosition(landing.x, landing.y).setDepth(landing.y).setFlipX(true).setVisible(true);
        if (scene.anims.exists('vasilisa_idle_loop')) showVisual(cat, 'vasilisa_idle_loop');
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

// «Все дома» (docs/cutscenes/CUTSCENES.md §11): эпилог в квартире, последний кадр — bg_apartment_finale_t23 (с 12.12.2026 это h09_party_final).
registerCutscene('home_party', async (_scene, skipped) => playVideo('home_party', skipped));
