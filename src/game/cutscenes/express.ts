import type { GameObjects } from 'phaser';
import { playVisualOnce } from '../assets/anims';
import { registerAnim, registerLevelVisual } from '../scenes/registry';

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
    const guide = scene.add.sprite(1250, 906, 'samovarova_pour_idle', 0)
        .setName('express_discovery_guide').setOrigin(0.5, 378 / 384).setFlipX(true).setScale(0.83).setDepth(906);
    try {
        scene.setFacing('ur', 'r');
        guide.play('samovarova_pour_idle_loop');
        await scene.dialog('express_intro');
        if (guide.active) {
            guide.play('samovarova_pour_walk_loop');
            await new Promise<void>(resolve => scene.tweens.add({
                targets: guide, x: 420, y: 922, scale: 0.79, duration: 1250,
                ease: 'Sine.easeInOut', onUpdate: () => guide.setDepth(guide.y),
                onComplete: () => resolve(), onStop: () => resolve(),
            }));
        }
    } finally {
        guide.destroy();
    }
});

registerLevelVisual('STATION', scene => {
    if (scene.currentScreenId !== 'compartment') return;
    const thawed = scene.getSprite('bryuzgin_thawed')?.visible === true;
    const existing = scene.children.getByName('express_suspended_tea') as GameObjects.Graphics | null;
    if (existing) { existing.setVisible(!thawed); return; }
    if (thawed) return;
    // The teapot and cup are part of the background. Three suspended drops span the gap between them.
    const tea = scene.add.graphics().setName('express_suspended_tea').setDepth(590);
    tea.fillStyle(0x9b4721);
    tea.fillEllipse(734, 548, 9, 6);
    tea.fillEllipse(745, 551, 10, 7);
    tea.fillEllipse(755, 558, 8, 9);
    tea.fillStyle(0xffc475);
    tea.fillEllipse(733, 547, 4, 2);
    tea.fillEllipse(744, 549, 4, 2);
    tea.fillEllipse(754, 555, 3, 3);
});

registerAnim('express_thaw_staging', async scene => {
    const bryuzgin = scene.getSprite('bryuzgin');
    if (!bryuzgin?.visible) return;
    await scene.walkTo(scene.map.points.gifts_lookout);
    scene.setFacing('ur', 'r');
    const spark = scene.add.circle(bryuzgin.x + 21, bryuzgin.y - 232, 15, 0xffd68d, 0.72)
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
    const fifa = scene.getSprite('fifa_guest');
    if (!fifa?.visible) return;
    await playVisualOnce(fifa, 'fifa_sorry_once', 'fifa_sit_idle_loop');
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
