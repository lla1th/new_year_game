import { test } from 'vitest';
import hall from '../../src/scenes/factory/hall';
import yard from '../../src/scenes/factory/yard';
import storage from '../../src/scenes/factory/storage';
import { expectEquivalent } from './equivalence';

test('цех нового формата эквивалентен factory_hall.json', () => {
  expectEquivalent(hall, 'assets/maps/factory_hall.json', [
    new Set(), new Set(['FACTORY_RECONCILED']), new Set(['FACTORY_RECONCILED', 'FACTORY_PRYANYA_RODE', 'FACTORY_MARM_COCOA']),
  ]);
});
test('склад нового формата эквивалентен factory_storage.json', () => {
  expectEquivalent(storage, 'assets/maps/factory_storage.json', [new Set(), new Set(['FACTORY_SACKS_DONE'])]);
});
test('двор нового формата эквивалентен factory_yard.json', () => {
  expectEquivalent(yard, 'assets/maps/factory_yard.json');
});
