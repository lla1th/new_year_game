import post from '../../src/scenes/square/post';
import rink from '../../src/scenes/square/rink';
import { expect, test } from 'vitest';
import squareScreen from '../../src/scenes/square/square';
import sorting from '../../src/scenes/square/sorting';
import press from '../../src/scenes/square/press';
import pond from '../../src/scenes/square/pond';
import type { ScreenDef } from '../../src/game/scene/types';
import apartment from '../../src/scenes/home/apartment';
import street from '../../src/scenes/home/street';
import party from '../../src/scenes/home/party';
import gate from '../../src/scenes/square/gate';
import sleigh from '../../src/scenes/square/sleigh';
import tree from '../../src/scenes/square/tree';
import chapel from '../../src/scenes/chapel/chapel';
import tower from '../../src/scenes/chapel/tower';
import forestPath from '../../src/scenes/forest/path';
import cave from '../../src/scenes/cave/cave';
import fairEntrance from '../../src/scenes/fair/entrance';
import fairBackyard from '../../src/scenes/fair/backyard';
import bar from '../../src/scenes/square/bar';
import factoryYard from '../../src/scenes/factory/yard';
import factoryHall from '../../src/scenes/factory/hall';
import factoryStorage from '../../src/scenes/factory/storage';
import stationPlatform from '../../src/scenes/station/platform';
import stationCorridor from '../../src/scenes/station/corridor';
import stationCorridorRear from '../../src/scenes/station/corridor_rear';
import stationSamovarova from '../../src/scenes/station/samovarova';
import stationFifa from '../../src/scenes/station/fifa';
import stationPeacock from '../../src/scenes/station/peacock';
import stationPlombir from '../../src/scenes/station/plombir';
import stationLedenchik from '../../src/scenes/station/ledenchik';
import stationCompartment from '../../src/scenes/station/compartment';
import stationDining from '../../src/scenes/station/dining';
import { compileScreen } from '../../src/game/scene/compile';
import { hitTestHotspots, isHotspotActive } from '../../src/game/systems/hotspots';
import { checkScreen } from './screenChecks';

/** Имена спрайтов, которые катсцены площади ищут через scene.getSprite (src/game/cutscenes/square.ts). */
const SQUARE_CUTSCENE_SPRITES = ['gate_closed', 'gate_open', 'tree_star'];

const clone = (d: ScreenDef): ScreenDef => ({
  ...d,
  objects: Object.fromEntries(Object.entries(d.objects).map(([k, o]) => [k, { ...o }])),
});

test('площадь проходит смысловые проверки экрана', () => {
  expect(checkScreen(squareScreen, { cutsceneSprites: SQUARE_CUTSCENE_SPRITES })).toEqual([]);
});

test('экраны HOME проходят смысловые проверки', () => {
  for (const def of [apartment, street, party]) expect(checkScreen(def), def.id).toEqual([]);
});

test('ворота и переулок с санями проходят смысловые проверки', () => {
  expect(checkScreen(gate, { cutsceneSprites: ['gate_closed', 'gate_open'] })).toEqual([]);
  expect(checkScreen(sleigh)).toEqual([]);
  expect(checkScreen(tree, { cutsceneSprites: ['tree_star', 'stepladder'] })).toEqual([]);
});

test('экраны CHAPEL проходят смысловые проверки', () => {
  expect(checkScreen(chapel)).toEqual([]);
  expect(checkScreen(tower)).toEqual([]);
});

test('лес и пещера проходят смысловые проверки', () => {
  expect(checkScreen(forestPath)).toEqual([]);
  expect(checkScreen(cave)).toEqual([]);
});

test('экраны FAIR проходят смысловые проверки', () => {
  expect(checkScreen(fairEntrance)).toEqual([]);
  expect(checkScreen(fairBackyard, { cutsceneSprites: ['shed_snowdrift', 'shed_snow_left', 'shed_snow_right'] })).toEqual([]);
});

test('бар проходит смысловые проверки', () => {
  expect(checkScreen(bar)).toEqual([]);
});

test('экраны FACTORY проходят смысловые проверки', () => {
  expect(checkScreen(factoryYard)).toEqual([]);
  expect(checkScreen(factoryHall)).toEqual([]);
  expect(checkScreen(factoryStorage)).toEqual([]);
});

test('экраны STATION проходят смысловые проверки', () => {
  for (const def of [stationPlatform, stationCorridor, stationCorridorRear, stationSamovarova, stationFifa, stationPeacock, stationPlombir, stationLedenchik, stationCompartment, stationDining]) expect(checkScreen(def), def.id).toEqual([]);
});

