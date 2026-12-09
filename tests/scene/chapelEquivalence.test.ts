import { test } from 'vitest';
import chapel from '../../src/scenes/chapel/chapel';
import { expectEquivalent } from './equivalence';

test('часовня нового формата эквивалентна chapel.json', () => {
  expectEquivalent(chapel, 'assets/maps/chapel.json', [new Set(), new Set(['CHAPEL_BRIEFED', 'TOWER_CABINET_OPEN']), new Set(['CHAPEL_CAGED'])]);
});
