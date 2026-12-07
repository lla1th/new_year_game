import { UI_FONT } from '../../ui/canvasTheme';
import { playVisualOnce } from '../assets/anims';
import { getGameData } from '../data/gameData';
import { registerAnim } from '../scenes/registry';
import type { LevelScene } from '../scenes/LevelScene';

function labelDoors(scene: LevelScene, ids: string[]): void {
    const texts = getGameData()?.texts;
    for (const id of ids) {
        const hotspot = scene.map.hotspots.find(h => h.id === id);
        if (!hotspot) continue;
        scene.add.text(hotspot.approach.x, 272, texts?.t(`station.${id}.name`) ?? '', {
            fontFamily: UI_FONT, fontSize: '24px', color: '#ffe6ad',
        }).setOrigin(0.5).setDepth(1);
    }
}

registerAnim('express_front_labels', async scene => {
    labelDoors(scene, ['door_left', 'door_bryuzgin', 'door_third']);
});

registerAnim('express_rear_labels', async scene => {
    labelDoors(scene, ['door_peacock', 'door_plombir', 'door_ledenchik']);
    scene.add.text(296, 464, '23:59', { fontFamily: 'monospace', fontSize: '24px', color: '#ffd985' })
        .setOrigin(0.5).setDepth(1);
});

registerAnim('express_dining_notes', async scene => {
    const texts = getGameData()?.texts;
    const notes = [
        { x: 2586, y: 354, key: 'station.board.note_cry' },
        { x: 2692, y: 387, key: 'station.board.note_tracks' },
        { x: 2794, y: 351, key: 'station.board.note_tea' },
    ];
    for (const note of notes) {
        scene.add.text(note.x, note.y, texts?.t(note.key) ?? '', {
            fontFamily: UI_FONT, fontSize: '17px', color: '#56301e',
            backgroundColor: '#f0d398', padding: { x: 7, y: 6 }, align: 'center',
            wordWrap: { width: 83 },
        }).setOrigin(0.5).setDepth(1);
        scene.add.text(note.x, note.y - 20, '•', { fontSize: '20px', color: '#9e3529' })
            .setOrigin(0.5).setDepth(2);
    }
});

registerAnim('express_samovarova_label', async scene => {
    const label = getGameData()?.texts.t('station.order_drawer.label') ?? '';
    scene.add.text(656, 801, label, {
        fontFamily: UI_FONT, fontStyle: 'bold', fontSize: '18px', color: '#573017',
    }).setOrigin(0.5).setDepth(1);
});

registerAnim('express_corridor_alarm', async scene => {
    const door = scene.map.hotspots.find(hotspot => hotspot.id === 'door_bryuzgin');
    if (!door) return;
    const guide = scene.add.sprite(door.approach.x + 82, 855, 'samovarova_pour_idle', 0)
        .setName('express_corridor_guide').setOrigin(0.5, 378 / 384).setFlipX(true).setScale(0.8).setDepth(855);
    try {
        guide.play('samovarova_pour_talk_loop');
        await scene.say('samovarova', 'express_intro.shout');
        guide.play('samovarova_pour_idle_loop');
        await scene.walkTo(door.approach, 470);
        scene.setFacing('ur', 'u');
    } finally {
        guide.destroy();
    }
});

registerAnim('express_compartment_intro', async scene => {
    const { discovery_guide: mark } = scene.map.points;
    const exit = scene.map.hotspots.find(hotspot => hotspot.id === 'to_corridor')!.approach;
    const guide = scene.add.sprite(mark.x, mark.y, 'samovarova_pour_idle', 0)
        .setName('express_discovery_guide').setOrigin(0.5, 378 / 384).setFlipX(true).setDepth(mark.y);
    try {
        scene.setFacing('ur', 'r');
        guide.play('samovarova_pour_idle_loop');
        await scene.dialog('express_intro');
        if (guide.active) {
            guide.play('samovarova_pour_walk_loop');
            await new Promise<void>(resolve => scene.tweens.add({
                targets: guide, x: exit.x, y: exit.y, scale: 0.86, duration: 1450,
                ease: 'Sine.easeInOut', onUpdate: () => guide.setDepth(guide.y),
                onComplete: () => resolve(), onStop: () => resolve(),
            }));
        }
    } finally {
        guide.destroy();
    }
});

registerAnim('express_move_bryuzgin', async scene => {
    const cart = scene.getSprite('bryuzgin_stretcher');
    const body = scene.getSprite('bryuzgin_carried');
    const guide = scene.getSprite('samovarova_finale');
    if (!cart || !body || !guide) return;

    const cartEnd = cart.x;
    const guideEnd = guide.x;
    const guideOffset = cart.displayWidth / 2 + 35;
    const positionParty = (x: number) => {
        cart.x = x;
        body.x = x;
        guide.x = x - guideOffset;
    };

    scene.setFacing('ur', 'r');
    scene.getSprite('samovarova')?.setVisible(false);
    const start = scene.cameras.main.scrollX - cart.displayWidth / 2;
    positionParty(start);
    cart.setVisible(true);
    body.setVisible(true);
    guide.setVisible(true).play('samovarova_pour_walk_loop');
    try {
        await new Promise<void>(resolve => scene.tweens.addCounter({
            from: start, to: cartEnd, duration: 2600, ease: 'Sine.easeInOut',
            onUpdate: tween => positionParty(tween.getValue() ?? start),
            onComplete: () => resolve(), onStop: () => resolve(),
        }));
        guide.setFlipX(true);
        await new Promise<void>(resolve => scene.tweens.add({
            targets: guide, x: guideEnd, duration: 950, ease: 'Sine.easeInOut',
            onComplete: () => resolve(), onStop: () => resolve(),
        }));
    } finally {
        positionParty(cartEnd);
        guide.setX(guideEnd).setFlipX(false).play('samovarova_pour_idle_loop');
    }
});

