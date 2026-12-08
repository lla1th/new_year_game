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

    const stop = { x: cart.x, y: cart.y, depth: cart.depth };
    const load = { x: body.x - stop.x, y: body.y - stop.y, depth: body.depth - stop.depth };
    const guideHome = { x: guide.x, y: guide.y, depth: guide.depth, flip: guide.flipX };
    const gripFrame = 'samovarova_pour_walk';
    const halfCart = cart.displayWidth / 2;
    const camera = scene.cameras.main;
    const cameraStart = camera.scrollX;
    // После разговора у доски камера может оставаться справа от первого столика.
    const cameraLeft = Math.min(cameraStart, 650);
    const start = Math.min(cameraLeft - halfCart, 535);
    const handle = scene.add.graphics();
    // У тележки цельный спрайт с колёсами. Поднос в кадре 0 служит поперечиной:
    // кисти (214, 303) и (300, 303), пятки (192, 378) в кадре 384×384.
    handle.lineStyle(9, 0x613219).lineBetween(0, 0, 24, 6);
    handle.lineStyle(3, 0xe9a64a).lineBetween(0, -2, 24, 4);
    const positionParty = (t: number) => {
        const x = start + (stop.x - start) * t;
        const floor = stop.y - 42 * (1 - t);
        const depth = stop.depth + floor - stop.y;
        const gripX = x - halfCart - 22;
        const gripY = floor - 94;
        // Проход перед первым столиком (салфетка x≈770, основание y≈755).
        // Вся группа сортируется по колёсам. Передний столик у доски имеет глубину 1055.
        cart.setPosition(x, floor).setDepth(depth);
        body.setPosition(x + load.x, floor + load.y).setDepth(depth + load.depth);
        handle.setPosition(gripX, gripY).setDepth(depth + 2);
        guide.setPosition(gripX - 108 * guide.scaleX, gripY + 75 * guide.scaleY).setDepth(depth + 3);
    };

    scene.setFacing('ur', 'r');
    scene.getSprite('samovarova')?.setVisible(false);
    guide.anims.stop();
    guide.setTexture(gripFrame, 0).setFlipX(false);
    positionParty(0);
    cart.setVisible(true);
    body.setVisible(true);
    guide.setVisible(true);
    try {
        await new Promise<void>(resolve => scene.tweens.addCounter({
            from: 0, to: 1, duration: 2450, ease: 'Sine.easeInOut',
            onUpdate: tween => {
                const t = tween.getValue() ?? 1;
                camera.scrollX = cameraStart + (cameraLeft - cameraStart) * Math.min(t / 0.23, 1);
                positionParty(t);
            },
            onComplete: () => resolve(), onStop: () => resolve(),
        }));
        if (!guide.active || !cart.active || !body.active) return;
        positionParty(1);
        handle.setVisible(false);
        guide.setFlipX(true).play('samovarova_pour_walk_loop');
        await new Promise<void>(resolve => scene.tweens.add({
            targets: guide, x: guideHome.x, y: guideHome.y, duration: 950, ease: 'Sine.easeInOut',
            onUpdate: () => guide.setDepth(guide.y),
            onComplete: () => resolve(), onStop: () => resolve(),
        }));
    } finally {
        handle.destroy();
        if (cart.active) cart.setPosition(stop.x, stop.y).setDepth(stop.depth);
        if (body.active) body.setPosition(stop.x + load.x, stop.y + load.y).setDepth(stop.depth + load.depth);
        if (guide.active) guide.setPosition(guideHome.x, guideHome.y).setDepth(guideHome.depth)
            .setFlipX(guideHome.flip).play('samovarova_pour_idle_loop');
    }
});

