import { test } from 'vitest';
import tower from '../../src/scenes/chapel/tower';
import { expectEquivalent } from './equivalence';

test('башня нового формата эквивалентна tower_mechanism.json', () => {
  expectEquivalent(tower, 'assets/maps/tower_mechanism.json', [
    new Set(), new Set(['CHAPEL_CAGED']), new Set(['CHAPEL_CAGED', 'CAGE_DONE']), new Set(['CAGE_DONE']),
    new Set(['TOWER_CABINET_OPEN', 'TOWER_GAP_SEEN']),
  ]);
});
