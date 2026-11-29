import { test, expect } from 'vitest';
import type { Scene } from 'phaser';
import { PuppetView } from '../../src/game/puppet/Puppet';
import type { RigDef } from '../../src/game/puppet/rig';

const rig: RigDef = { parts: [{ id: 'head', texture: 'h', x: 0, y: 0, pivotX: .5, pivotY: 1, z: 1 }, { id: 'torso', texture: 't', x: 0, y: 0, pivotX: .5, pivotY: 1, z: 0 }], heads: { blink: 'hb' } };
const scene = (have: string[]) => ({ textures: { exists: (k: string) => have.includes(k) } }) as unknown as Scene;

test('нет хотя бы одной детали — кукла не используется (остаётся спрайт)', () => {
  expect(PuppetView.hasArt(rig, scene(['h', 't']))).toBe(false);
  expect(PuppetView.hasArt(undefined, scene(['h', 't', 'hb']))).toBe(false);
});
test('все детали и головы на месте — кукла используется', () => {
  expect(PuppetView.hasArt(rig, scene(['h', 't', 'hb']))).toBe(true);
});
