import { afterEach, expect, test, vi } from 'vitest';
import { buildSquareMotion, glowAlpha, lightsUp } from '../../src/game/scenes/squareMotion';
import type { FlagId } from '../../src/game/data/types';

afterEach(() => vi.unstubAllGlobals());
const keys = (...flags: FlagId[]) => lightsUp(f => flags.includes(f)).map(l => l.key.replace(/^prop_square_|_lit$/g, ''));

test('город загорается вслед за делами', () => {
  expect(keys()).toEqual([]);
  expect(keys('FAIR_LIT')).toEqual(['fair', 'garland_left', 'garland_right']);
  expect(keys('FACTORY_VALVE_ON')).toEqual(['factory']);
  expect(keys('FAIR_LIT', 'FACTORY_VALVE_ON')).toHaveLength(4);
});

test('после полуночи вырезок нет: огни уже нарисованы на фоне', () => {
  expect(keys('FAIR_LIT', 'FACTORY_VALVE_ON', 'MIDNIGHT')).toEqual([]);
});

test('загорание: сначала темно, в конце ровный свет', () => {
  expect(glowAlpha(0)).toBe(0);
  expect(glowAlpha(10_000)).toBe(1);
});

function build(flags: Set<FlagId>, reduced = false) {
  vi.stubGlobal('window', { matchMedia: () => ({ matches: reduced }) });
  const images: { key: string; alpha: number; visible: boolean }[] = [];
  const scene = {
    textures: { exists: () => true },
    add: { image: (_x: number, _y: number, key: string) => {
      const state = { key, alpha: 1, visible: true };
      images.push(state);
      const image = { setOrigin: () => image, setDepth: () => image,
        setVisible: (on: boolean) => { state.visible = on; return image; }, setAlpha: (a: number) => { state.alpha = a; return image; } };
      return image;
    } },
  };
  const motion = buildSquareMotion(scene as never, { background: 'bg_square' } as never, f => flags.has(f), f => flags.add(f))!;
  return { motion, fair: () => images.find(i => i.key.includes('fair'))!, factory: () => images.find(i => i.key.includes('factory'))! };
}

test('первое возвращение: ярмарка загорается на глазах, второе — горит сразу', () => {
  const flags = new Set<FlagId>(['FAIR_LIT']);
  const first = build(flags);
  first.motion.update(0);
  expect(first.fair().alpha).toBe(0);
  expect(first.factory().visible).toBe(false);
  expect(flags.has('SQUARE_SEEN_FAIR')).toBe(false);
  first.motion.update(5000);
  expect(first.fair().alpha).toBe(1);
  expect(flags.has('SQUARE_SEEN_FAIR')).toBe(true);

  const second = build(flags);
  second.motion.update(0);
  expect(second.fair().alpha).toBe(1);
});

test('уменьшенное движение: огни горят без загорания', () => {
  const { motion, fair } = build(new Set<FlagId>(['FAIR_LIT']), true);
  motion.update(0);
  expect(fair().alpha).toBe(1);
});
