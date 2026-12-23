import type { GameObjects } from 'phaser';
import { bus } from '../../events';
import { isPlaceholder } from '../assets/placeholder';
import { GAME_HEIGHT, GAME_WIDTH } from '../data/types';
import { CAROUSEL } from '../scenes/fairMotion';
import { createContactShadow } from '../scenes/characterGrounding';
import type { LevelScene } from '../scenes/LevelScene';
import { registerAnim, registerCutscene, registerLevelVisual } from '../scenes/registry';
import { playVideo } from './video';

const SCOOP_MS = 420;

// Оставшийся снег лежит низко вдоль порога и прикрывает край лопаты.
registerLevelVisual('FAIR', scene => {
    if (scene.currentScreenId !== 'backyard') return;
    for (const name of ['shed_snow_left', 'shed_snow_right']) {
        const bank = scene.getSprite(name);
        if (bank) bank.setScale(bank.scaleX, bank.scaleX * 0.4).setTint(0xb9caff);
    }
    scene.getSprite('shovel_in_drift')?.setTint(0xa6c0ff);
});

function scatterSnow(scene: LevelScene, drift: GameObjects.Sprite, direction: number): void {
    const surface = drift.y - drift.displayHeight * 0.6;
    for (let i = 0; i < 7; i++) {
        const x = drift.x + 30 + (i - 3) * 11;
        const y = surface + (i % 3) * 12;
        const distance = direction * (120 + i * 19);
        const lift = 55 + (i % 4) * 17;
        const chunk = scene.add.image(x, y, drift.texture.key)
            .setDepth(drift.depth + 1).setScale(0.018 + (i % 3) * 0.009);
        scene.tweens.addCounter({
            from: 0, to: 1, duration: SCOOP_MS - 30,
            onUpdate: tween => {
                const t = tween.getValue() ?? 1;
                chunk.setPosition(x + distance * t, y + (drift.y - y) * t - Math.sin(Math.PI * t) * lift);
                chunk.setAngle(direction * t * (50 + i * 14)).setAlpha(Math.min(1, (1 - t) * 4));
            },
            onComplete: () => chunk.destroy(),
        });
    }
}

registerAnim('fair_dig_shed', async scene => {
    const drift = scene.getSprite('shed_snowdrift');
    if (!drift?.visible || isPlaceholder(drift.texture.key)) return;

    const scoops = [
        { width: 0.94, height: 0.68, alpha: 1, direction: -1, bank: 'shed_snow_left' },
        { width: 0.76, height: 0.36, alpha: 1, direction: 1, bank: 'shed_snow_right' },
        { width: 0.52, height: 0.05, alpha: 0, direction: 1 },
    ];
    await new Promise<void>(resolve => {
        const finish = () => { drift.off('destroy', finish); resolve(); };
        drift.once('destroy', finish);
        scene.tweens.chain({
            targets: drift,
            tweens: scoops.map(scoop => ({
                scaleX: drift.scaleX * scoop.width, scaleY: drift.scaleY * scoop.height, alpha: scoop.alpha,
                ease: 'Sine.easeInOut', duration: SCOOP_MS,
                onStart: () => {
                    scene.playSfx('sfx_step_snow');
                    scatterSnow(scene, drift, scoop.direction);
                    const bank = scoop.bank && scene.getSprite(scoop.bank);
                    if (bank) {
                        bank.setVisible(true).setAlpha(0);
                        scene.tweens.add({ targets: bank, alpha: 1, delay: 140, duration: 220 });
                    }
                },
            })),
            onComplete: finish,
        });
    });
});

/**
 * Ролик «Свет на ярмарке» (`docs/cutscenes/CUTSCENES.md` §2, `public/assets/video/fair_lights.mp4`,
 * собирается `tools/cutscenes/render_fair.py`): рубильник, генератор, свет по проводу, ярмарка загорается, Ника оттаивает.
 */
registerCutscene('fair_lights', async (_scene, skipped) => {
    await playVideo('fair_lights', skipped);
}, { video: true });

