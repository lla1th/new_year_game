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

registerAnim('finale_tree_gathering', async scene => {
    const { finale_ksyusha, finale_spitz } = scene.map.points;
    scene.placeKsyusha(finale_ksyusha);
    scene.setFacing('ur');
    if (scene.spitz?.visible) scene.showSpitz(finale_spitz);
});

/** Финал: поздравление автора открывает переход к титрам. */
registerAnim('finale_ending', async () => {
    bus.emit('ending:card');
});

// «Полночь» заканчивается панорамой площади. Следующий экран — встреча под ёлкой.
registerCutscene('midnight', async (_scene, skipped) => playVideo('midnight', skipped), { video: true });

// «Все дома»: гости идут по улице к дому Ксюши, затем начинается праздник в квартире.
registerCutscene('home_party', async (_scene, skipped) => playVideo('home_party', skipped), { video: true });
