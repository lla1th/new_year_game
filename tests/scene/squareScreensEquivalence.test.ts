import { expect, test } from 'vitest';
import bar from '../../src/scenes/square/bar';
import gate from '../../src/scenes/square/gate';
import sleigh from '../../src/scenes/square/sleigh';
import square from '../../src/scenes/square/square';
import tree from '../../src/scenes/square/tree';
import { expectEquivalent } from './equivalence';

test('ворота нового формата эквивалентны square_gate.json', () => {
  expectEquivalent(gate, 'assets/maps/square_gate.json', [new Set(), new Set(['DEDUCED']), new Set(['GATES_OPEN', 'DEDUCED'])]);
});
test('бар эквивалентен square_bar.json', () => {
  expectEquivalent(bar, 'assets/maps/square_bar.json');
});

test('сани нового формата эквивалентны square_sleigh.json', () => {
  expectEquivalent(sleigh, 'assets/maps/square_sleigh.json', [new Set(), new Set(['SLEIGH_MOVED']), new Set(['SLEIGH_MOVED', 'FACTORY_SLEIGH_DEPARTED'])]);
});

test('экран под ёлкой эквивалентен square_tree.json', () => {
  expectEquivalent(tree, 'assets/maps/square_tree.json', [
    new Set(), new Set(['SVETA_THAWED', 'SQUARE_STAR_LIT']), new Set(['FACTORY_PRYANYA_RODE']), new Set(['FACTORY_PRYANYA_RODE', 'MIDNIGHT', 'SVETA_THAWED']),
  ]);
});

test('экран под ёлкой использует отдельный фон и собственную стремянку', () => {
  expect(tree.background).toBe('bg_square_tree');
  expect(tree.objects.stepladder).toBeDefined();
  expect(square.objects.stepladder).toBeUndefined();
});
