import { Math as PhaserMath, type GameObjects, type Scene } from 'phaser';
import { isPlaceholder } from '../../game/assets/placeholder';
import { RING_STEPS, type GearSize, type Ring, type RingOffsets } from '../logic/gears';

export const RING_ANGLE = 2 * Math.PI / RING_STEPS;
export const RING_RADII = [161, 118, 75] as const;
export const RING_WIDTH = 32;
const ASSETS: Record<GearSize, string> = { 1: 'prop_spare_gear_s', 2: 'prop_spare_gear_m', 3: 'prop_spare_gear_l' };
const INK = 0x28171b;
const GOLD = 0xe9aa5d;

export function createGear(scene: Scene, size: GearSize, radius: number): GameObjects.Container {
    const key = ASSETS[size];
    if (scene.textures.exists(key) && !isPlaceholder(key)) {
        return scene.add.container(0, 0, [scene.add.image(0, 0, key).setDisplaySize(radius * 2.06, radius * 2.06)]);
    }
    const g = scene.add.graphics();
    const outline = Array.from({ length: 48 }, (_, index) => {
        const angle = index * Math.PI / 24;
        const r = (index % 4 === 1 || index % 4 === 2) ? radius : radius * 0.87;
        return new PhaserMath.Vector2(Math.cos(angle) * r, Math.sin(angle) * r);
    });
    g.fillStyle(INK).fillPoints(outline, true).lineStyle(3, GOLD).strokePoints(outline, true);
    g.fillStyle(0xad6936).fillCircle(0, 0, radius * 0.78);
    g.lineStyle(2, GOLD).strokeCircle(0, 0, radius * 0.73).strokeCircle(0, 0, radius * 0.38);
    g.fillStyle(0x39272c).fillCircle(0, 0, radius * 0.35);
    g.fillStyle(0xffcd86).fillCircle(0, -0.55 * radius, radius * 0.075);
    return scene.add.container(0, 0, [g]);
}

export function drawAxle(g: GameObjects.Graphics, x: number, y: number, r: number, blocked = false): void {
    g.fillStyle(INK, 0.85).fillCircle(x + 2, y + 3, r + 4);
    g.fillStyle(blocked ? 0x65555b : 0x6f4532).fillCircle(x, y, r);
    g.lineStyle(2, blocked ? 0xbe8f75 : 0xc89255).strokeCircle(x, y, r);
    g.fillStyle(blocked ? 0x948078 : 0xc08b56).fillCircle(x, y, r * 0.54);
    g.lineStyle(2, 0x4c3434).lineBetween(x - r * 0.31, y + r * 0.23, x + r * 0.31, y - r * 0.23);
    if (blocked) {
        g.lineStyle(2, 0xa6554f).lineBetween(x - r, y - r, x + r, y + r).lineBetween(x - r, y + r, x + r, y - r);
    }
}

export function drawRack(g: GameObjects.Graphics): void {
    g.fillStyle(INK, 0.94).fillRoundedRect(-318, 202, 636, 96, 13);
    g.fillStyle(0x69402f).fillRoundedRect(-313, 204, 626, 86, 11);
    g.lineStyle(2, 0xba804d).strokeRoundedRect(-311, 205, 622, 84, 9);
    g.lineStyle(1, 0xe4a569, 0.55).lineBetween(-294, 212, 294, 212);
    for (const x of [-295, 295]) for (const y of [216, 278]) drawAxle(g, x, y, 4);
}

function ringSegment(g: GameObjects.Graphics, outer: number, inner: number, color: number, edge: number): void {
    const gap = 0.118;
    const start = -Math.PI / 2 + gap;
    const end = start + Math.PI * 2 - gap * 2;
    const steps = 64;
    const points = [outer, inner].flatMap((r, side) => Array.from({ length: steps + 1 }, (_, step) => {
        const theta = start + (end - start) * (side ? steps - step : step) / steps;
        return new PhaserMath.Vector2(Math.cos(theta) * r, Math.sin(theta) * r);
    }));
    g.fillStyle(color).fillPoints(points, true).lineStyle(2, edge).strokePoints(points, true);
}

export function drawRing(g: GameObjects.Graphics, ring: Ring): void {
    const outer = RING_RADII[ring];
    const inner = outer - RING_WIDTH;
    ringSegment(g, outer, inner, [0x9b622f, 0x88503a, 0xa6773f][ring], 0x432829);
    ringSegment(g, outer - 4, inner + 5, [0xc58b46, 0xaf6950, 0xc99c58][ring], 0xe7aa67);
    for (let step = 1; step < RING_STEPS; step++) {
        const angle = -Math.PI / 2 + RING_ANGLE * step;
        const radius = (outer + inner) / 2;
        const x = Math.cos(angle) * radius, y = Math.sin(angle) * radius;
        g.fillStyle(0x54352e).fillCircle(x, y, 5);
        g.fillStyle(0xf0bc75, 0.82).fillCircle(x - 1, y - 1, 2);
    }
    const neck = Math.sin(0.118) * (outer + inner) / 2;
    g.lineStyle(3, 0xffd098, 0.85).lineBetween(-neck, -outer + 4, -neck, -inner - 5);
    g.lineStyle(3, 0xffd098, 0.85).lineBetween(neck, -outer + 4, neck, -inner - 5);
}

export function drawDialBase(g: GameObjects.Graphics): void {
    g.fillStyle(INK, 0.8).fillCircle(4, 7, 178);
    g.fillStyle(0x50342e).fillCircle(0, 0, 172);
    g.lineStyle(2, GOLD).strokeCircle(0, 0, 169);
    g.fillStyle(0x2f2028).fillCircle(0, 0, 166);
    for (const x of [-104, 104]) for (const y of [-125, 125]) drawAxle(g, x, y, 6);
    g.fillStyle(0xffd18a).fillTriangle(-13, -183, 13, -183, 0, -168);
    drawAxle(g, 0, 0, 24);
}

export function drawBolt(g: GameObjects.Graphics, rings: RingOffsets, shift = 0, blocked = false): void {
    g.clear().fillStyle(INK, 0.84).fillRoundedRect(-124, -38, 248, 76, 11);
    g.lineStyle(2, 0xa16a44).strokeRoundedRect(-124, -38, 248, 76, 11);
    g.fillStyle(0x38252b).fillRoundedRect(-109, -16, 218, 29, 6);
    g.fillStyle(0x805031).fillRoundedRect(-88 + shift, -15, 134, 27, 5);
    g.fillStyle(0xbc854c).fillRoundedRect(-88 + shift, -14, 131, 12, 4);
    g.lineStyle(2, 0xf3b772).lineBetween(-84 + shift, -10, 36 + shift, -10);
    g.fillStyle(0x34252a).fillRoundedRect(-112, -21, 21, 40, 4);
    g.lineStyle(2, 0xbb8255).strokeRoundedRect(-111, -20, 19, 38, 4);
    drawAxle(g, 27 + shift, -2, 13);
    rings.forEach((value, i) => {
        const x = (i - 1) * 28;
        g.fillStyle(value === 0 ? 0xf4cb74 : blocked ? 0xbd6359 : 0x664a43).fillCircle(x, 25, 4);
        if (value === 0) g.fillStyle(0xffdea1, 0.22).fillCircle(x, 25, 8);
    });
}
