import { afterEach, expect, test, vi } from 'vitest';
import '../../src/game/cutscenes/factory';
import { getCutscene } from '../../src/game/scenes/registry';
import type { LevelScene } from '../../src/game/scenes/LevelScene';

afterEach(() => vi.unstubAllGlobals());

function makeScene({ instant = true, reduced = false } = {}) {
  vi.stubGlobal('window', { matchMedia: () => ({ matches: reduced }) });
  const log: string[] = [];
  const scene = {
    cameras: { main: { scrollX: 600, resetFX: () => log.push('resetFX') } },
    time: { delayedCall: (_ms: number, done: () => void) => { if (instant) done(); } },
    panCamera: (x: number) => { log.push(`pan:${x}`); return Promise.resolve(); },
    releaseCamera: () => log.push('release'),
    playSfx: (key: string) => log.push(key),
    factoryMotion: {
      beginLaunch: () => log.push('begin'), launch: (part: string) => log.push(part), endLaunch: () => log.push('end'),
      focusX: () => 1000,
    },
  };
  return { log, run: (skipped: Promise<void>) => getCutscene('factory_launch')!(scene as unknown as LevelScene, skipped) };
}
const parts = (log: string[]) => log.filter(l => ['begin', 'glaze', 'ovens', 'belt', 'boxes', 'end', 'release'].includes(l));

test('машины включаются по очереди, камера возвращается к Ксюше', async () => {
  const { log, run } = makeScene();
  await run(new Promise(() => {}));
  expect(parts(log)).toEqual(['begin', 'glaze', 'ovens', 'belt', 'boxes', 'end', 'release']);
  expect(log.filter(l => l.startsWith('pan:')).at(-1)).toBe('pan:1560');
});

test('пропуск посреди запуска: цех работает, камера отпущена ровно один раз', async () => {
  const { log, run } = makeScene({ instant: false });
  await run(Promise.resolve());
  expect(log.filter(l => l === 'end')).toHaveLength(1);
  expect(log.filter(l => l === 'release')).toHaveLength(1);
  expect(log).toContain('resetFX');
  expect(log).not.toContain('boxes');
});

test('при уменьшенном движении камера не ездит', async () => {
  const { log, run } = makeScene({ reduced: true });
  await run(new Promise(() => {}));
  expect(log.some(l => l.startsWith('pan:'))).toBe(false);
  expect(parts(log).at(-1)).toBe('release');
});
