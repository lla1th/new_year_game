import type { GameObjects } from 'phaser';
import type { WireColor } from '../logic/wires';

export const CELL = 100;
export const MARKS: Record<WireColor, string> = { red: '●', yellow: '★', blue: '◆' };
const CABLES = {
    red: { dark: 0x6d282c, coat: 0xb64c44, shine: 0xffa07f },
    yellow: { dark: 0x735025, coat: 0xd5983d, shine: 0xffdd85 },
    blue: { dark: 0x233d60, coat: 0x477fb1, shine: 0x94d8ed },
};

type Point = { x: number; y: number };

export function drawPanel(g: GameObjects.Graphics, size: number): void {
    const width = size * CELL;
    const half = width / 2;
    g.fillStyle(0x100f19, 0.9).fillRoundedRect(-half - 12, -half - 12, width + 24, width + 24, 15);
    g.fillStyle(0x283241, 0.96).fillRoundedRect(-half - 4, -half - 4, width + 8, width + 8, 8);
    g.lineStyle(2, 0xb07c55, 0.85).strokeRoundedRect(-half - 9, -half - 9, width + 18, width + 18, 12);
    for (let r = 0; r < size; r++) for (let c = 0; c < size; c++) {
        const x = c * CELL - half;
        const y = r * CELL - half;
        g.fillStyle((r + c) % 2 ? 0x232b39 : 0x26303d).fillRoundedRect(x + 2, y + 2, CELL - 4, CELL - 4, 6);
        g.lineStyle(1, 0x849098, 0.27).strokeRoundedRect(x + 2, y + 2, CELL - 4, CELL - 4, 6);
        g.fillStyle(0x7f8a8e, 0.42).fillCircle(x + CELL / 2, y + CELL / 2, 2);
    }
}

export function drawMount(g: GameObjects.Graphics, { x, y }: Point): void {
    g.fillStyle(0x171820).fillRoundedRect(x - 38, y - 37, 76, 80, 14);
    g.fillStyle(0x67554f).fillRoundedRect(x - 38, y - 39, 75, 76, 11);
    g.lineStyle(2, 0xa68065).strokeRoundedRect(x - 34, y - 35, 67, 68, 9);
    g.fillStyle(0x332a2b).fillCircle(x + 1, y + 2, 23);
    g.fillStyle(0xab8165).fillCircle(x, y, 19);
    g.fillStyle(0x795742).fillCircle(x + 2, y + 2, 15);
    g.lineStyle(3, 0x4e3a34).lineBetween(x - 8, y + 7, x + 7, y - 8);
    g.lineStyle(1, 0xd6ae87).lineBetween(x - 9, y + 6, x + 6, y - 9);
}

export function drawTerminal(g: GameObjects.Graphics, color: WireColor, bulb: boolean, powered: boolean): void {
    const { dark, coat, shine } = CABLES[color];
    g.clear();
    if (powered) g.fillStyle(shine, 0.29).fillCircle(0, -2, 44);
    g.fillStyle(0x17151e).fillCircle(2, 4, 36);
    g.fillStyle(0x6a483d).fillCircle(0, 0, 34);
    g.lineStyle(2, 0xd0a47b).strokeCircle(0, 0, 32);
    g.fillStyle(0x33282d).fillCircle(0, 0, 28);
    if (bulb) {
        g.fillStyle(dark).fillEllipse(0, -3, 52, 48);
        g.fillStyle(powered ? shine : coat).fillEllipse(0, -4, 47, 42);
        g.fillStyle(shine, powered ? 0.9 : 0.55).fillEllipse(-11, -16, 15, 8);
        g.fillStyle(0xf6d8a5, 0.58).fillRoundedRect(-11, 18, 22, 8, 3);
    } else {
        g.fillStyle(0x15151e).fillCircle(0, 0, 24);
        g.lineStyle(5, powered ? shine : coat).strokeCircle(0, 0, 21);
        g.fillStyle(0xad7854).fillCircle(-1, -1, 13);
        g.fillStyle(powered ? coat : dark).fillCircle(0, 0, 11);
    }
}

export function drawCable(g: GameObjects.Graphics, knots: Point[], color: WireColor, loose: boolean, blocked: boolean): void {
    const { dark, coat, shine } = CABLES[color];
    const path = [knots[0]];
    // Rounded bends keep the cable inside its own cells while still looking flexible.
    for (let i = 1; i < knots.length - 1; i++) {
        const before = knots[i - 1], bend = knots[i], after = knots[i + 1];
        const cut = (toward: Point): Point => {
            const length = Math.hypot(toward.x - bend.x, toward.y - bend.y);
            const t = length ? Math.min(0.45, 28 / length) : 0;
            return { x: bend.x + (toward.x - bend.x) * t, y: bend.y + (toward.y - bend.y) * t };
        };
        const a = cut(before), b = cut(after);
        for (let j = 0; j <= 6; j++) {
            const t = j / 6, u = 1 - t;
            path.push({ x: u * u * a.x + 2 * t * u * bend.x + t * t * b.x, y: u * u * a.y + 2 * t * u * bend.y + t * t * b.y });
        }
    }
    const end = knots[knots.length - 1];
    path.push(end);
    function stroke(width: number, tint: number, alpha: number, x: number, y: number): void {
        g.lineStyle(width, tint, alpha).beginPath().moveTo(path[0].x + x, path[0].y + y);
        for (const point of path.slice(1)) g.lineTo(point.x + x, point.y + y);
        g.strokePath();
    }
    stroke(28, 0x110e18, 0.60, 2, 5);
    stroke(23, 0x21161f, 1, 0, 0);
    stroke(19, blocked ? 0xa53436 : dark, 1, 0, 0);
    stroke(13, blocked ? 0xe66056 : coat, 1, 0, -1);
    stroke(4, shine, 0.76, 0, -4);
    if (loose) {
        const prev = knots[knots.length - 2];
        const angle = Math.atan2(end.y - prev.y, end.x - prev.x);
        const dx = Math.cos(angle), dy = Math.sin(angle);
        g.lineStyle(15, 0x201820).lineBetween(end.x - dx * 14, end.y - dy * 14, end.x, end.y);
        g.lineStyle(10, 0xb17b52).lineBetween(end.x - dx * 13, end.y - dy * 13, end.x, end.y);
        g.lineStyle(5, 0xf0c491).lineBetween(end.x, end.y, end.x + dx * 8, end.y + dy * 8);
    }
}
