import { UI_FONT } from '../../ui/canvasTheme';
import { bus } from '../../events';
import { playVisualOnce } from '../assets/anims';
import { getGameData } from '../data/gameData';
import { registerAnim, registerCutscene, registerLevelVisual } from '../scenes/registry';
import { playVideo } from './video';
import type { GameObjects } from 'phaser';
import type { LevelScene } from '../scenes/LevelScene';

const FROZEN_BRYUZGIN = 'bryuzgin_lying_frozen';

// В купе и на тележке применяем ту же цветокоррекцию, что и в
// tools/cutscenes/render_intro.py → graded(..., 'frozen') для ролика с подарками.
registerLevelVisual('STATION', scene => {
    const body = scene.getSprite('bryuzgin') ?? scene.getSprite('bryuzgin_carried');
    if (!body?.visible || body.texture.key !== 'bryuzgin_lying' || scene.registryState().hasFlag('EXPRESS_BRYUZGIN_THAWED')) return;
    // В купе иней становится виден, когда Ксюша нашла его лупой (`docs/CASE_FILE.md` §5.3).
    if (body === scene.getSprite('bryuzgin') && !scene.registryState().hasClue('CLUE_SNOWFLAKE')) {
        body.clearTint();
        return;
    }
    if (!scene.textures.exists(FROZEN_BRYUZGIN)) {
        const source = body.texture.getSourceImage();
        if (!(source instanceof HTMLImageElement || source instanceof HTMLCanvasElement || source instanceof ImageBitmap)) return;
        // Размер текстуры, а не картинки: на телефоне картинка может быть уменьшенной копией (assets/mobile.ts).
        const { width, height } = body.texture.source[0];
        const texture = scene.textures.createCanvas(FROZEN_BRYUZGIN, width, height);
        if (!texture) return;
        const ctx = texture.context;
        ctx.drawImage(source, 0, 0, width, height);
        const pixels = ctx.getImageData(0, 0, width, height);
        const rgb = pixels.data;
        for (let i = 0; i < rgb.length; i += 4) {
            const lum = 0.3 * rgb[i] + 0.55 * rgb[i + 1] + 0.15 * rgb[i + 2];
            rgb[i] = Math.floor(0.38 * rgb[i] + 0.62 * (0.86 * lum + 30));
            rgb[i + 1] = Math.floor(0.38 * rgb[i + 1] + 0.62 * (0.96 * lum + 45));
            rgb[i + 2] = Math.floor(0.38 * rgb[i + 2] + 0.62 * (1.12 * lum + 70));
        }
        ctx.putImageData(pixels, 0, 0);
        texture.refresh();
    }
    body.setTexture(FROZEN_BRYUZGIN).clearTint();
});

/** Центры табличек над дверями на фонах обоих коридоров (по арту), к ним и ставим подпись. */
const PLAQUE_X = [505, 941, 1359];

function labelDoors(scene: LevelScene, ids: string[]): void {
    const texts = getGameData()?.texts;
    for (const id of ids) {
        const hotspot = scene.map.hotspots.find(h => h.id === id);
        if (!hotspot) continue;
        // Табличка над дверью: только фамилия, без «Купе» (иначе не влезает).
        const x = PLAQUE_X.reduce((best, px) => Math.abs(px - hotspot.approach.x) < Math.abs(best - hotspot.approach.x) ? px : best);
        const sign = scene.add.text(x, 272, texts?.t(`station.${id}.sign`) ?? '', {
            fontFamily: UI_FONT, fontSize: '24px', color: '#ffe6ad',
        }).setOrigin(0.5).setDepth(1);
        sign.setScale(Math.min(1, 168 / Math.max(1, sign.width)));   // внутренняя ширина таблички
    }
}

registerAnim('express_front_labels', async scene => {
    labelDoors(scene, ['door_left', 'door_bryuzgin', 'door_third']);
});

