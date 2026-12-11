import { expect, test } from 'vitest';
import squareScreen from '../../src/scenes/square/square';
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
import { checkScreen } from './screenChecks';

/** Имена спрайтов, которые катсцены площади ищут через scene.getSprite (src/game/cutscenes/square.ts). */
const SQUARE_CUTSCENE_SPRITES = ['gate_closed', 'gate_open', 'stepladder', 'tree_star'];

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

test('экраны FACTORY проходят смысловые проверки', () => {
  expect(checkScreen(factoryHall)).toEqual([]);
  expect(checkScreen(factoryStorage)).toEqual([]);
});

test('экраны STATION проходят смысловые проверки', () => {
  for (const def of [stationPlatform, stationCorridor, stationCorridorRear, stationSamovarova, stationFifa, stationPeacock, stationPlombir, stationLedenchik, stationCompartment, stationDining]) expect(checkScreen(def), def.id).toEqual([]);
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
