import type { Vec2 } from './geometry';

const ACCELERATION = 1200; // px/s²
const BRAKING = 1150;

export const WALK_STEP_PX = 112;
export const WALK_FRAME_COUNT = 16;
const WALK_TRANSITION_TIERS = 4;
export const WALK_TRANSITION_FRAMES = WALK_FRAME_COUNT * WALK_TRANSITION_TIERS;
export const WALK_START_PHASE = WALK_STEP_PX / 2;

/** Ease into walking, brake in time, and never pass the end of the path. */
export function advanceWalk(speed: number, remaining: number, dtMs: number, speedLimit: number): { speed: number; pixels: number } {
    if (remaining <= 0) return { speed: 0, pixels: 0 };
    const dt = dtMs / 1000;
    const target = Math.min(speedLimit, Math.sqrt(2 * BRAKING * remaining));
    const next = Math.max(speed - BRAKING * dt, Math.min(target, speed + ACCELERATION * dt));
    const pixels = Math.min(remaining, (speed + next) * dt / 2);
    return { speed: pixels === remaining ? 0 : next, pixels };
}

/** The frame and heel contacts use the same distance reference. */
export function walkFrame(distance: number): number {
    return Math.floor(framePosition(distance, WALK_STEP_PX));
}

function framePosition(distance: number, stepPx: number): number {
    const cycle = stepPx * 2;
    return (distance % cycle) * WALK_FRAME_COUNT / cycle;
}

type WalkFrame = { kind: 'idle' } | { kind: 'step' | 'inbetween' | 'transition'; frame: number };

/** The stride opens with speed and closes into the same standing drawing, at any step phase. */
export function walkFrameForSpeed(phase: number, speed: number, speedLimit: number, stepPx = WALK_STEP_PX): WalkFrame {
    const tier = Math.min(WALK_TRANSITION_TIERS + 1, Math.round(speed / speedLimit * (WALK_TRANSITION_TIERS + 1)));
    if (tier <= 0) return { kind: 'idle' };
    const position = framePosition(phase, stepPx);
    const frame = Math.floor(position);
    if (tier <= WALK_TRANSITION_TIERS) return { kind: 'transition', frame: (tier - 1) * WALK_FRAME_COUNT + frame };
    return { kind: position - frame < 0.5 ? 'step' : 'inbetween', frame };
}

export function crossedHeelContact(before: number, after: number): boolean {
    return Math.floor(before / WALK_STEP_PX) < Math.floor(after / WALK_STEP_PX);
}
/** Carry only the component of the old velocity that points into the new route. */
export function continuingSpeed(speed: number, origin: Vec2, oldTarget: Vec2, newTarget: Vec2): number {
    const oldX = oldTarget.x - origin.x, oldY = oldTarget.y - origin.y;
    const newX = newTarget.x - origin.x, newY = newTarget.y - origin.y;
    const length = Math.hypot(oldX, oldY) * Math.hypot(newX, newY);
    if (!length) return 0;
    const cosine = (oldX * newX + oldY * newY) / length;
    return speed * Math.max(0, Math.min(1, cosine));
}
