import { test, expect } from 'vitest';
import { advancePhase, idlePose, pickRig, walkPose } from '../../src/game/puppet/pose';

test('ноги в противофазе', () => {
  for (const p of [0, 0.1, 0.37, 0.8]) { const a = walkPose(p); expect(a.thighF).toBeCloseTo(-a.thighB); }
});

test('амплитуды в пределах, колено гнётся только назад', () => {
  for (let p = 0; p < 1; p += 0.01) {
    const a = walkPose(p);
    expect(Math.abs(a.thighF)).toBeLessThanOrEqual(25.0001);
    for (const sh of [a.shinF, a.shinB]) { expect(sh).toBeLessThanOrEqual(0); expect(sh).toBeGreaterThanOrEqual(-35); }
    expect(Math.abs(a.armF)).toBeLessThanOrEqual(18.0001);
  }
});

test('руки в противофазе ногам', () => {
  const a = walkPose(0.25);
  expect(Math.sign(a.armF)).toBe(-Math.sign(a.thighF));
});

test('тело ниже всего в середине шага', () => expect(walkPose(0.25).bodyY).toBeCloseTo(-6));

test('фаза не зависит от частоты кадров', () => {
  let a = 0;
  for (let i = 0; i < 10; i++) a = advancePhase(a, 300, 16, 180);
  expect(a).toBeCloseTo(advancePhase(0, 300, 160, 180));
});

test('фаза зацикливается в [0, 1)', () => {
  const p = advancePhase(0.9, 300, 1000, 180);
  expect(p).toBeGreaterThanOrEqual(0); expect(p).toBeLessThan(1);
});

test('pickRig: вглубь — спина, на камеру — анфас, вбок — профиль с зеркалом', () => {
  expect(pickRig(10, -40)).toEqual({ dir: 'back', flip: false });
  expect(pickRig(10, 40)).toEqual({ dir: 'front', flip: false });
  expect(pickRig(-50, 5)).toEqual({ dir: 'side', flip: true });
  expect(pickRig(50, 5)).toEqual({ dir: 'side', flip: false });
});

test('покой: только дыхание', () => {
  const a = idlePose(750);
  expect(a.thighF).toBe(0); expect(a.armF).toBe(0);
  expect(a.bodyY).toBeCloseTo(2);
});

test('волосы и шарф запаздывают за шагом', () => {
  const a = walkPose(0.15);
  expect(a.hairLag).toBeCloseTo(walkPose(0).thighF * 0.3);
});

import { solveRig, type RigDef } from '../../src/game/puppet/rig';

const rig: RigDef = {
  parts: [
    { id: 'torso', texture: 't', x: 0, y: -180, pivotX: 0.5, pivotY: 0.9, z: 5, joint: 'bodyTilt' },
    { id: 'thigh', texture: 'th', x: 0, y: 0, pivotX: 0.5, pivotY: 0.05, z: 3, parent: 'torso', joint: 'thighF' },
    { id: 'shin', texture: 'sh', x: 0, y: 90, pivotX: 0.5, pivotY: 0.05, z: 3, parent: 'thigh', joint: 'shinF' },
  ],
};
const zero = { thighF: 0, thighB: 0, shinF: 0, shinB: 0, armF: 0, armB: 0, foreF: 0, foreB: 0, bodyY: 0, bodyTilt: 0, headTilt: 0, hairLag: 0, scarfLag: 0 };

test('solveRig: в нулевой позе детали стоят по смещениям', () => {
  const p = Object.fromEntries(solveRig(rig, zero).map(x => [x.id, x]));
  expect(p.shin.y).toBeCloseTo(-90);
  expect(p.shin.x).toBeCloseTo(0);
});

test('solveRig: голень следует за поворотом бедра', () => {
  const p = Object.fromEntries(solveRig(rig, { ...zero, thighF: 90 }).map(x => [x.id, x]));
  expect(p.shin.x).toBeCloseTo(-90);   // бедро повернулось на 90°: колено ушло влево
  expect(p.shin.y).toBeCloseTo(-180);
  expect(p.shin.angle).toBeCloseTo(90);
});

test('solveRig: bodyY сдвигает всю куклу, детали отсортированы по z', () => {
  const out = solveRig(rig, { ...zero, bodyY: -6 });
  expect(out.find(x => x.id === 'torso')!.y).toBeCloseTo(-186);
  expect(out.map(x => x.z)).toEqual([...out.map(x => x.z)].sort((a, b) => a - b));
});

test('solveRig: jointScale ослабляет движения (анфас и спина)', () => {
  const p = Object.fromEntries(solveRig({ ...rig, jointScale: 0.5 }, { ...zero, thighF: 20 }).map(x => [x.id, x]));
  expect(p.thigh.angle).toBeCloseTo(10);
});