/**
 * Необязательная сценка на экране: камера подъезжает, `play` идёт по шагам, потом камера возвращается к Ксюше.
 * `hold` ждёт и отвечает, можно ли продолжать; после пропуска — `false`, и уборка остаётся за `finally` в `play`.
 */
async function closeUp(
    scene: LevelScene, skipped: Promise<void>, [x, y, zoom]: readonly [number, number, number],
    play: (hold: (ms: number) => Promise<boolean>, still: boolean) => Promise<void>,
): Promise<void> {
    const camera = scene.cameras.main;
    const home = camera.scrollX + GAME_WIDTH / 2;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let stopped = false;
    void skipped.then(() => { stopped = true; });
    const hold = async (ms: number) => {
        await Promise.race([skipped, new Promise<void>(resolve => { scene.time.delayedCall(ms, resolve); })]);
        return !stopped;
    };
    try {
        bus.emit('fair:closeup', { active: true });
        if (!still) void scene.panCamera(x, y, zoom, CLOSE_UP_MS);
        try {
            await play(hold, still);
        } finally {
            bus.emit('fair:caption', null);
        }
        if (!still && !stopped) {
            void scene.panCamera(home, GAME_HEIGHT / 2, 1, CLOSE_UP_MS);
            await hold(CLOSE_UP_MS);
        }
    } finally {
        bus.emit('fair:closeup', { active: false });
        if (stopped) {   // иначе прерванный проезд продолжит везти камеру
            camera.resetFX();
            camera.setZoom(1);
        }
        scene.releaseCamera();
    }
}

const CLOSE_UP_MS = 900;
const RIDE_LINE_MS = 4200;
const RIDE_TALKS = 3;
let rides = 0;

/** Ксюша со шпицем проезжают перед нами, разговоры чередуются. */
registerCutscene('fair_carousel_ride', async (scene, skipped) => {
    const { fairMotion, spitz } = scene;
    if (!fairMotion) return;
    const talk = rides++ % RIDE_TALKS + 1;
    const spitzWasVisible = !!spitz?.visible;
    await closeUp(scene, skipped, [CAROUSEL.x, 548, 1.95], async hold => {
        const guests = ['guest1', 'guest2'].map(id => scene.getSprite(id)).filter(guest => guest?.visible);
        for (const guest of guests) guest?.setVisible(false);
        scene.setKsyushaHidden(true);
        spitz?.setVisible(false);
        fairMotion.ride(true, 2 * RIDE_LINE_MS);
        scene.playSfx('sfx_bell_1');
        try {
            for (const line of [1, 2]) {
                bus.emit('fair:caption', `fair.carousel.ride.${talk}.${line}`);
                if (!await hold(RIDE_LINE_MS)) return;
            }
        } finally {
            fairMotion.ride(false);
            for (const guest of guests) guest?.setVisible(true);
            scene.setKsyushaHidden(false);
            if (spitzWasVisible) spitz?.setVisible(true);
        }
    });
});

type Puppet = 'child' | 'ghost' | 'moroz';
interface Act { key: string; cast: Partial<Record<Puppet, number>>; bark?: boolean }

/** Доски сцены на фоне задворок: где стоят куклы и низ занавеса над серединой, откуда свисают нитки. */
const STAGE = { x: 2215, floor: 636, depth: 760 } as const;
// Высота фигуры и места крепления нитей от подошв (левая рука, макушка, правая рука).
const PUPPETS = {
    child: { height: 169, ties: [0.51, 0.94, 0.49] },
    ghost: { height: 166, ties: [0.65, 0.96, 0.66] },
    moroz: { height: 191, ties: [0.55, 0.97, 0.62] },
} as const;
const ACT_MS = 4200;
const SHOW: readonly Act[] = [
    { key: 'fair.show.1', cast: { child: 2090 } },
    { key: 'fair.show.2', cast: { child: 2060, ghost: 2330 }, bark: true },
    { key: 'fair.show.3', cast: { child: 2060, ghost: 2390 }, bark: true },
    { key: 'fair.show.4', cast: { child: 2090, ghost: 2330 } },
    { key: 'fair.show.5', cast: { child: 2060, ghost: 2215, moroz: 2370 } },
];
const SHOW_SHORT: readonly Act[] = [
    { key: 'fair.show.again.1', cast: { child: 2060, ghost: 2330 }, bark: true },
    { key: 'fair.show.again.2', cast: { child: 2060, ghost: 2215, moroz: 2370 } },
];

