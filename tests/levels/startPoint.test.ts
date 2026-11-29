import { test, expect } from 'vitest';
import { startScreen } from '../../src/game/levels/index';

test('a saved screen that the district does not have falls back to the first screen', () => {
  expect(startScreen('HOME', null)).toBeUndefined();
  expect(startScreen('HOME', 'street')).toBe('street');
  expect(startScreen('HOME', 'no_such_screen')).toBeUndefined();
});
