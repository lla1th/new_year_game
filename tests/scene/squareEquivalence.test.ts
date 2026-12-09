import { test } from 'vitest';
import squareScreen from '../../src/scenes/square/square';
import { expectEquivalent } from './equivalence';

test('площадь нового формата эквивалентна square.json', () => {
  expectEquivalent(squareScreen, 'assets/maps/square.json', [new Set(), new Set(['MIDNIGHT', 'FACTORY_DONE'])]);
});
