import { test } from 'vitest';
import { expectEquivalent } from './equivalence';
import platform from '../../src/scenes/station/platform';
import corridor from '../../src/scenes/station/corridor';
import corridorRear from '../../src/scenes/station/corridor_rear';
import samovarova from '../../src/scenes/station/samovarova';
import fifa from '../../src/scenes/station/fifa';
import peacock from '../../src/scenes/station/peacock';
import plombir from '../../src/scenes/station/plombir';
import ledenchik from '../../src/scenes/station/ledenchik';
import gromov from '../../src/scenes/station/gromov';
import compartment from '../../src/scenes/station/compartment';
import dining from '../../src/scenes/station/dining';

const flags = [
  new Set<string>(),
  new Set(['STATION_TURNSTILE_OPEN']),
  new Set(['EXPRESS_ENTERED', 'EXPRESS_BODY_MOVED', 'EXPRESS_BRYUZGIN_THAWED', 'EXPRESS_FIFA_STOOD']),
  new Set(['EXPRESS_VERDICT', 'EXPRESS_SOLVED']),
];

for (const [name, def, json] of [
  ['перрон', platform, 'station_platform'], ['коридор', corridor, 'train_corridor'], ['задний коридор', corridorRear, 'train_corridor_rear'],
  ['Самоварова', samovarova, 'train_samovarova'], ['Фифа', fifa, 'train_fifa'], ['Павлин', peacock, 'train_peacock'],
  ['Пломбир', plombir, 'train_plombir'], ['Леденчик', ledenchik, 'train_ledenchik'], ['Громов', gromov, 'train_gromov'],
  ['Брюзгина', compartment, 'train_compartment'], ['вагон-ресторан', dining, 'train_dining'],
] as const) {
  test(`${name} нового формата эквивалентен ${json}.json`, () => expectEquivalent(def, `assets/maps/${json}.json`, flags));
}
