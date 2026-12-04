import { readdirSync, readFileSync } from 'node:fs';
import { test, expect } from 'vitest';
import { parseTiledMap } from '../../src/game/map/parseTiledMap';
import { depthScaleAt } from '../../src/game/systems/depthScale';
import { NavGrid } from '../../src/game/nav/NavGrid';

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
