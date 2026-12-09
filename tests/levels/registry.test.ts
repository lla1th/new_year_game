import { test, expect } from 'vitest';
import { existsSync } from 'node:fs';
import { LEVELS } from '../../src/game/levels/index';
import { DISTRICT_ORDER } from '../../src/game/data/types';

test('у каждого района есть сценарий и первый экран', () => {
  for (const d of DISTRICT_ORDER) {
    expect(LEVELS[d].levelId).toBe(d);
    expect(LEVELS[d].screens[LEVELS[d].firstScreen]).toBeDefined();
  }
});

test('все карты экранов существуют в public/', () => {
  for (const d of DISTRICT_ORDER) {
    for (const sc of Object.values(LEVELS[d].screens)) {
      if (sc.mapData) continue;   // экран нового формата: карта встроена
      expect(existsSync(new URL(`../../public/${sc.map}`, import.meta.url)), sc.map).toBe(true);
    }
  }
});
