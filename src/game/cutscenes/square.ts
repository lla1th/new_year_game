import type { Types } from 'phaser';
import { getGameData } from '../data/gameData';
import { showVisual } from '../assets/anims';
import { characterLighting, createContactShadow } from '../scenes/characterGrounding';
import type { LevelScene } from '../scenes/LevelScene';
import { registerCutscene } from '../scenes/registry';
import type { Vec2 } from '../nav/geometry';
import { depthScaleAt } from '../systems/depthScale';
import { gameState } from '../../state/gameState';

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

registerCutscene('nika_sleigh_park', async (scene, skipped) => {
    const back = scene.getSprite('sleigh_back');
    const front = scene.getSprite('sleigh_front');
    const parked = scene.getSprite('sleigh_parked_back');
    const {
        sleigh_step: step, sleigh_seat: seat, sleigh_disembark: disembark,
        spitz_sleigh_wait: dogMark,
    } = scene.map.points;
    const seatedPose = 'ksyusha_sleigh_drive';
    const climbPose = 'ksyusha_ladder_climb';
    if (!back || !front || !parked || !step || !seat || !disembark || !dogMark
        || ![seatedPose, climbPose].every(key => scene.textures.exists(key))) return;

    const heroine = scene.ksyusha;
    const wasVisible = heroine.visible;
    const dogFollowed = scene.spitzFollows;
    const dogPresent = scene.spitz?.visible;
    const { tint } = characterLighting(scene.map);
    const local = (p: Vec2, body = back): Vec2 => ({
        x: (p.x - body.x) / body.scale,
        y: (p.y - body.y) / body.scale,
    });
    const seatOnBody = local(seat);
    const stepOnBody = local(step);
    // Pivot at the underside of the pelvis in the driver's PNG. The front board masks the boots.
    const driver = scene.add.image(seatOnBody.x, seatOnBody.y, seatedPose)
        .setOrigin(155 / 384, 293 / 384).setScale(1.65).setAngle(22).setTint(tint).setVisible(false);
    const ground = local(heroine);
    const boardingScale = heroine.scale / back.scale;
    const climb = scene.add.image(ground.x, ground.y, climbPose)
        .setOrigin(0.5, 1).setScale(boardingScale).setTint(tint).setFlipX(true);
    const rig = scene.add.container(back.x, back.y, [
        scene.add.image(0, 0, back.texture.key).setOrigin(0.5, 1), driver,
        scene.add.image(0, 0, front.texture.key).setOrigin(0.5, 1), climb,
    ]).setName('nika_sleigh_driving').setScale(back.scale).setDepth(back.y);
    // Raised boot (146, 363) and pelvis (194, 297) in the unflipped 384×464 climb PNG.
    const bootOffset = { x: -46, y: -101 };
    const pelvisOffset = { x: 2, y: -167 };
    const alignClimb = (support: Vec2, offset: Vec2, scale: number, flip: boolean) => ({
        x: support.x - (flip ? -offset.x : offset.x) * scale,
        y: support.y - offset.y * scale,
    });
    const moveClimb = (point: Vec2, scale: number, duration: number) => playUntilSkipped(scene, {
        targets: climb, ...point, scale, duration, ease: 'Sine.easeInOut',
    }, skipped);

    back.setVisible(false);
    front.setVisible(false);
    heroine.setVisible(false);
    scene.spitzFollows = false;
    try {
        const dogWalk = dogPresent ? scene.walkSpitzTo(dogMark) : Promise.resolve();
        if (!await moveClimb(alignClimb(stepOnBody, bootOffset, boardingScale, true), boardingScale, 260)) return;
        if (!await moveClimb(alignClimb(seatOnBody, pelvisOffset, boardingScale, true), boardingScale, 240)) return;
        climb.setVisible(false);
        driver.setVisible(true);
        if (!await playUntilSkipped(scene, { targets: driver, angle: 23, duration: 200 }, skipped)) return;
        scene.playSfx('sfx_ice_slide');
        if (!await playUntilSkipped(scene, {
            targets: rig, x: parked.x, y: parked.y, scale: parked.scale, duration: 1550, ease: 'Sine.easeInOut',
            onUpdate: () => { rig.setDepth(rig.y); },
        }, skipped)) return;

        const exitScale = depthScaleAt(scene.map.depthScale, disembark) / parked.scale;
        const exitSeat = alignClimb(seatOnBody, pelvisOffset, exitScale, false);
        driver.setVisible(false);
        climb.setFlipX(false).setPosition(exitSeat.x, exitSeat.y).setScale(exitScale).setVisible(true);
        if (!await moveClimb(alignClimb(stepOnBody, bootOffset, exitScale, false), exitScale, 230)) return;
        if (!await moveClimb(local(disembark, parked), exitScale, 270)) return;
        await Promise.race([dogWalk, skipped]);
    } finally {
        rig.destroy();
        if (heroine.active && scene.ksyusha === heroine) {
            scene.placeKsyusha(disembark);
            scene.setFacing('ur', 'r');
            heroine.setVisible(wasVisible);
            if (dogPresent) {
                scene.stopSpitzWalk();
                scene.showSpitz(dogMark).setScale(depthScaleAt(scene.map.depthScale, dogMark));
            }
            scene.spitzFollows = dogFollowed;
        }
    }
});

