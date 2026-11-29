import { test, expect } from 'vitest';
import { backgroundFor, isSpriteShown } from '../../src/game/systems/spriteRules';
import type { LevelMap, SpriteDef } from '../../src/game/map/parseTiledMap';

const def: SpriteDef = { name: 'x', texture: 't', pos: { x: 0, y: 0 }, depthY: 0 };
const has = (...f: string[]) => (x: string) => f.includes(x);

test('showIf: скрыт до флага, виден после', () => {
  expect(isSpriteShown({ ...def, showIf: 'FAIR_LIT' }, has())).toBe(false);
  expect(isSpriteShown({ ...def, showIf: 'FAIR_LIT' }, has('FAIR_LIT'))).toBe(true);
});
test('hideIf: виден до флага, скрыт после', () => {
  expect(isSpriteShown({ ...def, hideIf: 'FAIR_HOOK_TAKEN' }, has())).toBe(true);
  expect(isSpriteShown({ ...def, hideIf: 'FAIR_HOOK_TAKEN' }, has('FAIR_HOOK_TAKEN'))).toBe(false);
});
test('оба правила сразу', () => {
  const d = { ...def, showIf: 'FAIR_LIT', hideIf: 'SLEIGH_MOVED' } as SpriteDef;
  expect(isSpriteShown(d, has('FAIR_LIT'))).toBe(true);
  expect(isSpriteShown(d, has('FAIR_LIT', 'SLEIGH_MOVED'))).toBe(false);
});
test('backgroundFor: второй фон после флага', () => {
  const m = { background: 'bg_fair_entrance', backgroundIf: { flag: 'FAIR_LIT', key: 'bg_fair_entrance_lit' } } as unknown as LevelMap;
  expect(backgroundFor(m, has())).toBe('bg_fair_entrance');
  expect(backgroundFor(m, has('FAIR_LIT'))).toBe('bg_fair_entrance_lit');
  expect(backgroundFor({ background: 'a' } as LevelMap, has('FAIR_LIT'))).toBe('a');
});
