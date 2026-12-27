import { readdirSync, readFileSync } from 'node:fs';
import { test, expect } from 'vitest';
import { parseTiledMap } from '../../src/game/map/parseTiledMap';
import { depthScaleAt } from '../../src/game/systems/depthScale';
import { NavGrid } from '../../src/game/nav/NavGrid';
import { hitTestHotspots } from '../../src/game/systems/hotspots';
import { pointInPolygon } from '../../src/game/nav/geometry';
import { backgroundContour } from '../../src/game/scenes/interactionContours';
import { SHADOW_HEIGHT, shadowSighting } from '../../src/game/systems/shadowSightings';
import squareScreen from '../../src/scenes/square/square';
import stationPlatform from '../../src/scenes/station/platform';
import fairBackyard from '../../src/scenes/fair/backyard';
import factoryStorage from '../../src/scenes/factory/storage';
import forestPath from '../../src/scenes/forest/path';
import { isSpriteShown } from '../../src/game/systems/spriteRules';

const read = (p: string) => JSON.parse(readFileSync(new URL(`../../public/${p}`, import.meta.url), 'utf8'));
const ru: Record<string, string> = read('data/texts/ru.json');
const assets: { entries: { key: string; levels: string[] }[] } = read('data/assets.json');
const names: Record<string, string> = read('data/characters.json').names;
const assetKeys = new Set(assets.entries.map(e => e.key));
const mapFiles = readdirSync(new URL('../../public/assets/maps/', import.meta.url)).filter(f => f.endsWith('.json') && f !== 'stub.json');
const maps = mapFiles.map(f => ({ f, map: parseTiledMap(read(`assets/maps/${f}`)) }));
const residents = (m: ReturnType<typeof parseTiledMap>) =>
  m.sprites.filter(s => (s.speaker ?? s.name) in names && !['ksyusha', 'spitz'].includes(s.speaker ?? s.name));
// Замерший Брюзгин на кровати — отдельная неподвижная поза; он говорит сидя в ресторане.
const speakingResidents = (m: ReturnType<typeof parseTiledMap>) => residents(m).filter(s => !s.frozenUntil || s.anim);

test('зоны переходов через переулки целиком выше инвентаря на 640×360', () => {
  for (const { f, map } of maps) for (const h of map.hotspots.filter(h => h.id.startsWith('lane_'))) {
    const key = f + ':' + h.id;
    expect(Math.max(...h.shape.map(p => p.y)), key).toBeLessThan(888);
    const x = h.shape.reduce((sum, p) => sum + p.x, 0) / h.shape.length;
    for (const offset of [-72, 0, 72]) {
      expect(hitTestHotspots(map.hotspots, { x: x + offset, y: 840 }, flag => flag === h.enabledIf)?.id, key).toBe(h.id);
    }
  }
});

test('при разговоре Ксюша не стоит перед лицом жителя', () => {
  const covered: string[] = [];
  for (const { f, map } of maps) for (const h of map.hotspots) {
    if (h.cursor !== 'talk' && h.id !== 'sveta') continue;
    const actor = map.sprites.find(s => s.name === h.id);
    if (!actor || h.approach.y - actor.pos.y > 320) continue;
    if (Math.abs(h.approach.x - actor.pos.x) < 105) covered.push(f + ':' + h.id);
  }
  expect(covered).toEqual([]);
});

test('панорамы: площадь 4800, цех 3840, двор ярмарки 3240, четыре экрана по 2880, остальные 1920', () => {
  const wide: Record<string, number> = { 'square.json': 4800, 'fair_backyard.json': 3240, 'train_dining.json': 2880, 'fair_entrance.json': 2880, 'factory_hall.json': 3840, 'station_platform.json': 2880, 'square_bar.json': 2880 };
  for (const { f, map } of maps) expect(map.widthPx, f).toBe(wide[f] ?? 1920);
});