function puppetShow(acts: readonly Act[]) {
    return (scene: LevelScene, skipped: Promise<void>) => closeUp(scene, skipped, [STAGE.x, 505, 1.85], async (hold, still) => {
        const strings = scene.add.graphics().setDepth(STAGE.depth - 1);
        const cast = new Map<Puppet, { puppet: GameObjects.Sprite; shadow: GameObjects.Image }>();
        const swing = () => {
            strings.clear();
            for (const [name, { puppet, shadow }] of cast) {
                const lift = Math.max(0, STAGE.floor - puppet.y);
                shadow.setPosition(puppet.x, STAGE.floor).setAlpha(puppet.alpha * 0.52 / (1 + lift / 24));
                strings.lineStyle(1.2, 0xffe6af, 0.65 * puppet.alpha);
                for (const [i, up] of PUPPETS[name].ties.entries()) {
                    const side = i - 1;
                    const x = puppet.x + side * puppet.displayWidth * 0.42;
                    const top = puppet.x + side * 44;
                    const offset = Math.abs(top - STAGE.x);
                    const hem = 280 + Math.min(50, offset) + Math.max(0, offset - 110) * 0.46;
                    strings.lineBetween(top, hem, x, puppet.y - puppet.displayHeight * up);
                }
            }
        };
        scene.events.on('postupdate', swing);
        scene.playSfx('sfx_bell_2');
        try {
            for (const act of acts) {
                for (const [name, x] of Object.entries(act.cast) as [Puppet, number][]) {
                    const puppet = cast.get(name)?.puppet;
                    if (puppet) {
                        if (still) puppet.x = x;
                        else if (puppet.x !== x) {
                            scene.tweens.add({ targets: puppet, x, duration: 700, ease: 'Sine.easeInOut' });
                            scene.tweens.add({ targets: puppet, y: STAGE.floor - (act.bark ? 35 : 12), duration: 350, yoyo: true, ease: 'Sine.easeInOut' });
                        }
                    } else if (scene.textures.exists(`fair_puppet_${name}`)) {
                        const added = scene.add.sprite(x, STAGE.floor, `fair_puppet_${name}`).setOrigin(0.5, 1).setDepth(STAGE.depth);
                        added.setScale(PUPPETS[name].height / added.frame.realHeight);
                        if (!still) {
                            added.y -= 68;
                            added.setAlpha(0).play(`fair_puppet_${name}_loop`);
                            scene.tweens.add({ targets: added, alpha: 1, duration: 240 });
                            scene.tweens.add({ targets: added, y: STAGE.floor, duration: 680, ease: 'Back.easeOut' });
                        }
                        const shadow = createContactShadow(scene, 0x552235, 118, 18).setDepth(STAGE.depth - 2).setVisible(true);
                        cast.set(name, { puppet: added, shadow });
                    }
                }
                if (act.bark && scene.spitz?.visible) {
                    scene.playSfx('sfx_spitz_bark');
                    void scene.playSpitzAction(scene.spitz, 'bark');
                }
                bus.emit('fair:caption', act.key);
                if (!await hold(ACT_MS)) return;
            }
        } finally {
            scene.events.off('postupdate', swing);
            strings.destroy();
            for (const { puppet, shadow } of cast.values()) {
                shadow.destroy();
                scene.tweens.killTweensOf(puppet);
                puppet.destroy();
            }
        }
    });
}

/** Кукольный театр на задворках; второй и следующие разы — коротко. */
registerCutscene('fair_puppet_show', puppetShow(SHOW));
registerCutscene('fair_puppet_show_short', puppetShow(SHOW_SHORT));
