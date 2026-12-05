import { readdirSync, readFileSync } from 'node:fs';
import { test, expect } from 'vitest';
import { parseTiledMap } from '../../src/game/map/parseTiledMap';
import { depthScaleAt } from '../../src/game/systems/depthScale';
import { NavGrid } from '../../src/game/nav/NavGrid';
import { hitTestHotspots } from '../../src/game/systems/hotspots';
import { pointInPolygon } from '../../src/game/nav/geometry';
import { backgroundContour } from '../../src/game/scenes/interactionContours';
import { shadowSighting } from '../../src/game/systems/shadowSightings';

const read = (p: string) => JSON.parse(readFileSync(new URL(`../../public/${p}`, import.meta.url), 'utf8'));
const ru: Record<string, string> = read('data/texts/ru.json');
const assets: { entries: { key: string }[] } = read('data/assets.json');
const names: Record<string, string> = read('data/characters.json').names;
const assetKeys = new Set(assets.entries.map(e => e.key));
const mapFiles = readdirSync(new URL('../../public/assets/maps/', import.meta.url)).filter(f => f.endsWith('.json') && f !== 'stub.json');
const maps = mapFiles.map(f => ({ f, map: parseTiledMap(read(`assets/maps/${f}`)) }));
const residents = (m: ReturnType<typeof parseTiledMap>) =>
  m.sprites.filter(s => (s.speaker ?? s.name) in names && !['ksyusha', 'spitz'].includes(s.speaker ?? s.name));
// Замерший Брюзгин на кровати — отдельная неподвижная поза; он говорит сидя в ресторане.
const speakingResidents = (m: ReturnType<typeof parseTiledMap>) => residents(m).filter(s => !s.frozenUntil || s.anim);

test('панорамы: ширина сцены по плану (площадь 3840, пять экранов по 2880, остальные 1920)', () => {
  const wide: Record<string, number> = { 'square.json': 3840, 'train_dining.json': 2880, 'fair_entrance.json': 2880, 'factory_hall.json': 2880, 'station_platform.json': 2880 };
  for (const { f, map } of maps) expect(map.widthPx, f).toBe(wide[f] ?? 1920);
});

test('нет «шеренги»: рядом по горизонтали не больше двух жителей', () => {
  for (const { f, map } of maps) {
    const rs = residents(map);
    for (const a of rs) {
      const near = rs.filter(b => b !== a && !(b.pos.x === a.pos.x && b.pos.y === a.pos.y) && Math.abs(b.pos.y - a.pos.y) < 40 && Math.abs(b.pos.x - a.pos.x) < 300);
      expect(near.length, `${f}: ${a.name}`).toBeLessThanOrEqual(1);
    }
  }
});

test('у каждого жителя есть кадровые записи _idle и _talk в assets.json', () => {
  for (const { f, map } of maps) for (const s of speakingResidents(map)) {
    const base = s.anim ?? s.name;
    expect(assetKeys.has(`${base}_idle`), `${f}: ${base}_idle`).toBe(true);
    expect(assetKeys.has(`${base}_talk`), `${f}: ${base}_talk`).toBe(true);
  }
});

test('маршрут ходячих: точки проходимы и лежат в пределах сцены', () => {
  for (const { f, map } of maps) {
    const nav = new NavGrid(map.walkable, map.blockers, 16, map.widthPx, 1080);
    for (const s of map.sprites.filter(x => x.route)) {
      expect(s.route!.length, `${f}:${s.name}`).toBeGreaterThanOrEqual(2);
      for (const r of s.route!) expect(nav.isWalkable(map.points[r]), `${f}:${s.name}:${r}`).toBe(true);
    }
  }
});

test('у каждого жителя есть реплики мимоходом (≥ 2 варианта)', () => {
  for (const { f, map } of maps) for (const s of speakingResidents(map)) {
    expect(s.ambient, `${f}: ${s.name} ambient`).toBeDefined();
    const n = [1, 2, 3].filter(i => ru[`${s.ambient}.${i}`] !== undefined).length;
    expect(n, `${f}: ${s.name}`).toBeGreaterThanOrEqual(2);
  }
});

test('Кондитер и Самоварова ходят по маршруту', () => {
  const dining = maps.find(m => m.f === 'train_dining.json')!.map;
  const factory = maps.find(m => m.f === 'factory_hall.json')!.map;
  expect(dining.sprites.find(s => s.name === 'samovarova')!.route).toEqual(['samovarova_a', 'samovarova_b']);
  expect(factory.sprites.find(s => s.name === 'konditer')!.route).toEqual(['konditer_oven', 'konditer_desk']);
});

test('объекты не за пределами сцены', () => {
  for (const { f, map } of maps) {
    for (const s of map.sprites) expect(s.pos.x, `${f}:${s.name}`).toBeLessThanOrEqual(map.widthPx);
    for (const h of map.hotspots) for (const p of h.shape) expect(p.x, `${f}:${h.id}`).toBeLessThanOrEqual(map.widthPx);
  }
});