test('перрон: после проверки билета доступны ближний и дальний проходы вокруг основания турникета', () => {
  const { walkable, blockers, widthPx } = maps.find(m => m.f === 'station_platform.json')!.map;
  const nav = new NavGrid(walkable, blockers, 16, widthPx);
  expect(nav.isWalkable({ x: 824, y: 904 })).toBe(false);
  const nearTarget = { x: 824, y: 930 };
  for (const x of [675, 975]) {
    const side = { x, y: 930 };
    expect(nav.findPath(side, nearTarget)).toEqual([nearTarget]);
    expect(nav.findPath(nearTarget, side)).toEqual([side]);
  }
  for (const [from, to] of [[675, 975], [975, 675]]) {
    expect(nav.findPath({ x: from, y: 872 }, { x: to, y: 872 })).toEqual([{ x: to, y: 872 }]);
  }
});

/** Пары пассажиров экспресса сменяют друг друга на одном месте: одновременно включена одна сценка `EXP_AT_*`. */
const apart = (a: { showIf?: string }, b: { showIf?: string }) =>
  !!a.showIf?.startsWith('EXP_AT_') && !!b.showIf?.startsWith('EXP_AT_') && a.showIf !== b.showIf;

test('нет «шеренги»: рядом по горизонтали не больше двух жителей', () => {
  for (const { f, map } of maps) {
    // В ресторане глубина сидящих пассажиров привязана к подушкам вдоль стены вагона.
    const rs = residents(map).filter(s => f !== 'train_dining.json' || s.depthY >= s.pos.y);
    for (const a of rs) {
      const near = rs.filter(b => b !== a && !apart(a, b) && !(b.pos.x === a.pos.x && b.pos.y === a.pos.y) && Math.abs(b.pos.y - a.pos.y) < 40 && Math.abs(b.pos.x - a.pos.x) < 300);
      expect(near.length, `${f}: ${a.name}`).toBeLessThanOrEqual(1);
    }
  }
});

// Поза на время одного разговора, а не житель: по ней не кликают, реплик мимоходом и `_talk` у неё нет.
const episodePoses = new Set(['konditer_panic']);

// Гости ярмарки говорят, не прерывая дела: пьют какао, танцуют, держат шарик тем же `_idle`.
const keepsMoving = new Set(['fair_guest_1_cocoa', 'fair_guest_2_dance', 'balloon_boy']);