const PRYANYA_POSES = 'pryanya_ready_idle';
const SLEIGH_BACK = 'prop_nika_sleigh_back';
const SLEIGH_FRONT = 'prop_nika_sleigh_front';

function createPryanyaSleigh (scene: LevelScene, start: Vec2, scale: number)
{
    const lighting = characterLighting(scene.map);
    // The sleigh floor conceals the driver's feet above the gap between the runners.
    const rider = scene.add.image(64, -33, PRYANYA_POSES, 2).setOrigin(0.5, 1)
        .setCrop(0, 0, 384, 345).setScale(1.16).setTint(lighting.tint);
    const shadow = createContactShadow(scene, lighting.shadow, 450, 42)
        .setY(-15).setAlpha(lighting.opacity).setVisible(true);
    const rig = scene.add.container(start.x, start.y, [
        shadow, scene.add.image(0, 0, SLEIGH_BACK).setOrigin(0.5, 1),
        rider, scene.add.image(0, 0, SLEIGH_FRONT).setOrigin(0.5, 1),
    ]).setName('pryanya_big_sleigh').setScale(scale).setDepth(start.y);
    return { rig, rider };
}

registerCutscene('pryanya_sleigh_ride', async (scene, skipped) => {
    const back = scene.getSprite('sleigh_parked_back');
    const front = scene.getSprite('sleigh_parked_front');
    const {
        spawn_from_hall: entrance, sleigh_lookout: lookout, spitz_lookout: dogMark,
        konditer_sleigh_wait: waitMark, pryanya_sleigh_step: step,
        pryanya_sleigh_board: board, pryanya_sleigh_turn: turn,
        pryanya_sleigh_exit: exit,
    } = scene.map.points;
    if (!back || !front || !entrance || !lookout || !dogMark || !waitMark || !step || !board || !turn || !exit
        || !scene.textures.exists(PRYANYA_POSES)) return;

    const ksyusha = scene.ksyusha;
    const lighting = characterLighting(scene.map);
    const konditer = scene.add.sprite(entrance.x + 44, entrance.y - 40, 'konditer_papers_walk', 0)
        .setName('konditer_sleigh_walk').setOrigin(0.5, 378 / 384).setScale(0.58).setTint(lighting.tint);
    const pryanya = scene.add.sprite(entrance.x + 126, entrance.y - 38, PRYANYA_POSES, 0)
        .setName('pryanya_sleigh_walk').setOrigin(0.5, 378 / 384).setScale(0.58).setTint(lighting.tint);
    const { rig } = createPryanyaSleigh(scene, back, back.scale);
    rig.setVisible(false);
    back.setVisible(true);
    front.setVisible(true);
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
            targets: pryanya, ...board, duration: 540, ease: 'Sine.easeOut', onUpdate: depth,
        }, skipped)) return;

        pryanya.setVisible(false);
        back.setVisible(false);
        front.setVisible(false);
        rig.setVisible(true);
        scene.playSfx('sfx_ice_slide');
        if (!await playUntilSkipped(scene, {
            ...slide, ...turn, scaleX: 0.63, scaleY: 0.63, duration: 490, ease: 'Sine.easeOut',
        }, skipped)) return;

        // Cut at the end of the outward glide, keeping both layers and the rider in the same rig.
        rig.setScale(-0.63, 0.63);
        await playUntilSkipped(scene, {
            ...slide, ...exit, scaleX: -0.74, scaleY: 0.74, duration: 1720, ease: 'Quad.easeIn',
        }, skipped);
    } finally {
        scene.tweens.killTweensOf([konditer, pryanya, rig]);
        if (ksyusha.active && scene.ksyusha === ksyusha) {
            back.setVisible(false);
            front.setVisible(false);
            scene.spitzFollows = true;
        }
        caption.destroy();
        rig.destroy();
        pryanya.destroy();
        konditer.destroy();
    }
});