registerAnim('express_thaw_staging', async scene => {
    const body = scene.getSprite('bryuzgin_carried');
    const cart = scene.getSprite('bryuzgin_stretcher');
    const chair = scene.getSprite('bryuzgin_chair');
    const seated = scene.getSprite('bryuzgin_thawed');
    if (!body?.visible || !cart || !chair || !seated) return;

    const lying = { x: body.x, y: body.y, angle: body.angle, scaleX: body.scaleX, tint: body.tintTopLeft };
    const sitting = { x: seated.x, y: seated.y };
    // Для листа посадки: опора таза на матрасе (2052, 828), на передней части сиденья
    // (2116, 751), носки под коленями около (2047, 816). Сохранить ракурс влево и высоту кресла.
    const mattress = { x: lying.x + 2, y: lying.y - 9 };
    const seat = { x: sitting.x + 54, y: sitting.y - 67 };
    const warmTint = seated.tintTopLeft;
    scene.setFacing('ur', 'r');

    // Один тёплый отклик у груди, одинаковый для свежего чая и термоса.
    const glow = scene.add.ellipse(body.x + 86, body.y - 66, 54, 27, 0xffd68d, 0)
        .setDepth(body.depth + 1);
    try {
        await new Promise<void>(resolve => scene.tweens.addCounter({
            from: 0, to: 1, duration: 650,
            onUpdate: tween => {
                const t = tween.getValue() ?? 1;
                glow.setScale(0.65 + 0.55 * t).setFillStyle(0xffd68d, 0.37 * Math.sin(Math.PI * t));
                const channel = (shift: number) => {
                    const frost = (lying.tint >> shift) & 0xff;
                    return Math.round(frost + (((warmTint >> shift) & 0xff) - frost) * t);
                };
                body.setTint((channel(16) << 16) | (channel(8) << 8) | channel(0));
            },
            onComplete: () => resolve(), onStop: () => resolve(),
        }));
        if (!body.active || !seated.active || !chair.active || !cart.active) return;
        glow.setVisible(false);
        chair.setVisible(true).setAlpha(0);
        seated.setVisible(true).setAlpha(0);
        await new Promise<void>(resolve => scene.tweens.addCounter({
            from: 0, to: 1, duration: 800, ease: 'Sine.easeInOut',
            onUpdate: tween => {
                const t = tween.getValue() ?? 1;
                const mix = Math.max(0, Math.min(1, (t - 0.52) / 0.14));
                const supportX = mattress.x + (seat.x - mattress.x) * t;
                const supportY = mattress.y + (seat.y - mattress.y) * t;
                const lift = Math.sin(Math.PI * t) * 12;
                const rise = Math.min(t / 0.58, 1);
                const tilt = -68 * rise;
                const radians = tilt * Math.PI / 180;
                const foreshortening = 1 - 0.14 * rise;
                const dx = (lying.x - mattress.x) * foreshortening;
                const dy = lying.y - mattress.y;
                body.setPosition(supportX + dx * Math.cos(radians) - dy * Math.sin(radians),
                    supportY - lift + dx * Math.sin(radians) + dy * Math.cos(radians))
                    .setAngle(lying.angle + tilt).setScale(lying.scaleX * foreshortening, body.scaleY).setAlpha(1 - mix);
                seated.setPosition(supportX + sitting.x - seat.x, supportY - lift + sitting.y - seat.y)
                    .setAlpha(mix);
                chair.setAlpha(Math.min(t / 0.36, 1));
                cart.setAlpha(1 - mix);
            },
            onComplete: () => resolve(), onStop: () => resolve(),
        }));
        if (!body.active || !seated.active || !chair.active || !cart.active) return;

        // Этот клип уже снял иней. В копии карты текущего экрана отключаем общий
        // выброс частиц для лежащей позы при следующем шаге FINISH_CASE (установка флага).
        scene.map = { ...scene.map, sprites: scene.map.sprites.map(def => def.name === 'bryuzgin_carried'
            ? { ...def, frozenUntil: undefined } : def) };
        body.setVisible(false);
        cart.setVisible(false);
    } finally {
        glow.destroy();
        if (body.active) body.setPosition(lying.x, lying.y).setAngle(lying.angle)
            .setScale(lying.scaleX, body.scaleY).setAlpha(1).setTint(lying.tint);
        if (cart.active) cart.setAlpha(1);
        if (chair.active) chair.setAlpha(1);
        if (seated.active) seated.setPosition(sitting.x, sitting.y).setAlpha(1);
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
    const bin = scene.getSprite('bin');
    if (!bin) return;
    const binArt = bin.texture.getSourceImage();
    if (!(binArt instanceof HTMLImageElement || binArt instanceof HTMLCanvasElement)) return;

    // Trace the inner edge of the near lip in prop_trash_bin.png (202 × 258).
    // The front layer also covers the body below the lip while the dog is inside.
    const front = scene.textures.createCanvas('station_hotdog_bin_front', binArt.width, binArt.height);
    if (!front) return;
    const ctx = front.context;
    ctx.beginPath();
    ctx.moveTo(0, 35);
    ctx.lineTo(33, 35);
    ctx.bezierCurveTo(35, 57, 162, 59, 169, 34);
    ctx.lineTo(202, 34);
    ctx.lineTo(202, 258);
    ctx.lineTo(0, 258);
    ctx.closePath();
    ctx.clip();
    ctx.drawImage(binArt, 0, 0);
    front.refresh();
    const rim = scene.add.image(bin.x, bin.y, front.key)
        .setOrigin(bin.originX, bin.originY).setScale(bin.scaleX, bin.scaleY).setDepth(bin.depth + 1);
    const rimY = bin.y - bin.displayHeight + 51 * bin.scaleY;
    const insideDepth = bin.depth + 0.25;
    const ksyusha = scene.ksyusha;
    const spitz = scene.spitz ?? scene.showSpitz({ x: ksyusha.x + 55, y: ksyusha.y + 20 });
    const dog = scene.add.sprite(spitz.x, spitz.y, 'spitz_crawl_out', 2)
        .setOrigin(0.5, 184 / 192).setTint(spitz.tintTopLeft).setVisible(false);
    const hotdog = scene.add.image(bin.x, rimY, 'prop_hotdog').setOrigin(0.13, 0.53)
        .setScale(0.25).setVisible(false);

    // Pixel contacts in the source frames, measured from the top left.
    const peekMouth = { x: 175, y: 170 };  // spitz_crawl_out, frame 1
    const crawlMouth = { x: 187, y: 143 }; // spitz_crawl_out, frame 2
    const mouth = { x: 204, y: 101 };      // spitz_crawl_out, frame 3
    const reach = { x: 290, y: 178 };      // ksyusha_use, frame 1
    const grip = { x: 241, y: 165 };       // ksyusha_use, frame 2
    const landingY = bin.y + 28;
    let muzzle = crawlMouth;
    let inHand = false;
    let posing = false;
    const attachHotdog = () => {
        if (!hotdog.visible) return;
        const owner = inHand ? ksyusha : dog;
        const key = inHand ? grip : muzzle;
        hotdog.setPosition(
            owner.x + (key.x - owner.displayOriginX) * owner.scaleX * (owner.flipX ? -1 : 1),
            owner.y + (key.y - owner.displayOriginY) * owner.scaleY,
        ).setDepth(owner.depth + 0.25);
    };

    // A screen change destroys the bin even when LevelScene itself stays alive.
    const stopped = Symbol();
    let interrupt!: () => void;
    const interrupted = new Promise<never>((_, reject) => { interrupt = () => reject(stopped); });
    const waitFor = <T>(action: Promise<T>) => Promise.race([action, interrupted]);
    const moveDog = (x: number, y: number, duration: number, ease: string, scale = dog.scaleX, angle = 0) =>
        waitFor(new Promise<void>(resolve => scene.tweens.add({
            targets: dog, x, y, scale, angle, duration, ease,
            onComplete: () => resolve(), onStop: interrupt,
        })));

    scene.spitzFollows = false;
    scene.events.once('shutdown', interrupt);
    bin.once('destroy', interrupt);
    scene.events.on('postupdate', attachHotdog);
    try {
        await waitFor(scene.say('spitz', 'station.hotdog.scent'));
        const runUp = { x: bin.x + 148, y: landingY };
        await waitFor(Promise.all([
            scene.walkTo({ x: bin.x + 252, y: landingY + 9 }),
            scene.walkSpitzTo(runUp),
        ]));
        spitz.setFlipX(true);
        await waitFor(scene.playSpitzAction(spitz, 'sniff'));
        scene.setFacing('ul', 'l');

        const scale = spitz.scaleX;
        dog.setPosition(spitz.x, spitz.y).setScale(scale).setFlipX(true).setDepth(landingY).setVisible(true);
        spitz.setVisible(false);
        // Front paws meet the right edge before the nose dips into the opening.
        await moveDog(bin.x + 99, rimY + 9, 290, 'Quad.easeOut');
        dog.setDepth(insideDepth);
        await moveDog(bin.x + 6, rimY + 58, 280, 'Sine.easeInOut', 0.55, -49);
        scene.playSfx('sfx_crate_hit');
        await moveDog(bin.x + 6, rimY + 83, 190, 'Quad.easeIn', 0.55, -49);

        // On the way out the prop shares the dog's occlusion until they clear the lip.
        dog.setFlipX(false).setAngle(0).setFrame(1).setPosition(bin.x - 5, rimY + 48);
        muzzle = peekMouth;
        hotdog.setVisible(true);
        attachHotdog();
        await moveDog(bin.x - 5, rimY - 5, 250, 'Quad.easeOut');
        dog.setFrame(2).setPosition(
            dog.x + (peekMouth.x - crawlMouth.x) * dog.scaleX,
            dog.y + (peekMouth.y - crawlMouth.y) * dog.scaleY,
        );
        muzzle = crawlMouth;
        await moveDog(bin.x + 27, rimY - 49, 210, 'Quad.easeOut', 0.72);
        dog.setDepth(landingY).setFrame(3).setPosition(
            dog.x + (crawlMouth.x - mouth.x) * dog.scaleX,
            dog.y + (crawlMouth.y - mouth.y) * dog.scaleY,
        );
        muzzle = mouth;

        // Align the landing with the mirrored reach so the last hop ends at her fingers.
        const landingX = ksyusha.x - (reach.x - 192) * ksyusha.scaleX - (mouth.x - 128) * scale;
        await moveDog(landingX, landingY, 310, 'Quad.easeIn', scale);
        spitz.setPosition(landingX, landingY).setDepth(landingY).setFlipX(false);
        await waitFor(scene.dialog('station_hotdog_tug'));

        posing = true;
        ksyusha.anims.stop();
        ksyusha.setTexture('ksyusha_use', 1).setOrigin(0.5, 378 / 384).setFlipX(true);
        const contactY = ksyusha.y + (reach.y - ksyusha.displayOriginY) * ksyusha.scaleY;
        await moveDog(landingX, contactY - (mouth.y - dog.displayOriginY) * scale, 220, 'Quad.easeOut');
        attachHotdog(); // Both contact keys meet on this frame.
        await moveDog(dog.x, dog.y, 85, 'Linear');
        inHand = true;
        ksyusha.setFrame(2);
        attachHotdog();
        await moveDog(landingX, landingY, 180, 'Quad.easeIn');
    } catch (error) {
        if (error !== stopped) throw error;
    } finally {
        scene.events.off('postupdate', attachHotdog);
        scene.events.off('shutdown', interrupt);
        bin.off('destroy', interrupt);
        scene.tweens.killTweensOf(dog);
        hotdog.destroy();
        dog.destroy();
        rim.destroy();
        scene.textures.remove(front.key);
        if (posing && ksyusha.active) scene.setFacing('ul', 'l');
        scene.spitzFollows = true;
        if (spitz.active) {
            spitz.setVisible(true);
            scene.stopSpitzWalk();
        }
    }
});

registerAnim('station_check_ticket', async scene => {
    const walrus = scene.getSprite('walrus');
    if (walrus && scene.anims.exists('walrus_tickets_idle_check')) {
        await playVisualOnce(walrus, 'walrus_tickets_idle_check', 'walrus_tickets_idle_loop');
    }
});
