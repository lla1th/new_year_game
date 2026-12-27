import { afterEach, expect, test, vi } from 'vitest';
import '../../src/game/cutscenes/squareTricks';
import { getAnim } from '../../src/game/scenes/registry';
import type { LevelScene } from '../../src/game/scenes/LevelScene';

afterEach(() => vi.unstubAllGlobals());

function makeScene(reduced = false) {
  vi.stubGlobal('window', { matchMedia: () => ({ matches: reduced }) });
  const log: string[] = [];
  const throws: number[][] = [];
  let alive = 0;
  const thing = () => {
    alive++;
    const t: Record<string, unknown> = { frame: { realWidth: 200, realHeight: 200 }, destroy: () => { alive--; } };
    for (const m of ['setOrigin', 'setDepth', 'setAlpha', 'setScale', 'setX', 'setY', 'setCrop', 'setPosition', 'setFrame', 'setFlipX', 'setStrokeStyle']) t[m] = () => t;
    return t;
  };
  const snowman = { x: 724, y: 866, depth: 866, displayHeight: 390, active: true, visible: true, setVisible (on: boolean) { this.visible = on; log.push(`snowman:${on}`); } };
  const spitz = { x: 1100, y: 940, depth: 940, visible: true, setY (y: number) { this.y = y; } };
  const scene = {
    textures: { exists: () => true },
    add: { image: () => { log.push('image'); return thing(); }, circle: (x: number, y: number, radius: number) => {
      if (radius === 13) throws.push([Math.round(x), Math.round(y)]);
      log.push('circle'); return thing();
    } },
    time: { delayedCall: (_ms: number, done: () => void) => done() },
    tweens: { addCounter: (c: { onUpdate: (t: { getValue: () => number }) => void; onComplete: () => void }) => {
      for (const v of [0, 0.5, 1]) c.onUpdate({ getValue: () => v });
      c.onComplete();
    } },
    getSprite: () => snowman, playSfx: () => {}, spitz,
    playSpitzAction: async (_s: unknown, action: string) => { log.push(action); },
  };
  return { log, throws, snowman, spitz, alive: () => alive, play: (name: string) => getAnim(name)!(scene as unknown as LevelScene) };
}
const settle = () => new Promise(resolve => setTimeout(resolve));

test('снежок вылетает из вытянутой руки четвёртого кадра в сторону шпица', async () => {
  for (const dir of [-1, 1]) {
    const { throws, spitz, snowman, play } = makeScene();
    spitz.x = snowman.x + dir * 350;
    await play('square_snowballs');
    expect(throws).toHaveLength(3);
    for (const [x, y] of throws) {
      expect((x - snowman.x) * dir).toBeCloseTo(140, -1);
      expect(snowman.y - y).toBeCloseTo(180, -1);
    }
  }
});

test('снежки: два мимо, третий в нос; Морковкин и шпиц остаются на местах', async () => {
  const { log, snowman, spitz, alive, play } = makeScene();
  await play('square_snowballs');
  await settle();
  expect(log.filter(l => ['bark', 'sneeze'].includes(l))).toEqual(['bark', 'bark', 'sneeze']);
  expect(snowman.visible).toBe(true);
  expect(spitz.y).toBe(940);
  expect(alive()).toBe(0);
});

test.each(['square_roof_snow', 'square_window_cat', 'square_window_dance', 'square_window_cake'])('%s ничего не оставляет на экране', async name => {
  const { spitz, alive, play } = makeScene();
  await play(name);
  await settle();
  expect(alive()).toBe(0);
  expect(spitz.y).toBe(940);
});

test('при уменьшенном движении снег и снежки не летают', async () => {
  const { log, play } = makeScene(true);
  await play('square_roof_snow');
  await play('square_snowballs');
  expect(log).toEqual(['sneeze']);
});
