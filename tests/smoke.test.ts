import { test, expect } from 'vitest';
import { DISTRICT_ORDER, FLAG_IDS, INVENTORY_SIZE } from '../src/game/data/types';

test('contracts', () => {
  expect(FLAG_IDS).toContain('HOME_SPITZ_FREED');
  expect(DISTRICT_ORDER[0]).toBe('HOME');
  expect(INVENTORY_SIZE).toBe(6);
});
