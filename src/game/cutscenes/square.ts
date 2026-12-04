import type { Types } from 'phaser';
import { getGameData } from '../data/gameData';
import { showVisual } from '../assets/anims';
import { characterLighting, createContactShadow } from '../scenes/characterGrounding';
import type { LevelScene } from '../scenes/LevelScene';
import { registerCutscene } from '../scenes/registry';
import type { Vec2 } from '../nav/geometry';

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

registerCutscene('ksyusha_hang_star', async (scene, skipped) => {
    const climb = 'ksyusha_ladder_climb';
    const hang = 'ksyusha_ladder_hang';
    const { star_ladder_start: ground, star_ladder_rung: rung, star_ladder_step: step, star_crown: crown } = scene.map.points;
    const ladder = scene.getSprite('stepladder');
    const star = scene.getSprite('tree_star');
    if (!ground || !rung || !step || !crown || !ladder || !star
        || ![climb, hang, 'item_star'].every(key => scene.textures.exists(key))) return;

    const heroine = scene.ksyusha;
    const wasVisible = heroine.visible;
    const dogFollowed = scene.spitzFollows;
    const actor = scene.add.image(ground.x, ground.y, climb).setName('ksyusha_on_ladder')
        .setOrigin(0.5, 1).setDepth(ladder.depth + 1).setTint(characterLighting(scene.map).tint);
    const held = scene.add.image(crown.x - 6, crown.y + 19, 'item_star').setName('star_in_hand')
        .setDisplaySize(39, 39).setDepth(actor.depth + 1).setVisible(false);
    const move = (point: Vec2, duration: number) => playUntilSkipped(scene, {
        targets: actor, ...point, duration, ease: 'Sine.easeInOut',
    }, skipped);

    heroine.setVisible(false);
    scene.spitzFollows = false;
    try {
        if (!await move(rung, 430) || !await move(step, 410)) return;
        actor.setTexture(hang);
        held.setVisible(true);
        if (!await playUntilSkipped(scene, { targets: held, ...crown, duration: 450, ease: 'Sine.easeOut' }, skipped)) return;
        held.setVisible(false);
        star.setVisible(true);
        scene.playSfx('sfx_solve');
        if (!await playUntilSkipped(scene, { targets: actor, alpha: 1, duration: 360 }, skipped)) return;
        actor.setTexture(climb);
        if (await move(rung, 425)) await move(ground, 430);
    } finally {
        scene.tweens.killTweensOf([actor, held]);
        actor.destroy();
        held.destroy();
        if (heroine.active && scene.ksyusha === heroine) {
            heroine.setVisible(wasVisible);
            scene.spitzFollows = dogFollowed;
            scene.setFacing('ul', 'l');
        }
    }
});

registerCutscene('nika_sleigh_park', async (scene, skipped) => {
    const back = scene.getSprite('sleigh_back');
    const front = scene.getSprite('sleigh_front');
    const parked = scene.getSprite('sleigh_parked_back');
    const disembark = scene.map.points.sleigh_disembark;
    if (!back || !front || !parked || !disembark || !scene.textures.exists('ksyusha_sleigh_drive')) return;

    const driver = scene.add.image(52, -21, 'ksyusha_sleigh_drive').setOrigin(0.5, 1)
        .setScale(0.96 / back.scale).setTint(characterLighting(scene.map).tint);
    const rig = scene.add.container(back.x, back.y, [
        scene.add.image(0, 0, back.texture.key).setOrigin(0.5, 1), driver,
        scene.add.image(0, 0, front.texture.key).setOrigin(0.5, 1),
    ]).setName('nika_sleigh_driving').setScale(back.scale).setDepth(back.y);

    back.setVisible(false);
    front.setVisible(false);
    scene.ksyusha.setVisible(false);
    scene.spitzFollows = false;
    scene.playSfx('sfx_ice_slide');
    try {
        await playUntilSkipped(scene, {
            targets: rig, x: parked.x, y: parked.y, scale: parked.scale, duration: 1550, ease: 'Sine.easeInOut',
        }, skipped);
    } finally {
        rig.destroy();
        scene.placeKsyusha(disembark);
        scene.setFacing('ur', 'r');
        scene.ksyusha.setVisible(true);
        scene.spitzFollows = true;
    }
});