test('клик по сугробу у сарая не перехватывают скрытые генератор и рубильник', () => {
  const { hotspots } = maps.find(m => m.f === 'fair_backyard.json')!.map;
  const generator = { x: 430, y: 610 };
  const lever = { x: 618, y: 555 };
  const dug = (flag: string) => flag === 'FAIR_SHED_DUG';
  expect(hitTestHotspots(hotspots, generator, () => false)?.id).toBe('shed');
  expect(hitTestHotspots(hotspots, { x: 440, y: 760 }, () => false)?.id).toBe('shed');
  expect(hitTestHotspots(hotspots, lever, () => false)).toBeNull();
  expect(hitTestHotspots(hotspots, generator, dug)?.id).toBe('generator');
  expect(hitTestHotspots(hotspots, lever, dug)?.id).toBe('lever');
  expect(hitTestHotspots(hotspots, { x: 440, y: 760 }, dug)).toBeNull();
});

test('левая половина верстака в Часовне кликабельна и входит в контур подсветки', () => {
  const map = maps.find(m => m.f === 'chapel.json')!.map;
  const vise = { x: 405, y: 679 };
  expect(hitTestHotspots(map.hotspots, vise, () => false)?.id).toBe('bench');
  expect(pointInPolygon(vise, backgroundContour(map.background, 'bench', map.widthPx)!)).toBe(true);
});

test('указатель «Дом Ксюши» стоит в стороне от пробки', () => {
  const { hotspots, sprites } = maps.find(m => m.f === 'square.json')!.map;
  const sign = sprites.find(s => s.name === 'home_sign')!;
  const cork = sprites.find(s => s.name === 'bench_cork')!;
  expect(cork.texture).toBe('prop_champagne_cork');
  expect(Math.abs(sign.pos.x - cork.pos.x)).toBeGreaterThan(115);
  expect(hitTestHotspots(hotspots, cork.pos, () => false)?.id).toBe('bench');
});

test('тень на площади проходит между укрытиями с обеих сторон переулка', () => {
  const encounter = shadowSighting('SQUARE', 'square')!;
  for (const spot of encounter.spots) {
    expect(spot.pose).toBe('walk');
    expect(Math.min(spot.fromX, spot.feet.x)).toBeLessThan(spot.opening.left);
    expect(Math.max(spot.fromX, spot.feet.x)).toBeGreaterThan(spot.opening.right);
  }
});

test('при возврате с ярмарки, из Часовни и из цеха Ксюша выходит к нужному проходу площади', () => {
  const { hotspots, points } = maps.find(m => m.f === 'square.json')!.map;
  for (const [screen, id] of [['entrance', 'to_fair'], ['chapel', 'to_chapel'], ['hall', 'to_factory']]) {
    const spawn = points[`spawn_from_${screen}`];
    const gate = hotspots.find(h => h.id === id)!.approach;
    expect(spawn, screen).toBeDefined();
    expect(Math.hypot(spawn.x - gate.x, spawn.y - gate.y), screen).toBeLessThan(140);
    expect(points[`spitz_from_${screen}`], screen).toBeDefined();
  }
});

test('после выхода с площади на домашнюю улицу игрок появляется у городской арки', () => {
  const { hotspots, points } = maps.find(m => m.f === 'home_street.json')!.map;
  const exit = hotspots.find(h => h.id === 'to_square')!.approach;
  expect(points.spawn_from_square).toBeDefined();
  expect(Math.abs(points.spawn_from_square.x - exit.x)).toBeLessThan(100);
  expect(points.spitz_from_square).toBeDefined();
});

test('Мармеладыч на ящике виден перед конвейером и поворачивается к Ксюше', () => {
  const { sprites } = maps.find(m => m.f === 'factory_hall.json')!.map;
  const hiding = sprites.find(s => s.name === 'marmeladych')!;
  const chewing = sprites.find(s => s.name === 'marmeladych_chew')!;
  expect(chewing.depthY).toBeGreaterThan(hiding.depthY);
  expect(chewing.canTurn).toBe(true);
});

test('на проходимых экранах масштаб уменьшается с глубиной по всей ширине', () => {
  for (const { f, map } of maps) {
    if (f === 'home_party.json' || f === 'test.json') continue;
    const ys = map.walkable.flatMap(poly => poly.map(p => p.y));
    const top = Math.min(...ys);
    const bottom = Math.max(...ys);
    for (const x of [map.widthPx / 4, map.widthPx / 2, 3 * map.widthPx / 4]) {
      expect(depthScaleAt(map.depthScale, { x, y: top }), f).toBeLessThan(depthScaleAt(map.depthScale, { x, y: bottom }));
    }
    const y = (top + bottom) / 2;
    expect(depthScaleAt(map.depthScale, { x: 0, y }), f).toBe(depthScaleAt(map.depthScale, { x: map.widthPx, y }));
  }
});

test('преграды оставляют проход от точек появления к каждому хотспоту', () => {
  for (const { f, map } of maps) {
    const nav = new NavGrid(map.walkable, map.blockers, 16, map.widthPx, 1080);
    for (const [name, spawn] of Object.entries(map.points)) {
      if (!name.startsWith('spawn')) continue;
      for (const { id, approach } of map.hotspots) {
        expect(nav.isWalkable(approach), `${f}:${id}`).toBe(true);
        if (spawn.x === approach.x && spawn.y === approach.y) continue;
        expect(nav.findPath(spawn, approach).at(-1), `${f}:${name} → ${id}`).toEqual(approach);
      }
    }
  }
});
