/** Углы суставов куклы в градусах; bodyY — смещение тела в px (вниз — плюс). */
export interface JointAngles {
    thighF: number; thighB: number; shinF: number; shinB: number;
    armF: number; armB: number; foreF: number; foreB: number;
    bodyY: number; bodyTilt: number; headTilt: number; hairLag: number; scarfLag: number;
}

export type RigDir = 'side' | 'front' | 'back';

const TAU = Math.PI * 2;
const THIGH_AMP = 25;
const SHIN_MAX = 35;
const ARM_AMP = 18;
const BOUNCE = 6;
const LAG = 0.15;          // волосы и шарф запаздывают на 0,15 цикла
const BREATH = 2;
const BREATH_MS = 3000;

/** Куклу какого направления показать при шаге (dx, dy): вглубь — спина, на камеру — анфас, иначе профиль (влево — зеркало). */
export function pickRig(dx: number, dy: number): { dir: RigDir; flip: boolean } {
    if (Math.abs(dy) > 1.2 * Math.abs(dx)) return { dir: dy < 0 ? 'back' : 'front', flip: false };
    return { dir: 'side', flip: dx < 0 };
}

/** Фаза цикла шага растёт с пройденным путём: ноги не скользят по полу при любой частоте кадров. */
export function advancePhase(phase: number, speedPx: number, dtMs: number, strideLenPx: number): number {
    const p = (phase + (speedPx * dtMs) / 1000 / strideLenPx) % 1;
    return p < 0 ? p + 1 : p;
}

const thigh = (p: number) => THIGH_AMP * Math.sin(TAU * p);
const shin = (p: number) => -(SHIN_MAX / 2) * (1 - Math.cos(TAU * p));

/** Поза ходьбы: ноги в противофазе, руки навстречу ногам, тело пружинит дважды за цикл, волосы и шарф запаздывают. */
export function walkPose(phase: number): JointAngles {
    const thighF = thigh(phase);
    const armF = -ARM_AMP * Math.sin(TAU * phase);
    const bodyTilt = 2 * Math.sin(2 * TAU * phase);
    const lagged = thigh(phase - LAG);
    return {
        thighF, thighB: -thighF,
        shinF: shin(phase), shinB: shin(phase + 0.5),
        armF, armB: -armF, foreF: armF * 0.4, foreB: -armF * 0.4,
        bodyY: -BOUNCE * Math.abs(Math.sin(TAU * phase)),
        bodyTilt, headTilt: -bodyTilt / 2,
        hairLag: lagged * 0.3, scarfLag: lagged * 0.4,
    };
}

/** Поза покоя: только дыхание. */
export function idlePose(tMs: number): JointAngles {
    return {
        thighF: 0, thighB: 0, shinF: 0, shinB: 0, armF: 0, armB: 0, foreF: 0, foreB: 0,
        bodyY: BREATH * Math.sin((TAU * tMs) / BREATH_MS), bodyTilt: 0, headTilt: 0, hairLag: 0, scarfLag: 0,
    };
}
