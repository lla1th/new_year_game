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
const PAPERS_MS = 1900;

/** Двор, первый приход: из арки вылетают бумаги Кондитера. */
registerCutscene('factory_papers', async (scene, skipped) => {
    const door = scene.map.points.hall_door;
    if (!door || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const sheets = Array.from({ length: PAPERS }, (_, i) => {
        const sheet = scene.add.rectangle(door.x, door.y - 90, 26, 34, 0xfff6e2).setDepth(door.y + 400).setVisible(false);
        const side = i % 2 ? 1 : -1;
        // Один листок зацепится за бант коробки, рядом с будущей находкой.
        const ribbon = i === 1;
        const spread = ribbon ? 1640 - door.x : side * (60 + i * 26);
        const drop = ribbon ? 705 - door.y : 60 + (i % 5) * 45;
        const delay = i * 55;
        const flight = scene.tweens.addCounter({
            from: 0, to: 1, delay, duration: PAPERS_MS - PAPERS * 55,
            onUpdate: tween => {
                const t = tween.getValue() ?? 1;
                sheet.setVisible(true)
                    .setPosition(door.x + spread * t, door.y - 90 + (drop + 90) * t * t - Math.sin(Math.PI * t) * (110 + i % 4 * 30))
                    .setAngle(side * t * (200 + i * 25))
                    .setScale(0.6 + 0.6 * t, (0.6 + 0.6 * t) * (0.35 + 0.65 * Math.abs(Math.cos(t * 7 + i))))
                    .setAlpha(ribbon ? 1 : Math.min(1, (1 - t) * 5));
            },
        });
        return { sheet, flight, ribbon };
    });
    await Promise.race([skipped, new Promise<void>(resolve => { scene.time.delayedCall(PAPERS_MS, resolve); })]);
    for (const { sheet, flight, ribbon } of sheets) {
        flight.remove();
        if (ribbon) sheet.setPosition(1640, 705).setAngle(-20).setScale(1).setVisible(true);
        else sheet.destroy();
    }
});
