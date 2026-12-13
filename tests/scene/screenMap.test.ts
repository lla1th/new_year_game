import { expect, test } from 'vitest';
import { harness, checkLevelData, readJson } from '../levels/harness';
import { screenMap } from '../../src/game/script/screenMap';
import { compileScreen } from '../../src/game/scene/compile';
import { defineScreen, sceneObject, rect } from '../../src/game/scene/define';
import type { LevelScript } from '../../src/game/script/types';
import { SQUARE } from '../../src/game/levels/SQUARE';

const demo = compileScreen(defineScreen({
  id: 'demo', district: 'SQUARE', background: 'bg', footsteps: 'snow', music: 'm',
  walkable: [rect(0, 0, 1920, 1080)], points: { spawn: [300, 900] },
  objects: {
    door: sceneObject({ at: [100, 200], click: { size: [40, 40] }, approach: { at: [0, 60], face: 'ul' },
      onInspect: async g => g.say('ksyusha', 'square.bench.take'),
      onUse: async g => { g.set('SQUARE_REACHED'); await g.say('ksyusha', 'square.bench.take'); } }),
  },
}));
const level: LevelScript = { levelId: 'SQUARE', firstScreen: 'demo', screens: { demo: demo.script } };

test('screenMap берёт встроенную карту и не читает JSON', () => {
  const never = () => { throw new Error('JSON не должен читаться'); };
  expect(screenMap(demo.script, never)).toEqual(demo.map);
});

test('смещение хотспота на маршруте сбрасывается при повторном входе', () => {
  const never = () => { throw new Error('JSON не должен читаться'); };
  const { hotspots: [hotspot] } = screenMap(demo.script, never);
  hotspot.shape[0].x += 100;
  hotspot.approach.x += 100;

  const { hotspots: [reloaded] } = screenMap(demo.script, never);
  expect(reloaded.shape[0]).toEqual({ x: 80, y: 160 });
  expect(reloaded.approach).toEqual({ x: 100, y: 260 });
});

test('screenMap для старого экрана читает JSON через переданную функцию', () => {
  const map = screenMap(SQUARE.screens.tree, readJson);
  expect(map.hotspots.length).toBeGreaterThan(0);
});

test('checkLevelData принимает экран нового формата', () => {
  checkLevelData(level, expect as never);
});

test('harness: click запускает onUse экрана нового формата', async () => {
  const h = harness(level);
  await h.click('door');
  expect(h.state.hasFlag('SQUARE_REACHED')).toBe(true);
  expect(h.log).toContain('say:ksyusha:square.bench.take');
});
