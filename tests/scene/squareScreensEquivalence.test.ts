import { test } from 'vitest';
import gate from '../../src/scenes/square/gate';
import sleigh from '../../src/scenes/square/sleigh';
import { expectEquivalent } from './equivalence';

test('ворота нового формата эквивалентны square_gate.json', () => {
  expectEquivalent(gate, 'assets/maps/square_gate.json', [new Set(), new Set(['DEDUCED']), new Set(['GATES_OPEN', 'DEDUCED'])]);
});
test('сани нового формата эквивалентны square_sleigh.json', () => {
  expectEquivalent(sleigh, 'assets/maps/square_sleigh.json', [new Set(), new Set(['SLEIGH_MOVED']), new Set(['SLEIGH_MOVED', 'FACTORY_SLEIGH_DEPARTED'])]);
});
