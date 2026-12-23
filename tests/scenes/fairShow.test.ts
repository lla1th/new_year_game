import { afterEach, expect, test, vi } from 'vitest';
import '../../src/game/cutscenes/fair';
import { getCutscene } from '../../src/game/scenes/registry';
import type { LevelScene } from '../../src/game/scenes/LevelScene';

afterEach(() => vi.unstubAllGlobals());

function makeScene({ instant = true, reduced = false } = {}) {
  vi.stubGlobal('window', { matchMedia: () => ({ matches: reduced }) });
  const log: string[] = [];
  let alive = 0;   // подписи, куклы и нитки, которые ещё на сцене
  const thing = () => {
    alive++;
    const t: Record<string, unknown> = { x: 0, y: 0, displayHeight: 200, displayWidth: 160, frame: { realHeight: 400 }, destroy: () => { alive--; } };
    for (const m of ['setOrigin', 'setDepth', 'setAlpha', 'setScale', 'setAngle', 'clear', 'lineStyle', 'lineBetween', 'play']) t[m] = () => t;
    return t;
  };
  const scene = {
    cameras: { main: { scrollX: 600, resetFX: () => log.push('resetFX'), setZoom: (z: number) => log.push(`zoom:${z}`) } },
    time: { now: 0, delayedCall: (_ms: number, done: () => void) => { if (instant) done(); } },
    events: { on: () => log.push('on'), off: () => log.push('off') },
    tweens: { add: () => {}, killTweensOf: () => {} },
    textures: { exists: () => true },
    add: { sprite: () => { log.push('puppet'); return thing(); }, graphics: thing },
    caption: (key: string) => { log.push(key); return thing(); },
    panCamera: (x: number, _y: number, zoom: number) => { log.push(`pan:${x}:${zoom}`); return Promise.resolve(); },
    releaseCamera: () => log.push('release'),
    setKsyushaHidden: (on: boolean) => log.push(`hidden:${on}`),
    playSfx: () => {},
    playSpitzAction: (_s: unknown, action: string) => { log.push(action); return Promise.resolve(); },
    spitz: { visible: true, setVisible (on: boolean) { this.visible = on; } },
    fairMotion: { ride: (on: boolean) => log.push(`ride:${on}`), update: () => {} },
  };
  const run = (name: string, skipped: Promise<void> = new Promise(() => {})) =>
    getCutscene(name)!(scene as unknown as LevelScene, skipped);
  return { log, scene, run, alive: () => alive };
}
const count = (log: string[], entry: string) => log.filter(l => l === entry).length;

test('катание: две реплики, потом Ксюша и шпиц снова на земле', async () => {
  const { log, scene, run, alive } = makeScene();
  await run('fair_carousel_ride');
  expect(log.filter(l => l.startsWith('fair.carousel.ride.'))).toHaveLength(2);
  expect(log.filter(l => l.startsWith('ride:'))).toEqual(['ride:true', 'ride:false']);
  expect(log.filter(l => l.startsWith('hidden:'))).toEqual(['hidden:true', 'hidden:false']);
  expect(scene.spitz.visible).toBe(true);
  expect(log.filter(l => l.startsWith('pan:')).at(-1)).toBe('pan:1560:1');
  expect(log.at(-1)).toBe('release');
  expect(alive()).toBe(0);
});

test('разговоры на карусели чередуются', async () => {
  const { log, run } = makeScene();
  for (let i = 0; i < 3; i++) await run('fair_carousel_ride');
  expect(new Set(log.filter(l => /ride\.\d\.1$/.test(l))).size).toBe(3);
});

test.each(['fair_carousel_ride', 'fair_puppet_show'])('%s: пропуск возвращает камеру и убирает всё со сцены', async name => {
  const { log, scene, run, alive } = makeScene({ instant: false });
  await run(name, Promise.resolve());
  expect(count(log, 'resetFX')).toBe(1);
  expect(count(log, 'zoom:1')).toBe(1);
  expect(count(log, 'release')).toBe(1);
  expect(scene.spitz.visible).toBe(true);
  expect(count(log, 'hidden:true')).toBe(count(log, 'hidden:false'));
  expect(count(log, 'on')).toBe(count(log, 'off'));
  expect(alive()).toBe(0);
});

test('спектакль: три куклы, шпиц лает на Духа, повтор короче', async () => {
  const full = makeScene(), short = makeScene();
  await full.run('fair_puppet_show');
  await short.run('fair_puppet_show_short');
  expect(count(full.log, 'puppet')).toBe(3);
  expect(count(full.log, 'bark')).toBeGreaterThan(0);
  expect(full.log.filter(l => l.startsWith('fair.show.'))).toHaveLength(5);
  expect(short.log.filter(l => l.startsWith('fair.show.'))).toHaveLength(2);
  expect(full.alive()).toBe(0);
});

test('при уменьшенном движении камера стоит на месте', async () => {
  const { log, run } = makeScene({ reduced: true });
  await run('fair_puppet_show');
  expect(log.some(l => l.startsWith('pan:'))).toBe(false);
  expect(log.at(-1)).toBe('release');
});
