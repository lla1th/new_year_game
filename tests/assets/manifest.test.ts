import { describe, test, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseManifest, assetsForLevel, audioUrls } from '../../src/game/assets/manifest';

describe('asset manifest', () => {
  const m = parseManifest({ entries: [
    { key: 'w1_fair_bg', path: 'img/world1/w1_fair_bg.png', kind: 'image', pixelArt: true, levels: ['FAIR'] },
    { key: 'ui_slot', path: 'img/ui/slot.png', kind: 'image', levels: ['common'] } ] });

  test('entries of a level = its own + common', () => {
    expect(assetsForLevel(m, 'FAIR').map(e => e.key).sort()).toEqual(['ui_slot', 'w1_fair_bg']);
    expect(assetsForLevel(m, 'FACTORY').map(e => e.key)).toEqual(['ui_slot']);
  });

  test('invalid structure throws', () => {
    expect(() => parseManifest({ entries: [{ key: 1 }] })).toThrow();
    expect(() => parseManifest({})).toThrow();
    expect(() => parseManifest({ entries: [{ key: 'a', path: 'x', kind: 'video', levels: ['HOME'] }] })).toThrow(/kind/);
    expect(() => parseManifest({ entries: [{ key: 'a', path: 'x', kind: 'image', levels: ['L09'] }] })).toThrow(/level/);
    expect(() => parseManifest({ entries: [
      { key: 'a', path: 'x', kind: 'image', levels: ['HOME'] }, { key: 'a', path: 'y', kind: 'image', levels: ['FAIR'] }] })).toThrow(/duplicate/);
  });

  test('audio: .ogg first, .m4a fallback', () => {
    expect(audioUrls('audio/sfx/sfx_click')).toEqual(['audio/sfx/sfx_click.ogg', 'audio/sfx/sfx_click.m4a']);
  });

  test('the real manifest parses; every entry belongs to known districts; no pixel art', () => {
    const real = parseManifest(JSON.parse(readFileSync(new URL('../../public/data/assets.json', import.meta.url), 'utf8')));
    for (const id of ['mus_menu', 'sfx_click']) {
      expect(real.entries.find(e => e.key === id)?.kind, id).toBe('audio');
    }
    for (const e of real.entries) expect(e.pixelArt ?? false, e.key).toBe(false);
  });

});
