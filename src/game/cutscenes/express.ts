import { playVisualOnce } from '../assets/anims';
import { registerAnim } from '../scenes/registry';

registerAnim('express_run_to_dining', async scene => {
    const exit = scene.map.hotspots.find(hotspot => hotspot.id === 'to_dining');
    if (exit) await scene.walkTo(exit.approach, 620);
});

registerAnim('express_dining_intro', async scene => {
    scene.placeKsyusha({ x: 235, y: 920 });
    scene.setFacing('dr', 'r');
    if (scene.spitz) scene.showSpitz({ x: 160, y: 935 });

    // Собираем Брюзгина из деталей его обычного спрайта и укладываем на ковёр.
    const shadow = scene.add.ellipse(1120, 921, 340, 38, 0x21100d, 0.45).setDepth(1004);
    const body = scene.add.image(0, 0, 'bryuzgin_body').setOrigin(0.5, 0.99);
    const head = scene.add.image(0, -352, 'bryuzgin_head_blink').setOrigin(0.5, 0.9);
    const bryuzgin = scene.add.container(965, 895, [body, head])
        .setName('express_bryuzgin_on_floor').setAngle(88).setScale(0.8).setDepth(1005);

    try {
        await scene.dialog('express_intro');
    } finally {
        bryuzgin.destroy();
        shadow.destroy();
    }
});

registerAnim('station_arrive_from_train', async scene => {
    const arrival = scene.map.points.from_train;
    scene.placeKsyusha(arrival);
    scene.setFacing('dl', 'l');
    if (scene.spitz) scene.showSpitz({ x: arrival.x + 55, y: arrival.y + 35 });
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
        await scene.walkSpitzTo(landing);
        spitz.setDepth(bin.depth - 1).setFlipX(true);
        await hop(rim.x, rim.y, 'Quad.easeOut');
        spitz.setVisible(false);
        scene.playSfx('sfx_crate_hit');
        await scene.walkTo({ x: landing.x + 95, y: landing.y + 3 });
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
    if (walrus && scene.anims.exists('walrus_idle_check')) {
        await playVisualOnce(walrus, 'walrus_idle_check', 'walrus_idle_loop');
    }
});