test('у жителей есть кадровые записи _idle и _talk или отдельная статичная поза', () => {
  const stillPoses = new Set(['fifa_stand', 'ledenchik_seated', 'gromov_still']);
  for (const { f, map } of maps) for (const s of speakingResidents(map)) {
    if (episodePoses.has(s.name)) continue;
    if (stillPoses.has(s.texture)) {
      expect(assetKeys.has(s.texture), `${f}: ${s.texture}`).toBe(true);
      continue;
    }
    const base = s.anim ?? s.name;
    expect(assetKeys.has(`${base}_idle`), `${f}: ${base}_idle`).toBe(true);
    if (keepsMoving.has(base)) continue;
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
    if (episodePoses.has(s.name)) continue;
    if (f === 'square_tree.json' && s.showIf === 'MIDNIGHT') continue; // Гости участвуют в общем финальном диалоге.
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

test('выход из цеха находится на правых воротах', () => {
  const { hotspots, walkable, blockers, widthPx, points } = maps.find(m => m.f === 'factory_hall.json')!.map;
  const gate = { x: 3620, y: 550 };
  const exit = hitTestHotspots(hotspots, gate, () => false);
  expect(exit?.id).toBe('to_yard');
  expect(hitTestHotspots(hotspots, { x: 1440, y: 1040 }, () => false)).toBeNull();
  const nav = new NavGrid(walkable, blockers, 16, widthPx);
  expect(nav.findPath(points.spawn, exit!.approach).at(-1)).toEqual(exit!.approach);
});

test('площадь: каждый выход и точка возврата связаны с подножием ёлки', () => {
  const { walkable, blockers, widthPx, points, hotspots } = maps.find(m => m.f === 'square.json')!.map;
  const nav = new NavGrid(walkable, blockers, 16, widthPx);
  const tree = hotspots.find(h => h.id === 'tree')!.approach;
  expect(nav.isWalkable(tree)).toBe(true);
  for (const [key, p] of Object.entries(points)) {
    if (key.startsWith('contact_')) continue;
    expect(nav.isWalkable(p), key).toBe(true);
    expect(nav.findPath(p, tree).at(-1), key).toEqual(tree);
    expect(nav.findPath(tree, p).at(-1), key).toEqual(p);
  }
  for (const [x, y] of [[1350, 660], [1762, 710], [4168, 705], [4470, 700], [3712, 720]]) {
    expect(nav.isWalkable({ x, y }), String(x)).toBe(true);
  }
});

test.each(['square', 'factory_yard', 'factory_hall', 'factory_storage', 'square_sleigh'])('%s: от входа можно дойти до каждой зоны', name => {
  const { hotspots, walkable, blockers, widthPx, points } = maps.find(m => m.f === `${name}.json`)!.map;
  const nav = new NavGrid(walkable, blockers, 16, widthPx);
  for (const h of hotspots) {
    const end = nav.findPath(points.spawn, h.approach).at(-1)!;
    expect(end, h.id).toBeDefined();
    expect(Math.hypot(end.x - h.approach.x, end.y - h.approach.y), h.id).toBeLessThan(24);
  }
});

test('объекты не за пределами сцены', () => {
  for (const { f, map } of maps) {
    for (const s of map.sprites) expect(s.pos.x, `${f}:${s.name}`).toBeLessThanOrEqual(map.widthPx);
    for (const h of map.hotspots) for (const p of h.shape) expect(p.x, `${f}:${h.id}`).toBeLessThanOrEqual(map.widthPx);
  }
});

test('клик по сугробу у сарая не перехватывают скрытые генератор и рубильник', () => {
  const { hotspots } = maps.find(m => m.f === 'fair_backyard.json')!.map;
  const generator = { x: 576, y: 628 };
  const lever = { x: 835, y: 525 };
  const dug = (flag: string) => flag === 'FAIR_SHED_DUG';
  expect(hitTestHotspots(hotspots, generator, () => false)?.id).toBe('shed');
  expect(hitTestHotspots(hotspots, { x: 580, y: 814 }, () => false)?.id).toBe('shed');
  expect(hitTestHotspots(hotspots, lever, () => false)).toBeNull();
  expect(hitTestHotspots(hotspots, generator, dug)?.id).toBe('generator');
  expect(hitTestHotspots(hotspots, lever, dug)?.id).toBe('lever');
  expect(hitTestHotspots(hotspots, { x: 580, y: 814 }, dug)).toBeNull();
});

test('сани стоят в глубине колеи и освобождают её после парковки', () => {
  const { sprites, hotspots, points, closedBlockers, walkable, blockers, blockersUntil } =
    maps.find(m => m.f === 'square_sleigh.json')!.map;
  const back = sprites.find(s => s.name === 'sleigh_back')!;
  const front = sprites.find(s => s.name === 'sleigh_front')!;
  const parked = sprites.find(s => s.name === 'sleigh_parked_back')!;
  const parkedFront = sprites.find(s => s.name === 'sleigh_parked_front')!;
  const runners = { x: 1125, y: 649 };
  const body = { x: 1125, y: 590 };
  const moved = (flag: string) => flag === 'SLEIGH_MOVED';
  const closed = new NavGrid(walkable, [...blockers, ...closedBlockers!]);
  const open = new NavGrid(walkable, blockers);
  expect(front.pos).toEqual(back.pos);
  expect(front.scale).toBe(back.scale);
  expect(back.pos).toEqual({ x: 1125, y: 660 });
  expect(back.scale).toBeLessThan(parked.scale!);
  expect(parkedFront.pos).toEqual(parked.pos);
  expect(parkedFront.scale).toBe(parked.scale);
  expect(blockersUntil).toBe('SLEIGH_MOVED');
  expect(closed.isWalkable(runners)).toBe(false);
  expect(open.isWalkable(runners)).toBe(true);
  expect(closed.isWalkable(hotspots.find(h => h.id === 'sleigh')!.approach)).toBe(true);
  expect(open.isWalkable(points.sleigh_disembark)).toBe(true);
  expect(closed.isWalkable(points.spitz_sleigh_wait)).toBe(true);
  expect(open.canWalkBetween(points.spitz_sleigh_wait, points.sleigh_disembark)).toBe(true);
  const factory = hotspots.find(h => h.id === 'to_factory')!.approach;
  expect(open.findPath(points.sleigh_disembark, factory).at(-1)).toEqual(factory);
  expect(hitTestHotspots(hotspots, body, () => false)?.id).toBe('sleigh');
  expect(hitTestHotspots(hotspots, body, moved)).toBeNull();
  expect(hitTestHotspots(hotspots, { x: 1300, y: 445 }, moved)?.id).toBe('to_factory');
  expect(hitTestHotspots(hotspots, { x: parked.pos.x, y: parked.pos.y - 60 }, moved)?.id).toBe('sleigh_parked');
});

test('городские ворота сменяют вид и открывают проход, у Совы своя область', () => {
  const { sprites, hotspots, points, closedBlockers, walkable, blockers, blockersUntil } =
    maps.find(m => m.f === 'square_gate.json')!.map;
  const deduced = (flag: string) => flag === 'DEDUCED';
  const opened = (flag: string) => deduced(flag) || flag === 'GATES_OPEN';
  const gate = { x: 1316, y: 628 };
  const owl = { x: 936, y: 456 };
  const closed = new NavGrid(walkable, [...blockers, ...closedBlockers!]);
  const open = new NavGrid(walkable, blockers);
  const approach = hotspots.find(h => h.id === 'to_forest')!.approach;
  const gateSprites = sprites.filter(s => s.name === 'gate_closed' || s.name === 'gate_open');

  expect(gateSprites.filter(s => isSpriteShown(s, deduced)).map(s => s.name)).toEqual(['gate_closed']);
  expect(gateSprites.filter(s => isSpriteShown(s, opened)).map(s => s.name)).toEqual(['gate_open']);
  expect(hitTestHotspots(hotspots, gate, deduced)?.id).toBe('gate');
  expect(hitTestHotspots(hotspots, gate, opened)?.id).toBe('to_forest');
  expect(hitTestHotspots(hotspots, owl, opened)?.id).toBe('owl');
  expect(blockersUntil).toBe('GATES_OPEN');
  expect(closed.isWalkable(approach)).toBe(false);
  expect(closed.isWalkable(hotspots.find(h => h.id === 'gate')!.approach)).toBe(true);
  expect(open.findPath(points.spawn, approach).at(-1)).toEqual(approach);
  expect(points.spawn_from_path).toEqual(approach);
  expect(open.isWalkable(points.spitz_from_path)).toBe(true);
});

test('фонарь стоит у ёлки с начала игры, разбитые сани и Пряня появляются после удара', () => {
  const { sprites, hotspots, points, walkable, blockers } =
    maps.find(m => m.f === 'square_tree.json')!.map;
  const alley = maps.find(m => m.f === 'square_sleigh.json')!.map;
  const lamp = sprites.find(s => s.name === 'sleigh_lamp');
  const wreck = sprites.find(s => s.name === 'sleigh_wreck');
  const pryanya = sprites.find(s => s.name === 'pryanya_after_ride');
  const parked = alley.sprites.find(s => s.name === 'sleigh_parked_back');
  const departed = (flag: string) => ['SLEIGH_MOVED', 'FACTORY_SLEIGH_DEPARTED'].includes(flag);
  const nav = new NavGrid(walkable, blockers, 16, 1920, 1080);

  expect(lamp).toBeDefined();
  expect(lamp!.showIf).toBeUndefined();
  expect(lamp!.hideIf).toBeUndefined();
  expect(alley.sprites.some(s => s.name === 'sleigh_lamp' || s.name === 'sleigh_wreck')).toBe(false);
  // Solid outer edge of the mirrored nose in the 784×405 front layer.
  const impact = points.pryanya_sleigh_impact;
  const nose = { x: impact.x - (771 - 392) * 0.54, y: impact.y + (270 - 405) * 0.54 };
  // Right edge of the post at this height in the 444×860 lamp texture.
  const post = { x: lamp!.pos.x + (263 - 222) * lamp!.scale!, y: lamp!.pos.y + (750 - 860) * lamp!.scale! };
  expect(Math.abs(nose.x - post.x)).toBeLessThan(1);
  expect(Math.abs(nose.y - post.y)).toBeLessThan(1);
  expect(Math.abs(wreck!.pos.y + (443 - 455) * wreck!.scale! - (impact.y - 8))).toBeLessThan(8);
  expect(wreck?.showIf).toBe('FACTORY_PRYANYA_RODE');
  expect(pryanya?.showIf).toBe('FACTORY_PRYANYA_RODE');
  expect(Math.abs(pryanya!.pos.x - wreck!.pos.x)).toBeLessThan(280);
  expect(parked?.hideIf).toBe('FACTORY_SLEIGH_DEPARTED');
  expect(hitTestHotspots(alley.hotspots, { x: parked!.pos.x, y: parked!.pos.y - 60 }, departed)).toBeNull();
  for (const id of ['sleigh_wreck', 'pryanya_after_ride', 'to_fair', 'to_square']) {
    expect(nav.isWalkable(hotspots.find(h => h.id === id)!.approach), id).toBe(true);
  }
});

test('левая половина верстака в Часовне кликабельна и входит в контур подсветки', () => {
  const map = maps.find(m => m.f === 'chapel.json')!.map;
  const vise = { x: 405, y: 679 };
  expect(hitTestHotspots(map.hotspots, vise, () => false)?.id).toBe('bench');
  expect(pointInPolygon(vise, backgroundContour(map.background, 'bench', map.widthPx)!)).toBe(true);
});

test('Света и стремянка видны только под ёлкой', () => {
  const square = maps.find(m => m.f === 'square.json')!.map;
  const tree = maps.find(m => m.f === 'square_tree.json')!.map;
  expect(square.sprites.some(s => s.texture.startsWith('sveta_') || s.texture === 'prop_stepladder')).toBe(false);
  expect(tree.sprites.map(s => s.name)).toEqual(expect.arrayContaining(['sveta', 'sveta_thawed', 'stepladder']));
});

test('вывеска на арке и часы на двери ведут в бар до и после находки подставки', () => {
  const { hotspots, sprites } = maps.find(m => m.f === 'square.json')!.map;
  const coaster = sprites.find(s => s.name === 'bench_coaster')!;
  expect(sprites.some(s => s.name.startsWith('pub_sign'))).toBe(false);
  for (const found of [false, true]) {
    const has = (flag: string) => found && flag === 'SQUARE_BAR_COASTER';
    expect(isSpriteShown(coaster, has)).toBe(!found);
    for (const x of [805, 863, 920]) {
      expect(hitTestHotspots(hotspots, { x, y: 539 }, has)?.id).toBe('to_bar');
    }
    expect(hitTestHotspots(hotspots, { x: 862, y: 606 }, has)?.id).toBe('to_bar');
  }
  expect(coaster.texture).toBe('prop_bar_coaster');
  expect(hitTestHotspots(hotspots, coaster.pos, () => false)?.id).toBe('bench');
});

test.each([
  ['SQUARE', 'square', squareScreen], ['STATION', 'platform', stationPlatform], ['FAIR', 'backyard', fairBackyard],
  ['FACTORY', 'storage', factoryStorage], ['FOREST', 'path', forestPath],
] as const)('на экране %s/%s Призрак М. крупный и выглядывает из-за края укрытия', (level, screen, def) => {
  const encounter = shadowSighting(level, screen)!;
  expect(encounter.spots.length).toBeGreaterThan(0);
  const stops = def.depthScale!.stops.map(([y, scale]) => ({ y, scale })).sort((a, b) => a.y - b.y);
  for (const { feet, cover, foreground } of encounter.spots) {
    const scale = depthScaleAt({ stops }, feet);
    // Не мелкий: выше Ксюши (кадр 384) на той же глубине.
    expect(SHADOW_HEIGHT * scale).toBeGreaterThan(384 * scale);
    // Укрытие рядом с точкой опоры; фигурка показывается с другой стороны от него.
    const gap = Math.abs(feet.x - cover);
    expect(gap).toBeGreaterThan(0);
    expect(gap).toBeLessThan(80 * scale);
    if (foreground) {
      expect(pointInPolygon(feet, foreground.opening)).toBe(false);
      expect(pointInPolygon({ x: feet.x + 80 * scale, y: feet.y - 245 * scale }, foreground.opening)).toBe(true);
    }
  }
  const peek = assets.entries.find(asset => asset.key === 'm_shadow_peek');
  expect(peek?.levels).toContain(level);
});

test('вывески, двери и дороги ведут в нужные районы', () => {
  const { hotspots } = maps.find(m => m.f === 'square.json')!.map;
  for (const [id, x, y] of [
    ['to_home', 260, 441], ['to_home', 254, 690],
    ['to_chapel', 3712, 598], ['gate', 4168, 560],
    ['to_fair', 4470, 534], ['to_station', 1762, 631],
    ['to_factory', 1330, 609], ['to_bar', 862, 510], ['tree', 2490, 720],
  ] as const) {
    expect(hitTestHotspots(hotspots, { x, y }, () => true)?.id, id).toBe(id);
  }
});

test('при возврате на площадь Ксюша выходит к проходу, которым пришла', () => {
  const { hotspots, points } = maps.find(m => m.f === 'square.json')!.map;
  for (const [screen, id] of [['entrance', 'to_fair'], ['chapel', 'to_chapel'], ['hall', 'to_factory'],
    ['street', 'to_home'], ['platform', 'to_station'], ['gate', 'gate'], ['tree', 'tree'], ['bar', 'to_bar'], ['sleigh', 'to_factory']]) {
    const spawn = points[`spawn_from_${screen}`];
    const gate = hotspots.find(h => h.id === id)!.approach;
    expect(spawn, screen).toBeDefined();
    expect(Math.hypot(spawn.x - gate.x, spawn.y - gate.y), screen).toBeLessThan(140);
    expect(points[`spitz_from_${screen}`], screen).toBeDefined();
  }
});

test('Ксюша и шпиц появляются у соответствующих входов после переходов', () => {
  const entries = [
    ['chapel', 'square', 'door'],
    ['square_tree', 'square', 'to_square'],
    ['fair_entrance', 'square', 'to_square'],
    ['fair_entrance', 'tree', 'to_square'],
    ['fair_backyard', 'entrance', 'to_entrance'],
    ['factory_yard', 'sleigh', 'to_alley'],
    ['factory_yard', 'hall', 'to_hall'],
    ['factory_hall', 'yard', 'to_yard'],
    ['station_platform', 'square', 'to_square'],
    ['train_corridor', 'platform', 'to_platform'],
    ['train_dining', 'corridor', 'to_corridor'],
    ['train_dining', 'corridor_rear', 'to_corridor_rear'],
  ];
  for (const [target, origin, exit] of entries) {
    const map = maps.find(entry => entry.f === `${target}.json`)!.map;
    const approach = map.hotspots.find(hotspot => hotspot.id === exit)!.approach;
    for (const name of [`spawn_from_${origin}`, `spitz_from_${origin}`]) {
      const point = map.points[name];
      expect(point, `${target}:${name}`).toBeDefined();
      expect(Math.hypot(point.x - approach.x, point.y - approach.y), `${target}:${name}`).toBeLessThan(140);
    }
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

test('Ксюша и шпиц появляются на проходимой поверхности и не перекрывают друг друга', () => {
  for (const { f, map } of maps) {
    const nav = new NavGrid(map.walkable, map.blockers, 16, map.widthPx, 1080);
    for (const [name, hero] of Object.entries(map.points)) {
      if (name !== 'spawn' && !name.startsWith('spawn_from_')) continue;
      const dog = map.points[name === 'spawn' ? 'spitz_spawn' : name.replace('spawn_', 'spitz_')];
      if (!dog) continue;
      const entry = f + ':' + name;
      expect(nav.isWalkable(hero), entry).toBe(true);
      expect(nav.isWalkable(dog), entry).toBe(true);
      const scale = Math.max(depthScaleAt(map.depthScale, hero), depthScaleAt(map.depthScale, dog));
      expect(Math.abs(hero.x - dog.x), entry).toBeGreaterThanOrEqual(125 * scale);
    }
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
