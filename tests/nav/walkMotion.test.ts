import { expect, test } from 'vitest';
import { advanceWalk, continuingSpeed, crossedHeelContact, walkFrame, WALK_FRAME_COUNT, WALK_STEP_PX } from '../../src/game/nav/walkMotion';

test('a walk starts gradually, reaches cruising speed and brakes before its endpoint', () => {
    let speed = 0;
    let remaining = 370;
    const speeds: number[] = [];
    for (let i = 0; i < 160 && remaining > 0; i++) {
        const step = advanceWalk(speed, remaining, i % 5 === 0 ? 25 : 16, 300);
        expect(step.pixels).toBeLessThanOrEqual(remaining);
        expect(step.speed).toBeLessThanOrEqual(300);
        remaining -= step.pixels;
        speed = step.speed;
        speeds.push(speed);
    }
    expect(speeds[0]).toBeCloseTo(41.25);
    expect(speeds).toContain(300);
    expect(speeds.at(-3)).toBeLessThan(200);
    expect(speed).toBe(0);
    expect(remaining).toBe(0);
});

test('a nearby replacement target does not make a moving character overshoot', () => {
    expect(advanceWalk(300, 2, 16, 300)).toEqual({ speed: 0, pixels: 2 });
});

test('a redirected walk carries momentum forward but starts from rest when reversing', () => {
    const origin = { x: 15, y: 25 };
    const oldTarget = { x: 100, y: 25 };
    expect(continuingSpeed(240, origin, oldTarget, { x: 150, y: 25 })).toBe(240);
    expect(continuingSpeed(240, origin, oldTarget, { x: 0, y: 25 })).toBe(0);
});

test('the 16 frames and the two heel contacts loop at a fixed traveled distance', () => {
    const spacing = WALK_STEP_PX / 8;
    expect(Array.from({ length: WALK_FRAME_COUNT }, (_, i) => walkFrame(i * spacing))).toEqual(
        Array.from({ length: WALK_FRAME_COUNT }, (_, i) => i),
    );
    expect(walkFrame(2 * WALK_STEP_PX)).toBe(0);
    expect(crossedHeelContact(WALK_STEP_PX - 1, WALK_STEP_PX)).toBe(true);
    expect(crossedHeelContact(WALK_STEP_PX, WALK_STEP_PX + 1)).toBe(false);
});
