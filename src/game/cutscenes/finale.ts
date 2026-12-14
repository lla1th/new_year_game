import { bus } from '../../events';
import { showVisual } from '../assets/anims';
import { registerAnim, registerCutscene, registerLevelVisual } from '../scenes/registry';
import { playVideo } from './video';
import type { LevelScene } from '../scenes/LevelScene';

function placeAwakeVasilisa (scene: LevelScene): void {
    const cat = scene.getSprite('vasilisa');
    const landing = scene.map.points.vasilisa_after_hug;
    if (!landing || !cat?.active || (cat.x === landing.x && cat.y === landing.y)) return;
    const hotspot = scene.map.hotspots.find(h => h.id === 'vasilisa');
    if (hotspot) {
        // The standing pose is taller than the frozen curl, especially at the ears.
        hotspot.shape = [
            { x: landing.x - 94, y: landing.y - 175 }, { x: landing.x + 84, y: landing.y - 175 },
            { x: landing.x + 84, y: landing.y + 10 }, { x: landing.x - 94, y: landing.y + 10 },
        ];
    }
    cat.setPosition(landing.x, landing.y).setDepth(landing.y).setFlipX(true).setVisible(true);
    if (scene.anims.exists('vasilisa_idle_loop')) showVisual(cat, 'vasilisa_idle_loop');
}

registerLevelVisual('CAVE', scene => {
    if (scene.registryState().hasFlag('CAVE_DONE')) placeAwakeVasilisa(scene);
});

/**
 * «Слёзы Ксюши» (docs/cutscenes/CUTSCENES.md §9): ролик, затем мизансцена игры — Ксюша у пледа, Василиса,
 * живая, сидит рядом на полу справа. И при пропуске.
 */
registerCutscene('vasilisa_thaw', async (scene, skipped) => {
    await playVideo('vasilisa_thaw', skipped);
    const heroine = scene.ksyusha;
    const floor = scene.map.points.hug_floor;
    if (floor && heroine.active) {
        scene.placeKsyusha(floor);
        scene.setFacing('dr', 'r');
        heroine.setVisible(true);
    }
    placeAwakeVasilisa(scene);
}, { video: true });

/** Финал: поздравление автора открывает переход к титрам. */
registerAnim('finale_ending', async () => {
    bus.emit('ending:card');
});

// «Полночь» (docs/cutscenes/CUTSCENES.md §10): последний кадр — площадь в полночь в том окне, которое игра покажет
// сразу после перехода (Ксюша у башни).
registerCutscene('midnight', async (_scene, skipped) => playVideo('midnight', skipped), { video: true });

// «Все дома» (docs/cutscenes/CUTSCENES.md §11): эпилог в квартире, последний кадр — bg_apartment_finale_t23 (с 12.12.2026 это h09_party_final).
registerCutscene('home_party', async (_scene, skipped) => playVideo('home_party', skipped), { video: true });
