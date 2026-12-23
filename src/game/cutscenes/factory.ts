import type { FactoryPart } from '../scenes/factoryMotion';
import { registerCutscene } from '../scenes/registry';
import { GAME_HEIGHT, GAME_WIDTH } from '../data/types';

/** Что включается, сколько едет камера и сколько машину показывают. Вместе с возвратом — около 6 с. */
const BEATS: readonly { part: FactoryPart; pan: number; hold: number; sfx?: string }[] = [
    { part: 'glaze', pan: 400, hold: 1000, sfx: 'sfx_glaze_flow' },
    { part: 'ovens', pan: 700, hold: 1300 },
    { part: 'belt', pan: 1700, hold: 1800, sfx: 'sfx_factory_door' },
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
