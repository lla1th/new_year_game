import { expect, test } from 'vitest';
import { advanceWalk, continuingSpeed, crossedHeelContact, walkFrameForSpeed, walkFrame, WALK_FRAME_COUNT, WALK_STEP_PX } from '../../src/game/nav/walkMotion';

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
    expect(speeds[0]).toBeGreaterThan(0);
    expect(speeds[0]).toBeLessThan(speeds[1]);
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

test('the walk grows out of and returns to the same idle at every step phase', () => {
    const speedLimit = 300;
    const spacing = WALK_STEP_PX / 8;
    for (const i of [0, 4, 8, 12, 15]) {
        const phase = i * spacing;
        expect(walkFrameForSpeed(phase, 0, speedLimit)).toEqual({ kind: 'idle' });
        for (let tier = 1; tier <= 4; tier++) {
            expect(walkFrameForSpeed(phase, tier * 60, speedLimit))
                .toEqual({ kind: 'transition', frame: (tier - 1) * WALK_FRAME_COUNT + i });
        }
        expect(walkFrameForSpeed(phase, speedLimit, speedLimit)).toEqual({ kind: 'step', frame: i });
    }
});

test('cruising interpolates the second half of each step drawing, including the loop join', () => {
    expect(walkFrameForSpeed(6, 300, 300)).toEqual({ kind: 'step', frame: 0 });
    expect(walkFrameForSpeed(7, 300, 300)).toEqual({ kind: 'inbetween', frame: 0 });
    expect(walkFrameForSpeed(WALK_STEP_PX * 2 - 1, 300, 300)).toEqual({ kind: 'inbetween', frame: 15 });
    expect(walkFrameForSpeed(WALK_STEP_PX * 2, 300, 300)).toEqual({ kind: 'step', frame: 0 });
});

test('a shorter trot uses the same blends with a shorter distance per step', () => {
    const step = 64;
    expect(walkFrameForSpeed(step, 0, 300, step)).toEqual({ kind: 'idle' });
    expect(walkFrameForSpeed(step, 120, 300, step)).toEqual({ kind: 'transition', frame: 24 });
    expect(walkFrameForSpeed(step, 360, 300, step)).toEqual({ kind: 'step', frame: 8 });
    expect(walkFrameForSpeed(step * 2 - 1, 300, 300, step)).toEqual({ kind: 'inbetween', frame: 15 });
    expect(walkFrameForSpeed(step * 2, 300, 300, step)).toEqual({ kind: 'step', frame: 0 });
});
