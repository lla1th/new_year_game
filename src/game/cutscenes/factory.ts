import type { Scene } from 'phaser';
import type { FactoryPart } from '../scenes/factoryMotion';
import { registerCutscene } from '../scenes/registry';
import { GAME_HEIGHT, GAME_WIDTH } from '../data/types';

/** Что включается, сколько едет камера и сколько машину показывают. Вместе с возвратом — около 6 с. */
const BEATS: readonly { part: FactoryPart; pan: number; hold: number; sfx?: string }[] = [
    { part: 'glaze', pan: 400, hold: 1000, sfx: 'sfx_glaze_flow' },
    { part: 'ovens', pan: 700, hold: 1300 },
    { part: 'belt', pan: 1400, hold: 1800, sfx: 'sfx_pipe_rotate' },
    { part: 'boxes', pan: 300, hold: 900 },
];
const RETURN_MS = 700;

/** Запуск цеха от вентиля. Конечный вид задаёт флаг `FACTORY_VALVE_ON`, поэтому пропуск ничего не ломает. */
registerCutscene('factory_launch', async (scene, skipped) => {
    const motion = scene.factoryMotion;
    if (!motion) return;
    const camera = scene.cameras.main;
    const home = camera.scrollX + GAME_WIDTH / 2;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let stopped = false;
    void skipped.then(() => { stopped = true; });
    const hold = (ms: number) => Promise.race([skipped, new Promise<void>(resolve => { scene.time.delayedCall(ms, resolve); })]);

    motion.beginLaunch();
    try {
        for (const { part, pan, hold: ms, sfx } of BEATS) {
            if (sfx) scene.playSfx(sfx);
            motion.launch(part);
            if (!still) void scene.panCamera(motion.focusX(part), GAME_HEIGHT / 2, 1, pan);
            await hold(ms);
            if (stopped) return;
        }
        if (!still) {
            void scene.panCamera(home, GAME_HEIGHT / 2, 1, RETURN_MS);
            await hold(RETURN_MS);
        }
    } finally {
        motion.endLaunch();
        if (stopped) camera.resetFX();   // иначе прерванный проезд продолжит везти камеру
        scene.releaseCamera();
    }
});

const PAPERS = 14;
const OPEN_MS = 440;
const FLIGHT_MS = 1550;
const STAGGER_MS = 62;
const WINDOW_X = 1562;
const WINDOW_Y = 628;

/** Две средние створки правого окна двора. Петли стоят на боковых стойках рамы. */
function openWindow(scene: Scene, still: boolean) {
    // За воротами на исходном фоне уже нарисован цех. В окне виден фрагмент с фонарём.
    const room = scene.add.image(WINDOW_X, WINDOW_Y, 'bg_factory_yard')
        .setOrigin(1000 / GAME_WIDTH, 668 / GAME_HEIGHT).setDepth(-0.6)
        .setDisplaySize(GAME_WIDTH * 0.6, GAME_HEIGHT * 0.6).setTint(0x9aacf0);
    const sx = room.width / GAME_WIDTH, sy = room.height / GAME_HEIGHT;
    room.setCrop(910 * sx, 568 * sy, 180 * sx, 206 * sy);
    const frame = scene.add.graphics().setPosition(WINDOW_X, WINDOW_Y).setDepth(-0.5);
    const draw = (t: number) => {
        frame.clear();
        frame.lineStyle(5, 0x160f20).strokeRect(-54, -60, 108, 124);
        const angle = t * 2.45;
        for (const side of [-1, 1]) {
            const hinge = side * 54;
            const edge = hinge * (1 - Math.cos(angle));
            const lift = 12 * Math.sin(angle);
            frame.fillStyle(0x283550, 0.78)
                .fillTriangle(hinge, -60, edge, -60 - lift, edge, 64 + lift)
                .fillTriangle(hinge, -60, edge, 64 + lift, hinge, 64);
            frame.fillStyle(0x94bbf3, 0.15)
                .fillTriangle(hinge, -54, edge, -54 - lift, hinge, -17)
                .fillTriangle(edge, 12, hinge, 50, edge, 32);
            for (const [width, color] of [[10, 0x170f20], [6, 0x603842], [2, 0xad6d57]]) {
                frame.lineStyle(width, color)
                    .lineBetween(hinge, -60, edge, -60 - lift)
                    .lineBetween(hinge, 5, edge, 5)
                    .lineBetween(hinge, 64, edge, 64 + lift)
                    .lineBetween(edge, -60 - lift, edge, 64 + lift);
            }
            frame.fillStyle(0xd79c56).fillCircle(edge, 5, 3);
        }
    };
    if (still) { draw(1); return; }
    const opening = scene.tweens.addCounter({
        from: 0, to: 1, duration: OPEN_MS, ease: 'Sine.easeOut',
        onUpdate: tween => draw(tween.getValue() ?? 1),
    });
    return () => { opening.remove(); draw(1); };
}

/** Двор, первый приход: порыв распахивает окно и выносит бумаги Кондитера. */
registerCutscene('factory_papers', async (scene, skipped) => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finishOpening = openWindow(scene, still);
    const sheets = Array.from({ length: PAPERS }, (_, i) => {
        const sheet = scene.add.graphics().setDepth(1235).setVisible(false);
        sheet.fillStyle(0x382541, 0.45).fillRect(-12, -15, 27, 35);
        sheet.fillStyle(0xfff6e2).fillRect(-13, -17, 26, 34);
        sheet.fillStyle(0xad5743).fillRect(-9, -12, 12, 3);
        sheet.fillStyle(0x978784).fillRect(-9, -5, 18, 2).fillRect(-9, 0, 15, 2).fillRect(-9, 5, 17, 2);
        const side = i % 3 === 0 ? 1 : -1;
        // Один листок зацепится за бант коробки, рядом с будущей находкой.
        const ribbon = i === 1;
        const spread = ribbon ? 1640 - WINDOW_X : side * (95 + i * (side > 0 ? 16 : 43));
        const drop = ribbon ? 705 - WINDOW_Y : 260 + (i % 5) * 38;
        const flight = still ? undefined : scene.tweens.addCounter({
            from: 0, to: 1, delay: OPEN_MS + i * STAGGER_MS, duration: FLIGHT_MS,
            onUpdate: tween => {
                const t = tween.getValue() ?? 1;
                const arc = Math.sin(Math.PI * t);
                sheet.setVisible(true)
                    .setPosition(WINDOW_X + spread * t + arc * 40 * Math.sin(9 * t + i),
                        WINDOW_Y + drop * t * t - arc * (110 + i % 4 * 30))
                    .setAngle(ribbon ? 340 * t : side * t * (200 + i * 25))
                    .setScale(0.6 + 0.6 * t, (0.6 + 0.6 * t) * (0.35 + 0.65 * Math.abs(Math.cos(t * 7 + i))))
                    .setAlpha(ribbon ? 1 : Math.min(1, (1 - t) * 5));
            },
        });
        return { sheet, flight, ribbon };
    });
    const duration = OPEN_MS + (PAPERS - 1) * STAGGER_MS + FLIGHT_MS;
    if (!still) await Promise.race([skipped, new Promise<void>(resolve => { scene.time.delayedCall(duration, resolve); })]);
    finishOpening?.();
    for (const { sheet, flight, ribbon } of sheets) {
        flight?.remove();
        if (ribbon) sheet.setPosition(1640, 705).setAngle(-20).setScale(1).setVisible(true);
        else sheet.destroy();
    }
});