registerCutscene('pryanya_sleigh_ride', async (scene, skipped) => {
    const back = scene.getSprite('sleigh_parked_back');
    const front = scene.getSprite('sleigh_parked_front');
    const {
        spawn_from_hall: entrance, sleigh_lookout: lookout, spitz_lookout: dogMark,
        konditer_sleigh_wait: waitMark, pryanya_sleigh_step: step,
        pryanya_sleigh_board: board, pryanya_sleigh_bump: bump,
    } = scene.map.points;
    const poses = 'pryanya_ready_idle';
    if (!back || !front || !entrance || !lookout || !dogMark || !waitMark || !step || !board || !bump
        || !scene.textures.exists(poses)) return;

    const parked = { x: back.x, y: back.y, scale: back.scale };
    const ksyusha = scene.ksyusha;
    const lighting = characterLighting(scene.map);
    const konditer = scene.add.sprite(entrance.x + 44, entrance.y - 40, 'konditer_papers_walk', 0)
        .setName('konditer_sleigh_walk').setOrigin(0.5, 378 / 384).setScale(0.58).setTint(lighting.tint);
    const pryanya = scene.add.sprite(entrance.x + 126, entrance.y - 38, poses, 0)
        .setName('pryanya_sleigh_walk').setOrigin(0.5, 378 / 384).setScale(0.58).setTint(lighting.tint);
    // The sleigh floor conceals the driver's feet above the gap between the runners.
    const rider = scene.add.image(64, -33, poses, 2).setOrigin(0.5, 1)
        .setCrop(0, 0, 384, 345).setScale(1.16).setTint(lighting.tint);
    const shadow = createContactShadow(scene, lighting.shadow, 450, 42).setAlpha(lighting.opacity).setVisible(true);
    const rig = scene.add.container(parked.x, parked.y, [
        shadow, scene.add.image(0, 0, back.texture.key).setOrigin(0.5, 1),
        rider, scene.add.image(0, 0, front.texture.key).setOrigin(0.5, 1),
    ]).setName('pryanya_big_sleigh').setScale(parked.scale).setVisible(false);
    const powder = scene.add.container(bump.x + 221, bump.y - 36, [
        scene.add.circle(-23, 4, 15, 0xe7f4ff, 0.85),
        scene.add.circle(0, -11, 19, 0xe7f4ff, 0.85),
        scene.add.circle(24, -4, 12, 0xe7f4ff, 0.85),
    ]).setDepth(bump.y + 1).setAlpha(0);
    const caption = scene.caption('square.sleigh.pryanya.walk').setY(124);
    const line = (key: string) => caption.setText(getGameData()?.texts.t(key) ?? '');
    const depth = () => {
        konditer.setDepth(konditer.y);
        pryanya.setDepth(pryanya.y);
        rig.setDepth(rig.y);
    };
    const slide = { targets: rig, onUpdate: depth };
    const walkers = [
        { sprite: konditer, walk: 'konditer_papers_walk_loop', idle: 'konditer_calm_idle_loop' },
        { sprite: pryanya, walk: 'pryanya_ready_idle_walk', idle: 'pryanya_ready_idle_loop' },
    ];
    const walkTogether = (target: typeof waitMark, otherTarget: typeof step, scale: number, duration: number) => {
        return Promise.all(walkers.map(({ sprite, walk, idle }, i) => {
            const end = i === 0 ? target : otherTarget;
            sprite.setFlipX(end.x < sprite.x);
            showVisual(sprite, walk);
            return playUntilSkipped(scene, {
                targets: sprite, ...end, scale, duration, onUpdate: depth,
            }, skipped).then(finished => {
                if (sprite.active) showVisual(sprite, idle);
                return finished;
            });
        }));
    };
    depth();
    scene.spitzFollows = false;
    try {
        const groupArrived = await Promise.race([
            Promise.all([
                walkTogether(waitMark, step, 0.81, 1300),
                scene.walkTo(lookout, 420),
                scene.walkSpitzTo(dogMark),
            ]).then(() => true),
            skipped.then(() => false),
        ]);
        if (!groupArrived) return;
        scene.setFacing('ur', 'r');
        konditer.setFlipX(false);
        line('square.sleigh.pryanya.board');
        if (!await playUntilSkipped(scene, {
            targets: pryanya, ...board, duration: 420, ease: 'Sine.easeOut', onUpdate: depth,
        }, skipped)) return;

        pryanya.setVisible(false);
        back.setVisible(false);
        front.setVisible(false);
        rig.setVisible(true);
        scene.playSfx('sfx_ice_slide');
        if (!await playUntilSkipped(scene, {
            ...slide, x: bump.x - 12, y: bump.y - 18, scale: 0.63, duration: 850, ease: 'Quad.easeIn',
        }, skipped)) return;
        rider.setFrame(3);
        if (!await playUntilSkipped(scene, { ...slide, ...bump, duration: 220, ease: 'Quad.easeOut' }, skipped)) return;
        line('square.sleigh.pryanya.bump');
        scene.playSfx('sfx_crate_hit', 0.5);
        powder.setAlpha(1).setScale(0.7);
        scene.tweens.add({ targets: powder, y: powder.y - 34, scale: 1.65, alpha: 0, duration: 480 });
        if (!await playUntilSkipped(scene, { ...slide, x: bump.x - 21, angle: -3, duration: 230, ease: 'Quad.easeOut' }, skipped)) return;
        rider.setFrame(2);
        if (!await playUntilSkipped(scene, { ...slide, ...parked, angle: 0, duration: 1020, ease: 'Sine.easeInOut' }, skipped)) return;

        rig.setVisible(false);
        back.setVisible(true);
        front.setVisible(true);
        pryanya.setVisible(true);
        if (!await playUntilSkipped(scene, { targets: pryanya, ...step, duration: 300, ease: 'Sine.easeIn', onUpdate: depth }, skipped)) return;
        line('square.sleigh.pryanya.depart');
        await walkTogether({ x: entrance.x + 44, y: entrance.y - 40 },
            { x: entrance.x + 126, y: entrance.y - 38 }, 0.53, 1300);
    } finally {
        scene.tweens.killTweensOf([powder, konditer, pryanya, rig]);
        if (ksyusha.active && scene.ksyusha === ksyusha) {
            if (scene.spitz?.active) {
                scene.tweens.killTweensOf(scene.spitz);
                scene.showSpitz(dogMark);
            }
            scene.placeKsyusha(lookout);
            scene.setFacing('ur', 'r');
            scene.spitzFollows = true;
        }
        back.setVisible(true);
        front.setVisible(true);
        powder.destroy();
        caption.destroy();
        rig.destroy();
        pryanya.destroy();
        konditer.destroy();
    }
});
