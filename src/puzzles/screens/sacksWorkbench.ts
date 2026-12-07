import type { GameObjects } from 'phaser';
import type { Observation } from '../logic/sacks';

const SHADOW = 0x221820;
const BRASS = 0xd89556;

export function drawWorkbench(g: GameObjects.Graphics): void {
    g.fillStyle(SHADOW, 0.62).fillEllipse(0, 330, 1039, 41);
    g.fillStyle(0x4d302e).fillRoundedRect(-521, 121, 1042, 205, 15);
    g.fillStyle(0x75503c).fillRoundedRect(-518, 122, 1036, 174, 13);
    g.fillStyle(0x52332f).fillRoundedRect(-505, 135, 1010, 152, 11);
    g.lineStyle(2, 0xc18a58, 0.8).strokeRoundedRect(-517, 123, 1034, 199, 13);
    for (const y of [145, 192, 243, 286, 315]) {
        g.lineStyle(2, 0x352125, 0.7).lineBetween(-507, y, 507, y);
        g.lineStyle(1, 0xb47c55, 0.43).lineBetween(-505, y + 3, 505, y + 3);
    }
    for (const x of [-500, -66, 500]) {
        g.fillStyle(0x3e2d2c).fillRoundedRect(x - 9, 134, 18, 184, 6);
        g.lineStyle(1, 0xb6855b, 0.72).strokeRoundedRect(x - 8, 135, 16, 182, 5);
        for (const y of [143, 307]) rivet(g, x, y);
    }
}

function rivet(g: GameObjects.Graphics, x: number, y: number): void {
    g.fillStyle(0x3b2425).fillCircle(x + 1, y + 1, 5);
    g.fillStyle(0xbd8b60).fillCircle(x, y, 4);
    g.lineStyle(1, 0x543d34).lineBetween(x - 2, y + 1, x + 2, y - 1);
}

export function drawTag(g: GameObjects.Graphics, width: number, old: boolean, selected = false): void {
    const left = -width / 2;
    const paper = old ? 0xb59673 : selected ? 0xffe6a5 : 0xf3d8a4;
    g.clear().lineStyle(2, old ? 0x67452e : selected ? 0xe7a756 : 0xa9774c);
    g.fillStyle(SHADOW, 0.57).fillRoundedRect(left + 3, -18, width, 43, 7);
    g.fillStyle(paper).fillRoundedRect(left, -22, width, 43, 6);
    g.strokeRoundedRect(left + 1, -21, width - 2, 41, 5);
    g.fillStyle(0x6a4835, 0.7).fillCircle(left + 13, 0, 4);
    g.lineStyle(2, old ? 0x655039 : 0x8e5b3e).lineBetween(left + 13, -26, left + 13, -2);
    g.lineStyle(1, old ? 0x816249 : 0xffefbf, 0.6).lineBetween(left + 25, -16, -left - 10, -16);
}

export function drawBurner(g: GameObjects.Graphics, progress: number): void {
    g.clear().fillStyle(SHADOW, 0.62).fillEllipse(0, 35, 205, 32);
    g.fillStyle(0x302a31).fillRoundedRect(-99, -10, 198, 50, 11);
    g.fillStyle(0x805740).fillRoundedRect(-96, -12, 192, 42, 9);
    g.lineStyle(2, BRASS).strokeRoundedRect(-94, -10, 188, 37, 8);
    g.fillStyle(0x4f3934).fillEllipse(0, -4, 156, 47);
    g.lineStyle(2, 0xd0945d).strokeEllipse(0, -7, 149, 40);
    for (const x of [-62, 62]) {
        rivet(g, x, 20);
        g.fillStyle(0xa47153).fillRoundedRect(x - 5, -37, 10, 23, 3);
    }
    g.fillStyle(0x261d25).fillRoundedRect(-19, 13, 38, 12, 4);
    if (progress > 0) {
        const flicker = progress * 45;
        g.fillStyle(0xff943e, 0.26).fillEllipse(0, -20, 118, 81);
        for (let i = 0; i < 5; i++) {
            const x = (i - 2) * 13;
            const pulse = Math.sin(flicker + i * 2);
            g.fillStyle(0xe96631, 0.9).fillTriangle(x - 10, 4, x + pulse * 6, -23 - pulse * 6, x + 10, 4);
            g.fillStyle(0xffcd6f, 0.97).fillTriangle(x - 6, 3, x + pulse * 4, -15 - pulse * 6, x + 6, 3);
        }
        g.fillStyle(0xffb662).fillRoundedRect(-9, 16, 18, 5, 2);
    }
}

export function drawSpoon(g: GameObjects.Graphics): void {
    g.lineStyle(14, SHADOW).lineBetween(22, -1, 105, -20);
    g.lineStyle(9, BRASS).lineBetween(22, -3, 105, -22);
    g.lineStyle(2, 0xf1ba80, 0.9).lineBetween(36, -8, 102, -24);
    g.fillStyle(SHADOW).fillEllipse(0, 3, 91, 42);
    g.fillStyle(0xc59163).fillEllipse(0, 0, 89, 39);
    g.fillStyle(0x59413c).fillEllipse(0, 0, 73, 27);
    g.lineStyle(2, 0xf2bd84, 0.84).strokeEllipse(-1, -2, 80, 31);
}

export function drawGrain(g: GameObjects.Graphics, observation: Observation | null): void {
    g.clear().fillStyle(SHADOW, 0.54).fillEllipse(0, 6, 30, 11);
    if (observation === 'caramel') {
        g.fillStyle(0x9a4422).fillEllipse(0, 0, 38, 20);
        g.fillStyle(0xd17a2b).fillEllipse(-2, -2, 34, 16);
        g.fillStyle(0xffbc57).fillEllipse(-6, -4, 16, 6);
        g.fillStyle(0xffe9ab, 0.85).fillEllipse(-8, -5, 7, 2);
        return;
    }
    g.fillStyle(observation === 'crystal' ? 0xe5f2ee : 0xe8dbc4).lineStyle(2, 0x9d8c82);
    g.beginPath().moveTo(-13, -4).lineTo(-5, -11).lineTo(11, -9)
        .lineTo(14, 3).lineTo(2, 9).lineTo(-11, 6).closePath().fillPath().strokePath();
    g.fillStyle(0xffffff, 0.76).fillTriangle(-13, -4, -5, -11, 2, 0);
    g.lineStyle(1, 0x9a9c9b, 0.72).lineBetween(2, 0, 2, 8);
}
