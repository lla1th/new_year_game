import { test } from 'vitest';
import path from '../../src/scenes/forest/path';
import cave from '../../src/scenes/cave/cave';
import { expectEquivalent } from './equivalence';

test('лесная тропа нового формата эквивалентна forest_path.json', () => {
  expectEquivalent(path, 'assets/maps/forest_path.json', [new Set(), new Set(['CAVE_FOUND']), new Set(['FOREST_FORK_1', 'FOREST_FORK_2'])]);
});
test('пещера нового формата эквивалентна cave_inside.json', () => {
  expectEquivalent(cave, 'assets/maps/cave_inside.json', [new Set(), new Set(['CAVE_DONE'])]);
});
