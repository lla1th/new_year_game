import type { Types } from 'phaser';
import { characterLighting } from '../scenes/characterGrounding';
import type { LevelScene } from '../scenes/LevelScene';
import { registerCutscene, registerLevelVisual } from '../scenes/registry';
import { playVideo } from './video';
import type { Vec2 } from '../nav/geometry';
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

registerCutscene('ksyusha_hang_star', async (scene, skipped) => {
    const climb = 'ksyusha_ladder_climb';
    const hang = 'ksyusha_ladder_hang';
    const {
        star_ladder_start: ground, star_ladder_foot: foot, star_ladder_lower: lower,
        star_ladder_rung: middle, star_ladder_step: step, star_mount: mount,
    } = scene.map.points;
    const ladder = scene.getSprite('stepladder');
    const star = scene.getSprite('tree_star');
    if (!ground || !foot || !lower || !middle || !step || !mount || !ladder || !star
        || ![climb, hang, 'item_star'].every(key => scene.textures.exists(key))) return;

    const heroine = scene.ksyusha;
    const wasVisible = heroine.visible;
    const dogFollowed = scene.spitzFollows;
    // Опора подошвы и хват в пикселях исходных поз 384×464.
    const sole = { x: 191, y: 461 };
    const carryGrip = { x: 160, y: 224 };
    const reachGrip = { x: 85, y: 96 };
    let grip = carryGrip;
    const actor = scene.add.image(ground.x, ground.y, climb).setName('ksyusha_on_ladder')
        .setDisplayOrigin(sole.x, sole.y).setScale(0.88)
        .setDepth(ladder.depth + 1).setTint(characterLighting(scene.map).tint);
    const held = scene.add.image(0, 0, 'item_star').setName('star_in_hand')
        .setOrigin(0.5, 98 / 128).setDisplaySize(62, 62).setDepth(actor.depth + 1);
    const followGrip = () => {
        if (!held.visible) return;
        held.setPosition(actor.x + (grip.x - sole.x) * actor.scale, actor.y + (grip.y - sole.y) * actor.scale);
    };
    const move = (point: Vec2, duration: number) => playUntilSkipped(scene, {
        targets: actor, ...point, duration, ease: 'Sine.easeInOut', onUpdate: followGrip,
    }, skipped);
    const installStar = () => {
        if (gameState.hasFlag('SQUARE_STAR_LIT')) return;
        gameState.removeItem('ITEM_STAR');
        gameState.setFlag('SQUARE_STAR_LIT');
        scene.refreshVisuals();
        scene.checkpoint();
    };

    followGrip();
    heroine.setVisible(false);
    scene.spitzFollows = false;
    scene.stopSpitzWalk();
    try {
        if (!await move(foot, 280) || !await move(lower, 280) || !await move(middle, 260)) return;
        const reach = { x: step.x + 14, y: step.y + 18 };
        if (!await move(reach, 240)) return;
        actor.setTexture(hang).setDisplayOrigin(sole.x, sole.y).setScale(1.02);
        grip = reachGrip;
        followGrip();
        if (!await move(step, 210)) return;
        held.setPosition(mount.x, mount.y);
        if (!await playUntilSkipped(scene, { targets: actor, alpha: 1, duration: 150 }, skipped)) return;
        held.setVisible(false);
        installStar();
        scene.playSfx('sfx_solve');
        if (!await playUntilSkipped(scene, { targets: actor, alpha: 1, duration: 360 }, skipped)) return;
        actor.setTexture(climb).setDisplayOrigin(sole.x, sole.y).setScale(0.88);
        if (await move(middle, 250) && await move(lower, 250) && await move(foot, 260)) await move(ground, 280);
    } finally {
        scene.tweens.killTweensOf(actor);
        actor.destroy();
        held.destroy();
        if (heroine.active && scene.ksyusha === heroine) {
            installStar();
            heroine.setVisible(wasVisible);
            scene.spitzFollows = dogFollowed;
            scene.setFacing('ul', 'l');
        }
    }
});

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
});

// «Первый выезд Пряни» (docs/cutscenes/CUTSCENES.md §4): поездка из переулка и удар о фонарь у ёлки — один ролик.
registerCutscene('pryanya_ride', async (_scene, skipped) => playVideo('pryanya_ride', skipped));