registerCutscene('pryanya_sleigh_crash', async (scene, skipped) => {
    const lamp = scene.getSprite('sleigh_lamp');
    const wreck = scene.getSprite('sleigh_wreck');
    const resident = scene.getSprite('pryanya_after_ride');
    const {
        spawn_from_sleigh: lookout, spitz_from_sleigh: dogMark, pryanya_sleigh_arrival: arrival,
        pryanya_sleigh_impact: impact, pryanya_sleigh_landing: landing,
    } = scene.map.points;
    if (!lamp || !wreck || !resident || !lookout || !dogMark || !arrival || !impact || !landing
        || ![PRYANYA_POSES, SLEIGH_BACK, SLEIGH_FRONT].every(key => scene.textures.exists(key))) return;

    scene.placeKsyusha(lookout);
    scene.showSpitz(dogMark);
    scene.setFacing('ur', 'r');
    const ksyusha = scene.ksyusha;
    const { rig, rider } = createPryanyaSleigh(scene, arrival, 0.74);
    rig.scaleX = -rig.scaleX;
    const slide = { targets: rig, onUpdate: () => { rig.setDepth(rig.y); } };
    const pryanya = scene.add.sprite(impact.x - 34, impact.y - 18, PRYANYA_POSES, 3)
        .setOrigin(0.5, 378 / 384).setTint(resident.tint).setScale(0.67).setDepth(landing.y)
        .setFlipX(true).setVisible(false);
    const powder = scene.add.container(lamp.x + 28, impact.y - 8, [
        scene.add.circle(-23, 4, 15, 0xe7f4ff, 0.85),
        scene.add.circle(0, -11, 19, 0xe7f4ff, 0.85),
        scene.add.circle(24, -4, 12, 0xe7f4ff, 0.85),
    ]).setDepth(impact.y + 1).setAlpha(0);
    const caption = scene.caption('square.sleigh.pryanya.bump').setY(124).setVisible(false);
    scene.spitzFollows = false;
    try {
        scene.playSfx('sfx_ice_slide');
        if (!await playUntilSkipped(scene, {
            ...slide, x: impact.x + 120, y: impact.y + 23,
            scaleX: -0.58, scaleY: 0.58, duration: 870, ease: 'Linear',
        }, skipped)) return;
        rider.setFrame(3);
        if (!await playUntilSkipped(scene, {
            ...slide, ...impact, scaleX: -0.54, scaleY: 0.54, duration: 170, ease: 'Quad.easeOut',
        }, skipped)) return;
        caption.setVisible(true);
        scene.playSfx('sfx_crate_hit');
        powder.setAlpha(0.85).setScale(0.8);
        scene.tweens.add({ targets: powder, y: powder.y - 48, scale: 2.4, alpha: 0, duration: 480 });
        // Hold the intact nose against the post through the first shake.
        if (!await playUntilSkipped(scene, {
            targets: lamp, angle: -3, duration: 65, yoyo: true, ease: 'Sine.easeInOut',
        }, skipped)) return;

        rig.setVisible(false);
        wreck.setVisible(true);
        pryanya.setVisible(true);
        if (!await playUntilSkipped(scene, {
            targets: pryanya, x: landing.x - 82, y: impact.y - 80, angle: 12, duration: 340, ease: 'Quad.easeOut',
        }, skipped)) return;
        if (!await playUntilSkipped(scene, {
            targets: pryanya, ...landing, scale: resident.scale, angle: 0, duration: 245, ease: 'Quad.easeIn',
        }, skipped)) return;
        pryanya.setVisible(false);
        resident.setVisible(true);
        caption.setText(getGameData()?.texts.t('square.sleigh.pryanya.landed') ?? '');
        await playUntilSkipped(scene, { targets: caption, alpha: 1, duration: 1450 }, skipped);
    } finally {
        scene.tweens.killTweensOf([powder, pryanya, rig, lamp, caption]);
        if (ksyusha.active && scene.ksyusha === ksyusha) {
            lamp.setAngle(0);
            wreck.setVisible(true);
            resident.setVisible(true);
            scene.spitzFollows = true;
        }
        powder.destroy();
        caption.destroy();
        rig.destroy();
        pryanya.destroy();
    }
});
