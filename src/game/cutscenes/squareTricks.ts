import { isPlaceholder } from '../assets/placeholder';
import type { LevelScene } from '../scenes/LevelScene';
import { registerAnim } from '../scenes/registry';

/** Необязательные мелочи площади: снег с крыши, силуэты в окнах, снежки с Морковкиным. */

const SNOW = 0xe4efff;
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const pause = (scene: LevelScene, ms: number) => new Promise<void>(resolve => { scene.time.delayedCall(ms, resolve); });

/** Ведёт счётчик от 0 до 1; заканчивается и тогда, когда экран закрыли. */
const run = (scene: LevelScene, duration: number, onUpdate: (t: number) => void) => new Promise<void>(resolve => {
    scene.tweens.addCounter({
        from: 0, to: 1, duration, onUpdate: tween => onUpdate(tween.getValue() ?? 1),
        onComplete: () => resolve(), onStop: () => resolve(),
    });
});

async function hop(scene: LevelScene): Promise<void> {
    const { spitz } = scene;
    if (!spitz?.visible || calm()) return;
    const ground = spitz.y;
    await run(scene, 320, t => { spitz.setY(ground - Math.sin(Math.PI * t) * 46); });
    spitz.setY(ground);
}

function puff(scene: LevelScene, x: number, y: number, depth: number, count = 10): void {
    for (let i = 0; i < count; i++) {
        const angle = Math.PI * (1 + i / (count - 1));
        const flake = scene.add.circle(x, y, 4 + i % 3 * 2, SNOW, 0.95).setDepth(depth);
        void run(scene, 420, t => {
            flake.setPosition(x + Math.cos(angle) * 60 * t, y + Math.sin(angle) * 34 * t + 26 * t * t).setAlpha(1 - t);
        }).then(() => flake.destroy());
    }
}

/** Снежная шапка маленького каменного дома: откуда съезжает и куда падает. */
const ROOF = { left: 945, right: 1115, y: 472, sag: 26, ground: 700 } as const;

registerAnim('square_roof_snow', async scene => {
    if (!calm()) {
        scene.playSfx('sfx_step_snow');
        const lumps = Array.from({ length: 16 }, (_, i) => {
            const x = ROOF.left + (ROOF.right - ROOF.left) * i / 15;
            const top = ROOF.y + ROOF.sag * ((i - 7.5) / 7.5) ** 2; // край крыши выгнут дугой
            const lump = scene.add.circle(x, top, 11 + i % 4 * 4, SNOW).setDepth(ROOF.ground);
            return run(scene, 620 + i % 5 * 70, t => {
                lump.setPosition(x + (i % 2 ? 8 : -8) * t, top + (ROOF.ground - top) * t * t);
            }).then(() => { lump.destroy(); puff(scene, x, ROOF.ground, ROOF.ground, 5); });
        });
        await Promise.all(lumps);
        scene.playSfx('sfx_step_snow');
        await hop(scene);
    }
    if (scene.spitz?.visible) await scene.playSpitzAction(scene.spitz, 'sneeze');
});

const SHADOWS = 'square_window_shadows';
/** Окна на фоне: кадр листа, левый край, подоконник, ширина окна и рост силуэта. */
const WINDOWS = {
    square_window_dance: { frame: 0, x: 2320, sill: 588, width: 90, height: 50 },
    square_window_cat: { frame: 1, x: 118, sill: 316, width: 72, height: 34 },
    square_window_cake: { frame: 2, x: 2740, sill: 446, width: 48, height: 52 },
} as const;

for (const [name, place] of Object.entries(WINDOWS)) {
    registerAnim(name, async scene => {
        if (!scene.textures.exists(SHADOWS) || isPlaceholder(SHADOWS)) return;
        const shadow = scene.add.image(0, place.sill, SHADOWS, place.frame).setOrigin(0, 1).setDepth(2).setAlpha(0.82);
        const scale = place.height / shadow.frame.realHeight;
        const width = shadow.frame.realWidth * scale;
        shadow.setScale(scale);
        const show = (x: number) => {
            // Видна только часть внутри рамы.
            const from = Math.max(0, place.x - x), to = Math.min(width, place.x + place.width - x);
            shadow.setX(x).setCrop(from / scale, 0, Math.max(0, to - from) / scale, shadow.frame.realHeight);
        };
        try {
            if (calm()) {
                show(place.x + (place.width - width) / 2);
                await pause(scene, 1500);
            } else {
                await run(scene, 2800, t => {
                    show(place.x - width + (place.width + width) * t);
                    shadow.setY(place.sill - Math.abs(Math.sin(t * Math.PI * 5)) * 2);
                });
            }
        } finally { shadow.destroy(); }
    });
}

const THROWS = 3;
const THROW_SHEET = 'snowman_snowball';

registerAnim('square_snowballs', async scene => {
    const snowman = scene.getSprite('snowman_cork');
    const { spitz } = scene;
    if (!snowman || !spitz?.visible || calm()) return;
    const right = spitz.x >= snowman.x;
    const drawn = scene.textures.exists(THROW_SHEET) && !isPlaceholder(THROW_SHEET);
    // У исходного листа Морковкина есть поля, у броска кадр обрезан по фигуре.
    const height = snowman.displayHeight * 0.75;
    const baseY = snowman.y - snowman.displayHeight * 0.04;
    const thrower = drawn ? scene.add.image(snowman.x, baseY, THROW_SHEET, 0).setOrigin(0.5, 1).setDepth(snowman.depth).setFlipX(!right) : undefined;
    if (thrower) {
        thrower.setScale(height / thrower.frame.realHeight);
        snowman.setVisible(false);
    }
    try {
        for (let i = 1; i <= THROWS; i++) {
            for (const frame of [0, 1, 2]) {
                thrower?.setFrame(frame);
                await pause(scene, 190);
            }
            thrower?.setFrame(3);
            scene.playSfx('sfx_step_snow');
            const caught = i === THROWS;
            const from = thrower
                ? { x: snowman.x + (right ? 1 : -1) * height * 0.48, y: baseY - height * 0.56 }
                : { x: snowman.x + (right ? 90 : -90), y: snowman.y - 190 };
            const to = { x: spitz.x, y: spitz.y - (caught ? 70 : 8) };
            const ball = scene.add.circle(from.x, from.y, 13, SNOW).setStrokeStyle(3, 0x4a5a86).setDepth(Math.max(snowman.depth, spitz.depth) + 1);
            const dodge = caught ? Promise.resolve() : pause(scene, 260).then(() => hop(scene));
            await run(scene, 480, t => ball.setPosition(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t - Math.sin(Math.PI * t) * 90));
            ball.destroy();
            puff(scene, to.x, to.y, spitz.depth + 1);
            await dodge;
            await scene.playSpitzAction(spitz, caught ? 'sneeze' : 'bark');
        }
    } finally {
        thrower?.destroy();
        if (snowman.active) snowman.setVisible(true);
    }
});
