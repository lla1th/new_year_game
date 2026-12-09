import { test } from 'vitest';
import entrance from '../../src/scenes/fair/entrance';
import backyard from '../../src/scenes/fair/backyard';
import { expectEquivalent } from './equivalence';

test('вход ярмарки нового формата эквивалентен fair_entrance.json', () => {
  expectEquivalent(entrance, 'assets/maps/fair_entrance.json', [new Set(), new Set(['FAIR_LIT', 'FAIR_BLESK_HUNG'])]);
});
test('задний двор нового формата эквивалентен fair_backyard.json', () => {
  expectEquivalent(backyard, 'assets/maps/fair_backyard.json', [new Set(), new Set(['FAIR_SHED_DUG']), new Set(['FAIR_SHED_DUG', 'FAIR_LIT', 'FAIR_HOOK_TAKEN'])]);
});