registerAnim('express_rear_labels', async scene => {
    labelDoors(scene, ['door_peacock', 'door_plombir', 'door_ledenchik']);
});

/** Табло загорается после ремонта. */
registerAnim('express_station_time', async scene => {
    scene.add.text(296, 464, '23:59', { fontFamily: 'monospace', fontSize: '24px', color: '#ffd985' })
        .setOrigin(0.5).setDepth(1);
});

/** Из-под крышки шляпной коробки Фифы светит спрятанная звезда. */
registerAnim('express_hatbox_glow', async scene => {
    const box = scene.map.hotspots.find(hotspot => hotspot.id === 'hatbox');
    if (!box) return;
    const glow = scene.add.graphics({ x: 504, y: 634 }).setDepth(1).setBlendMode('ADD');
    for (let i = 9; i > 0; i--) glow.fillStyle(0xffd76a, 0.06).fillEllipse(0, 0, 17 * i, 5 * i);
    scene.tweens.add({ targets: glow, alpha: 0.4, duration: 1500, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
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
        const offLine = bus.on('dialog:line', line => {
            if (guide.active) guide.play(line?.speaker === 'samovarova' ? 'samovarova_pour_talk_loop' : 'samovarova_pour_idle_loop', true);
        });
        try { await scene.dialog('express_intro'); }
        finally { offLine(); }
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

/**
 * Ролик «Подарки Брюзгину» (`docs/cutscenes/CUTSCENES.md` §5, `public/assets/video/bryuzgin_gifts.mp4`,
 * собирается `tools/cutscenes/render_bryuzgin.py`): тележка, кресло, подарки, какао, Брюзгин оттаивает.
 */
registerCutscene('bryuzgin_gifts', async (scene, skipped) => {
    await playVideo('bryuzgin_gifts', skipped);
    // Иней растаял в ролике: следующий шаг FINISH_CASE (флаг) не должен повторять таяние лежащей позы.
    scene.map = { ...scene.map, sprites: scene.map.sprites.map(def => def.name === 'bryuzgin_carried'
        ? { ...def, frozenUntil: undefined } : def) };
}, { video: true });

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

registerAnim('express_star_handover', async scene => {
    const fifa = scene.getSprite('fifa_standing');
    if (!fifa?.visible || !scene.textures.exists('item_star')) return;
    // Фифа протягивает звезду обеими руками; рамка картинки та же, что у `fifa_stand`.
    const { width, height } = fifa.texture.source[0];
    const { displayWidth, displayHeight } = fifa;
    const own = fifa.texture.key, ownFrame = fifa.frame.name;
    const gives = scene.textures.exists('fifa_star_give') && Math.abs(width / height - 170 / 308) < .02;
    if (gives) {
        fifa.setTexture('fifa_star_give').setDisplaySize(displayWidth, displayHeight);
        await new Promise<void>(resolve => { scene.time.delayedCall(900, resolve); });
        if (!fifa.active) return;
        fifa.setTexture(own, ownFrame).setDisplaySize(displayWidth, displayHeight);
    }
    const star = scene.add.image(fifa.x - 30, fifa.y - 105, 'item_star').setDisplaySize(78, 78).setDepth(1100);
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
    const { width: binW, height: binH } = bin.texture.source[0];   // размер текстуры (копия для телефона меньше)
    const front = scene.textures.createCanvas('station_hotdog_bin_front', binW, binH);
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
    ctx.drawImage(binArt, 0, 0, binW, binH);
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

/** Постановка первого входа в ресторан (`docs/CASE_FILE.md` §5.9): крупный план 1.3, центр кадра по X. */
const DINING_ZOOM = 1.3;
const DINING_Y = 665;
const DINING_SHOT = { door: 740, seats: 1300, board: 2140 };
const DINING_GUIDE = 'express_dining_guide';
const diningShot = (scene: LevelScene, shot: keyof typeof DINING_SHOT, ms: number) =>
    scene.panCamera(DINING_SHOT[shot], DINING_Y, DINING_ZOOM, ms);

const tweenTo = (scene: LevelScene, targets: object, to: { x: number; y: number }, duration: number) =>
    new Promise<void>(resolve => scene.tweens.add({
        targets, ...to, duration, ease: 'Sine.easeInOut', onComplete: () => resolve(), onStop: () => resolve(),
    }));

/** Повернуть сидящего: фигура маркиза в кадре стоит не по центру, поэтому `shift` возвращает её на диван. */
function turnSeated(scene: LevelScene, name: string, left: boolean, shift = 0): void {
    const sprite = scene.getSprite(name);
    if (!sprite?.visible || sprite.flipX === left) return;
    sprite.setFlipX(left).setX(sprite.x + (left ? -shift : shift));
}
const turnToDoor = (scene: LevelScene, on: boolean) => {
    turnSeated(scene, 'peacock_tail', on, 78);
    turnSeated(scene, 'plombir', on);
};

registerAnim('express_dining_door', scene => diningShot(scene, 'door', 700));

// Все замолчали и смотрят на Ксюшу; камера медленно едет вдоль столиков, пока они представляются.
registerAnim('express_dining_silence', async scene => {
    turnToDoor(scene, true);
    void diningShot(scene, 'seats', 3200);
});

registerAnim('express_dining_lekha', scene => diningShot(scene, 'board', 1000));

// Самоварова с подносом уходит к доске, Ксюша идёт следом через весь вагон.
registerAnim('express_dining_walk', async scene => {
    const samovarova = scene.getSprite('samovarova');
    await scene.panCamera(960, 540, 1, 700);
    scene.releaseCamera();
    let arrived: Promise<void> = Promise.resolve();
    if (samovarova?.visible) {
        const { x, y, scale } = samovarova;
        const guide = scene.add.sprite(x, y, 'samovarova_pour_idle', 0).setName(DINING_GUIDE)
            .setOrigin(0.5, 378 / 384).setScale(scale).setDepth(y);
        samovarova.setVisible(false);
        guide.play('samovarova_pour_walk_loop');
        const offLine = bus.on('dialog:line', line => {
            if (guide.active) guide.play(line?.speaker === 'samovarova' ? 'samovarova_pour_talk_loop' : 'samovarova_pour_idle_loop', true);
        });
        guide.setData('offLine', offLine).once('destroy', offLine);
        arrived = tweenTo(scene, guide, { x: 2170, y: 915 }, 4200).then(() => { if (guide.active) guide.play('samovarova_pour_idle_loop'); });
    }
    await scene.walkTo(scene.map.points.board_lookout, 560);
    turnToDoor(scene, false);
    scene.setFacing('ur', 'r');
    await Promise.all([arrived, diningShot(scene, 'board', 700)]);
});

// «По вагонам гулять можно»: Самоварова сразу возвращается к столикам.
registerAnim('express_dining_marquis', async scene => {
    scene.setFacing('dl', 'l');
    const guide = scene.children.getByName(DINING_GUIDE) as GameObjects.Sprite | null;
    const samovarova = scene.getSprite('samovarova');
    if (guide && samovarova) {
        (guide.getData('offLine') as () => void)();
        guide.setFlipX(true).play('samovarova_pour_walk_loop');
        void tweenTo(scene, guide, { x: samovarova.x, y: samovarova.y }, 3600).then(() => {
            if (!guide.active) return;
            guide.destroy();
            samovarova.setVisible(true);
        });
    }
    await diningShot(scene, 'door', 900);
});

registerAnim('express_dining_end', async scene => {
    await scene.panCamera(1920, 540, 1, 900);
    scene.releaseCamera();
    while (scene.children.getByName(DINING_GUIDE)) await new Promise<void>(resolve => { scene.time.delayedCall(100, resolve); });
});
