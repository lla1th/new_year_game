import type { Types } from 'phaser';
import type { LevelScene } from '../scenes/LevelScene';
import { playVisualOnce } from '../assets/anims';
import { registerCutscene, registerLevelVisual } from '../scenes/registry';
import { playVideo } from './video';
import { depthScaleAt } from '../systems/depthScale';
import { gameState } from '../../state/gameState';

// Обе половины r10_lamp привязаны к одному основанию, даже при загрузке после аварии.
registerLevelVisual('SQUARE', scene => {
    const lamp = scene.getSprite('sleigh_lamp');
    if (!lamp?.texture.has('1')) return;
    const bent = gameState.hasFlag('FACTORY_PRYANYA_RODE');
    lamp.setFrame(bent ? 1 : 0).setOrigin((bent ? 97 : 171) / 420, 806 / 840);
});

async function playUntilSkipped (
    scene: LevelScene, config: Types.Tweens.TweenBuilderConfig, skipped: Promise<void>,
): Promise<boolean>
{
    const tween = scene.tweens.add(config);
    const finished = await Promise.race([
        new Promise<boolean>(resolve => {
            tween.once('complete', () => resolve(true));
            tween.once('stop', () => resolve(false));
        }),
        skipped.then(() => false),
    ]);
    if (!finished) tween.stop();
    return finished;
}

registerCutscene('vara_taps_neighbor', async (scene, skipped) => {
    const vara = scene.getSprite('vara');
    if (!vara) return;
    const tap = 'vara_idle_tap';
    const idle = 'vara_idle_loop';
    const angle = vara.angle;
    try {
        await Promise.race([
            Promise.all([
                playVisualOnce(vara, tap, idle),
                playUntilSkipped(scene, {
                    targets: vara, angle: angle + 4.5, duration: 160, yoyo: true, repeat: 1, ease: 'Sine.easeInOut',
                }, skipped),
            ]),
            skipped,
        ]);
    } finally {
        if (vara.active) {
            vara.setAngle(angle);
            if (vara.anims.currentAnim?.key === tap) vara.play(idle, true);
        }
    }
});

registerCutscene('open_town_gate', async (scene, skipped) => {
    const closed = scene.getSprite('gate_closed');
    const open = scene.getSprite('gate_open');
    if (!closed || !open) return;

    const blend = { amount: 0 };
    open.setAlpha(0).setVisible(true);
    try {
        await playUntilSkipped(scene, {
            targets: blend, amount: 1, duration: 360, ease: 'Sine.easeInOut',
            onUpdate: () => {
                closed.setAlpha(1 - blend.amount);
                open.setAlpha(blend.amount);
            },
        }, skipped);
    } finally {
        // Сценарий сразу ставит GATES_OPEN и фиксирует вид и проход одним флагом.
        open.setAlpha(1).setVisible(false);
        closed.setAlpha(1);
    }
});

// «Звезда на ёлке» (docs/cutscenes/CUTSCENES.md §8): ролик, затем мизансцена игры — звезда горит на шпиле,
// Ксюша у стремянки. Звезда ставится и при пропуске ролика; сохранение — сразу после неё.
registerCutscene('ksyusha_hang_star', async (scene, skipped) => {
    await playVideo('star_tree', skipped);
    if (!gameState.hasFlag('SQUARE_STAR_LIT')) {
        gameState.removeItem('ITEM_STAR');
        gameState.setFlag('SQUARE_STAR_LIT');
        scene.refreshVisuals();
        scene.checkpoint();
    }
    const ground = scene.map.points.star_ladder_start;
    if (ground && scene.ksyusha.active) {
        scene.placeKsyusha(ground);
        scene.setFacing('ul', 'l');
    }
}, { video: true });

// «Ксюша паркует сани» (docs/cutscenes/CUTSCENES.md §3): ролик, затем мизансцена игры — сани в кармане,
// Ксюша вышла и стоит у саней, шпиц ждёт рядом.
registerCutscene('nika_sleigh_park', async (scene, skipped) => {
    await playVideo('sleigh_park', skipped);
    const { sleigh_disembark: disembark, spitz_sleigh_wait: dogMark } = scene.map.points;
    const heroine = scene.ksyusha;
    if (disembark && heroine.active) {
        scene.placeKsyusha(disembark);
        scene.setFacing('ur', 'r');
    }
    if (dogMark && scene.spitz?.visible) {
        scene.stopSpitzWalk();
        scene.showSpitz(dogMark).setScale(depthScaleAt(scene.map.depthScale, dogMark));
    }
}, { video: true });

// «Первый выезд Пряни» (docs/cutscenes/CUTSCENES.md §4): поездка из переулка и удар о фонарь у ёлки — один ролик.
registerCutscene('pryanya_ride', async (_scene, skipped) => playVideo('pryanya_ride', skipped), { video: true });
