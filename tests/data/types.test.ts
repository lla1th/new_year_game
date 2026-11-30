import { test, expect } from 'vitest';
import { ALL_CLUE_IDS, ALL_ITEM_IDS, ALL_NOTE_IDS, DISTRICT_ORDER, FLAG_IDS } from '../../src/game/data/types';

test('ID registries have no duplicates', () => {
  for (const list of [ALL_ITEM_IDS, FLAG_IDS, ALL_CLUE_IDS, ALL_NOTE_IDS, DISTRICT_ORDER] as readonly (readonly string[])[]) {
    expect(new Set(list).size).toBe(list.length);
  }
});
test('flag ids follow the district prefix convention', () => {
  const prefixes = DISTRICT_ORDER.join('|');
  for (const f of FLAG_IDS) expect(f).toMatch(new RegExp(`^((${prefixes}|FAIR|NOTEBOOK|TOWER|SLEIGH|EXPRESS|EXP|SVETA|CAGE|DEDUCED|GATES|MIDNIGHT|GAME)(_[A-Z0-9_]+)?)$`));
});
