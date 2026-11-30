import { test, expect } from 'vitest';
import { buildTiledMap, rect, type MapSpec } from '../../tools/mapSpec';
import { parseTiledMap } from '../../src/game/map/parseTiledMap';
import { NavGrid } from '../../src/game/nav/NavGrid';

const spec: MapSpec = {
  levelId: 'FAIR', background: 'w1_gate_bg', pixelArt: true, footsteps: 'snow', music: 'mus_town',
  walkable: [rect(100, 600, 1700, 300)],
  hotspots: [{ id: 'gate', shape: rect(1500, 400, 200, 300), approach: { x: 1450, y: 700 }, facing: 'dr', cursor: 'hand' }],
  points: { spawn: { x: 300, y: 750 }, spitz: { x: 200, y: 760 } },
};

test('generated map round-trips through parseTiledMap', () => {
  const m = parseTiledMap(buildTiledMap(spec));
  expect(m.levelId).toBe('FAIR');
  expect(m.hotspots.map(h => h.id)).toEqual(['gate']);
  expect(m.hotspots[0].shape).toEqual(rect(1500, 400, 200, 300));
  expect(m.points.spawn).toEqual({ x: 300, y: 750 });
  expect(new NavGrid(m.walkable, m.blockers).isWalkable(m.points.spawn)).toBe(true);
});
test('a spawn point outside the walkable area is rejected', () => {
  expect(() => buildTiledMap({ ...spec, points: { spawn: { x: 5, y: 5 } } })).toThrow(/spawn/);
});
test('blockers, sprites and hotspot flags are preserved', () => {
  const m = parseTiledMap(buildTiledMap({
    ...spec,
    blockers: [rect(800, 650, 100, 100)],
    sprites: [{ name: 'lamp', texture: 'lamp', pos: { x: 1200, y: 640 }, depthY: 650 }],
    hotspots: [{ ...spec.hotspots[0], enabledIf: 'FAIR_LIT', hiddenIf: 'SLEIGH_MOVED' }],
  }));
  expect(m.blockers).toHaveLength(1);
  expect(m.sprites[0]).toEqual({ name: 'lamp', texture: 'lamp', pos: { x: 1200, y: 640 }, depthY: 650 });
  expect(m.hotspots[0].enabledIf).toBe('FAIR_LIT');
  expect(m.hotspots[0].hiddenIf).toBe('SLEIGH_MOVED');
});

test('sprite frozenUntil survives build → parse', async () => {
  const { buildTiledMap } = await import('../../tools/mapSpec');
  const { parseTiledMap } = await import('../../src/game/map/parseTiledMap');
  const m = parseTiledMap(buildTiledMap({ ...spec, sprites: [{ name: 'sveta', texture: 't', pos: { x: 900, y: 800 }, depthY: 800, frozenUntil: 'SVETA_THAWED' }] }));
  expect(m.sprites[0].frozenUntil).toBe('SVETA_THAWED');
});

test('«rig» в карте игнорируется — в SpriteDef нет такого ключа', async () => {
  const { buildTiledMap } = await import('../../tools/mapSpec');
  const { parseTiledMap } = await import('../../src/game/map/parseTiledMap');
  const raw = buildTiledMap({ ...spec, sprites: [{ name: 'snail', texture: 'snail_body', pos: { x: 900, y: 800 }, depthY: 800 }] });
  for (const layer of raw.layers as { objects?: { name: string; properties?: unknown[] }[] }[]) {
    for (const o of layer.objects ?? []) if (o.name === 'snail') o.properties?.push({ name: 'rig', type: 'string', value: 'snail' });
  }
  const m = parseTiledMap(raw);
  expect(m.sprites[0]).not.toHaveProperty('rig');
});

test('showIf/hideIf и второй фон переживают build → parse', async () => {
  const { buildTiledMap } = await import('../../tools/mapSpec');
  const { parseTiledMap } = await import('../../src/game/map/parseTiledMap');
  const m = parseTiledMap(buildTiledMap({ ...spec, backgroundIf: { flag: 'FAIR_LIT', key: 'bg_lit' },
    sprites: [{ name: 'hook', texture: 't', pos: { x: 900, y: 800 }, depthY: 800, showIf: 'FAIR_LIT', hideIf: 'SLEIGH_MOVED' }] }));
  expect(m.backgroundIf).toEqual({ flag: 'FAIR_LIT', key: 'bg_lit' });
  expect([m.sprites[0].showIf, m.sprites[0].hideIf]).toEqual(['FAIR_LIT', 'SLEIGH_MOVED']);
});

test('мизансцена жителя: anim/speaker/canTurn/route/ambient переживают build → parse', () => {
  const m = parseTiledMap(buildTiledMap({
    ...spec,
    points: { ...spec.points, a: { x: 400, y: 700 }, b: { x: 900, y: 700 } },
    sprites: [{ name: 'nika_bar', texture: 't', pos: { x: 900, y: 800 }, depthY: 800, anim: 'nika_pour', speaker: 'nika', canTurn: true, route: ['a', 'b'], ambient: 'ambient.nika' }],
  }));
  expect(m.sprites[0]).toMatchObject({ anim: 'nika_pour', speaker: 'nika', canTurn: true, route: ['a', 'b'], ambient: 'ambient.nika' });
});
test('route с неизвестной точкой — ошибка', () => {
  const raw = buildTiledMap({ ...spec, sprites: [{ name: 'x', texture: 't', pos: { x: 900, y: 800 }, depthY: 800, route: ['nope'] }] });
  expect(() => parseTiledMap(raw)).toThrow(/route point "nope"/);
});

test('ширина панорамы: по умолчанию 1920, width 2880 → widthPx 2880', () => {
  expect(parseTiledMap(buildTiledMap(spec)).widthPx).toBe(1920);
  const m = parseTiledMap(buildTiledMap({ ...spec, width: 2880 }));
  expect(m.widthPx).toBe(2880);
});
