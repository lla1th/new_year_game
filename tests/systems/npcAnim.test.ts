import { test, expect } from 'vitest';
import { npcAnimKey, spritesForSpeaker } from '../../src/game/systems/npcAnim';
import type { SpriteDef } from '../../src/game/map/parseTiledMap';

const def = (name: string, extra: Partial<SpriteDef> = {}): SpriteDef =>
  ({ name, texture: name, pos: { x: 0, y: 0 }, depthY: 0, ...extra });

test('npcAnimKey берёт префикс из anim', () => {
  expect(npcAnimKey(def('nika_bar', { anim: 'nika_pour' }), 'talk')).toBe('nika_pour_talk_loop');
  expect(npcAnimKey(def('nika_bar', { anim: 'nika_pour' }), 'idle')).toBe('nika_pour_idle_loop');
  expect(npcAnimKey(def('nika_bar', { anim: 'nika_pour' }), 'walk')).toBe('nika_pour_walk_loop');
});
test('npcAnimKey без anim — по имени; frozen — отдельная текстура', () => {
  expect(npcAnimKey(def('lekha'), 'idle')).toBe('lekha_idle_loop');
  expect(npcAnimKey(def('lekha'), 'frozen')).toBe('lekha_frozen');
});
test('spritesForSpeaker ищет по speaker и по имени, пропускает невидимых', () => {
  const defs = [def('nika_bar', { speaker: 'nika' }), def('nika_far', { speaker: 'nika' }), def('lekha')];
  const visible = (n: string) => n !== 'nika_far';
  expect(spritesForSpeaker(defs, 'nika', visible).map(d => d.name)).toEqual(['nika_bar']);
  expect(spritesForSpeaker(defs, 'lekha', visible).map(d => d.name)).toEqual(['lekha']);
  expect(spritesForSpeaker(defs, 'sveta', visible)).toEqual([]);
});