registerAnim('express_thaw_staging', async scene => {
    const bryuzgin = scene.getSprite('bryuzgin_carried');
    if (!bryuzgin?.visible) return;
    scene.setFacing('ur', 'r');
    const spark = scene.add.circle(bryuzgin.x + 60, bryuzgin.y - 72, 18, 0xffd68d, 0.85)
        .setDepth(bryuzgin.depth + 1);
    try {
        await new Promise<void>(resolve => scene.tweens.add({
            targets: spark, y: spark.y - 38, scale: 2, alpha: 0, duration: 620,
            onComplete: () => resolve(), onStop: () => resolve(),
        }));
    } finally {
        spark.destroy();
    }
});

registerAnim('express_fifa_apology', async scene => {
    const seated = scene.getSprite('fifa_finale');
    const standing = scene.getSprite('fifa_standing');
    if (!seated?.visible || !standing) return;
    await playVisualOnce(seated, 'fifa_sorry_once', 'fifa_sit_idle_loop');
    if (!seated.active || !standing.active) return;

    const { x, y, depth, scaleY } = standing;
    seated.setVisible(false);
    standing.setPosition(seated.x + 27, seated.y).setDepth(seated.depth + 1).setScale(standing.scaleX, scaleY * 0.74).setVisible(true);
    await new Promise<void>(resolve => scene.tweens.add({
        targets: standing, x, y, depth, scaleY, duration: 360, ease: 'Sine.easeInOut',
        onComplete: () => resolve(), onStop: () => resolve(),
    }));
    if (standing.active) standing.setPosition(x, y).setDepth(depth).setScale(standing.scaleX, scaleY);
});

registerAnim('express_lekha_award', async scene => {
    const lekha = scene.getSprite('lekha');
    if (!lekha?.visible || !scene.textures.exists('item_star')) return;
    const star = scene.add.image(lekha.x - 39, lekha.y - 140, 'item_star').setDisplaySize(78, 78).setDepth(1100);
    try {
        await new Promise<void>(resolve => scene.tweens.add({
            targets: star, x: scene.ksyusha.x + 41, y: scene.ksyusha.y - 112, angle: -22, duration: 720,
            ease: 'Sine.easeInOut', onComplete: () => resolve(), onStop: () => resolve(),
        }));
    } finally { star.destroy(); }
});

registerAnim('station_spitz_hotdog', async scene => {
    const spitz = scene.spitz ?? scene.showSpitz({ x: scene.ksyusha.x + 55, y: scene.ksyusha.y + 20 });
    const bin = scene.getSprite('bin')!;
    const landing = { x: bin.x + 69, y: bin.y + 24 };
    const rim = { x: bin.x, y: bin.y - bin.displayHeight + 59 };
    const hop = (x: number, y: number, ease: string) => new Promise<void>(resolve => {
        scene.tweens.add({ targets: spitz, x, y, duration: 250, ease, onComplete: () => resolve(), onStop: () => resolve() });
    });

    scene.spitzFollows = false;
    try {
        await scene.say('spitz', 'station.hotdog.scent');
        const follow = () => scene.walkTo({ x: landing.x + 95, y: landing.y + 3 });
        const approach = new Promise<void>(resolve => scene.time.delayedCall(280, resolve)).then(follow);
        await scene.walkSpitzTo(landing);
        spitz.setDepth(bin.depth - 1).setFlipX(true);
        await hop(rim.x, rim.y, 'Quad.easeOut');
        spitz.setVisible(false);
        scene.playSfx('sfx_crate_hit');
        await approach;
        scene.setFacing('ul', 'l');

        spitz.setFlipX(false).setDepth(bin.depth + 1).setVisible(true);
        const hotdog = scene.add.image(rim.x + 38, rim.y - 78, 'prop_hotdog').setScale(0.36).setDepth(1100);
        const followMuzzle = () => hotdog.setPosition(spitz.x + 37, spitz.y - 77);
        scene.events.on('update', followMuzzle);
        try {
            await hop(landing.x, landing.y, 'Quad.easeIn');
            spitz.setDepth(landing.y);
            await scene.dialog('station_hotdog_tug');
            scene.events.off('update', followMuzzle);
            hotdog.setPosition(scene.ksyusha.x - 56, scene.ksyusha.y - 115);
            await scene.say('ksyusha', 'station.hotdog.taken');
        } finally {
            scene.events.off('update', followMuzzle);
            hotdog.destroy();
        }
    } finally {
        if (spitz.active) {
            spitz.setVisible(true);
            scene.spitzFollows = true;
        }
    }
});

registerAnim('station_check_ticket', async scene => {
    const walrus = scene.getSprite('walrus');
    if (walrus && scene.anims.exists('walrus_tickets_idle_check')) {
        await playVisualOnce(walrus, 'walrus_tickets_idle_check', 'walrus_tickets_idle_loop');
    }
});