test('клик по видимому входу, табличке или дорожке попадает в свой переход', () => {
  const screens: [ScreenDef, Record<string, [number, number]>][] = [
    [apartment, { door: [1720, 405] }],
    [street, { to_apartment: [410, 868], to_square: [1560, 710], lane_platform: [1690, 840] }],
    [chapel, { door: [155, 327], stairs: [1815, 120], lane_platform: [525, 840] }],
    [tower, { to_chapel: [180, 350] }],
    [sorting, { to_square: [180, 400] }],
    [press, { to_square: [140, 400] }],
    [pond, { to_square: [200, 465] }],
    [squareScreen, {
      lane_sorting: [1190, 840], lane_press: [2720, 840], lane_pond: [3860, 840],
      to_post: [4825, 580], to_rink: [6010, 500],
      tree: [2020, 810], to_chapel: [3230, 358], to_factory: [836, 416], to_home: [72, 410],
      to_station: [1278, 448], to_fair: [3960, 475], gate: [3675, 252], to_bar: [384, 620],
    }],
    [tree, { to_fair: [1280, 675], to_square: [1790, 978] }],
    [gate, { to_square: [486, 260], to_forest: [1305, 870] }],
    [bar, { to_square: [952, 560], lane_yard: [2610, 840] }],
    [post, { to_square: [225, 490] }],
    [rink, { to_square: [230, 430] }],
    [sleigh, { to_factory: [1388, 149], to_square: [240, 976] }],
    [fairEntrance, { to_square: [150, 500], to_backyard: [2710, 341], lane_yard: [680, 840] }],
    [fairBackyard, { to_entrance: [2900, 427] }],
    [factoryYard, { to_hall: [1000, 620], to_alley: [90, 1000], lane_bar: [300, 840], lane_entrance: [1400, 840] }],
    [factoryHall, { to_storage: [148, 408], to_yard: [3620, 278] }],
    [factoryStorage, { to_hall: [106, 211] }],
    [stationPlatform, { to_square: [130, 501], train_door: [2440, 400], lane_street: [155, 840], lane_chapel: [520, 840] }],
    [stationCorridor, {
      door_left: [528, 272], door_bryuzgin: [925, 272], door_third: [1346, 272],
      to_platform: [123, 250], to_dining: [1808, 290],
    }],
    [stationCorridorRear, {
      door_peacock: [530, 272], door_plombir: [938, 272], door_ledenchik: [1346, 272], to_dining: [110, 214],
    }],
    [stationSamovarova, { to_corridor: [155, 189] }],
    [stationFifa, { to_corridor: [155, 189] }],
    [stationPeacock, { to_corridor: [155, 189] }],
    [stationPlombir, { to_corridor: [155, 189] }],
    [stationLedenchik, { to_corridor: [155, 189] }],
    [stationCompartment, { to_corridor: [155, 189] }],
    [stationDining, { to_corridor: [185, 218], to_corridor_rear: [2320, 275] }],
    [forestPath, { to_square: [110, 485], to_cave: [1860, 513] }],
    [cave, { to_forest: [155, 405] }],
  ];
  for (const [screen, clicks] of screens) {
    const { map, script } = compileScreen(screen);
    expect(Object.keys(clicks).sort(), screen.id).toEqual(
      script.hotspots.filter(h => h.exitTarget).map(h => h.hotspot).sort(),
    );
    for (const [id, [x, y]] of Object.entries(clicks)) {
      const hotspot = map.hotspots.find(h => h.id === id)!;
      const hit = hitTestHotspots(map.hotspots, { x, y }, flag => flag === hotspot.enabledIf);
      expect(hit?.id, `${screen.id} (${x}, ${y})`).toBe(id);
    }
  }
});

test('переулки открываются попарно, обе стороны ведут к месту возвращения', () => {
  for (const [a, b, unlock] of [
    [street, stationPlatform, 'SQUARE_REACHED'], [chapel, stationPlatform, 'SQUARE_REACHED'],
    [fairEntrance, factoryYard, 'FACTORY_PRYANYA_RODE'], [bar, factoryYard, 'FACTORY_PRYANYA_RODE'],
  ] as const) {
    for (const [from, to] of [[a, b], [b, a]]) {
      const id = 'lane_' + to.id;
      const h = compileScreen(from).map.hotspots.find(item => item.id === id)!;
      expect(isHotspotActive(h, () => false)).toBe(false);
      expect(isHotspotActive(h, flag => flag === unlock)).toBe(true);
      expect(from.objects[id].exit?.to).toEqual({ district: to.district, screen: to.id });
      expect(to.arrivals?.[from.id]).toBeDefined();
    }
  }
});

test('подход вне walkable называет объект', () => {
  const def = clone(squareScreen);
  def.objects.bench = { ...def.objects.bench, approach: { at: [0, -3000], face: 'dr' } };
  expect(checkScreen(def).join('\n')).toMatch(/«bench».*подход.*walkable/);
});

test('клик, перекрытый другим объектом, называет оба', () => {
  const def = clone(squareScreen);
  const bench = def.objects.bench;
  // Объект-накладка той же зоны ниже в списке перекрывает скамейку.
  def.objects.cover = { at: bench.at, click: bench.click, approach: bench.approach, onInspect: async () => {} };
  expect(checkScreen(def).join('\n')).toMatch(/«bench».*«cover»/);
});

test('недостижимый подход называет объект', () => {
  const def = clone(squareScreen);
  // Островок walkable вне связи с точкой появления.
  def.walkable = [...def.walkable, [[10, 10], [60, 10], [60, 60], [10, 60]]];
  def.objects.island = { at: [35, 60], click: { size: [20, 20] }, approach: { at: [0, 0], face: 'dr' }, onInspect: async () => {} };
  expect(checkScreen(def).join('\n')).toMatch(/«island».*недостижим/);
});

test('спрайт катсцены, которого нет на экране, находится по имени в сообщении', () => {
  expect(checkScreen(squareScreen, { cutsceneSprites: ['no_such_sprite'] }).join('\n')).toMatch(/no_such_sprite/);
});
