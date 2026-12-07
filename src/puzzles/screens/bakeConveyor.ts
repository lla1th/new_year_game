import { Math as PhaserMath, type GameObjects } from 'phaser';
import type { BiscuitShape, Phase, Station } from '../logic/bake';

export const STATION_X: Record<Phase, number> = { raw: -390, baked: -130, glazed: 130, delivered: 390 };
export const TRAY_Y = 137;
export const SLOT_X = [-62, 0, 62] as const;

const BELT_LEFT = -487;
const BELT_RIGHT = 487;
const BELT_PITCH = 23;
const INK = 0x26171b;
const COPPER = 0xa9643e;
const BRASS = 0xe7ad65;

const CUTOUTS: Record<BiscuitShape, number[][]> = {
    star: Array.from({ length: 10 }, (_, index) => {
        const angle = -Math.PI / 2 + index * Math.PI / 5;
        const radius = index % 2 === 0 ? 31 : 15;
        return [Math.cos(angle) * radius, Math.sin(angle) * radius];
    }),
    tree: [[0, -31], [13, -13], [7, -13], [21, 4], [12, 4], [27, 21], [7, 21], [7, 29], [-7, 29], [-7, 21], [-27, 21], [-12, 4], [-21, 4], [-7, -13], [-13, -13]],
    bell: [[-23, 18], [-17, 11], [-16, -7], [-11, -18], [-5, -23], [-4, -27], [4, -27], [5, -23], [11, -18], [16, -7], [17, 11], [23, 18], [23, 23], [6, 23], [4, 28], [-4, 28], [-6, 23], [-23, 23]],
};

export function drawBiscuit(g: GameObjects.Graphics, shape: BiscuitShape, baked: boolean, iced: boolean): void {
    const outline = CUTOUTS[shape];
    const face = (scale: number, y: number, fill: number, edge: number, width: number) => {
        const points = outline.map(([x, yy]) => new PhaserMath.Vector2(x * scale, yy * scale * 0.81 + y));
        g.fillStyle(fill).lineStyle(width, edge).fillPoints(points, true).strokePoints(points, true);
    };
    g.fillStyle(INK, 0.42).fillEllipse(2, 18, 53, 14);
    face(1, 4, baked ? 0x9d4827 : 0xb9804e, 0x483027, 2.5);
    face(1, 0, baked ? 0xe3a15a : 0xf0cd91, baked ? 0x9b4726 : 0xc28b52, 2);
    if (iced) {
        face(0.82, -1, 0xffe8c9, 0xe7b698, 1.5);
        g.fillStyle(0xffffff, 0.8).fillEllipse(-6, -7, 10, 4);
        const sprinkles = [[-8, 4, 0xb44c42], [6, 3, 0x6a8b68], [1, -12, 0xc85f52], [10, 10, 0xd89049]];
        for (const [x, y, color] of sprinkles) g.fillStyle(color).fillCircle(x, y, 1.8);
    } else {
        for (const [x, y, radius] of [[-5, -9, 1.5], [6, -3, 1.5], [-8, 5, 1], [4, 11, 1.9], [0, 1, 1]]) {
            g.fillStyle(baked ? 0x99512f : 0xb88552, 0.55).fillCircle(x, y, radius);
        }
        g.lineStyle(1.5, 0xffedb5, 0.7).lineBetween(-5, -12, 0, -18);
    }
}

function plate(g: GameObjects.Graphics, x: number, y: number, w: number, h: number, body: number, edge = COPPER): void {
    g.fillStyle(INK).fillRoundedRect(x - 3, y - 2, w + 6, h + 8, 12);
    g.fillStyle(body).fillRoundedRect(x, y, w, h, 9);
    g.lineStyle(2, edge).strokeRoundedRect(x + 2, y + 2, w - 4, h - 4, 8);
    g.lineStyle(1, 0xffd294, 0.26).lineBetween(x + 14, y + 6, x + w - 14, y + 6);
}

function rivet(g: GameObjects.Graphics, x: number, y: number): void {
    g.fillStyle(0x301c1d).fillCircle(x + 1, y + 1, 5);
    g.fillStyle(0xad7249).fillCircle(x, y, 4);
    g.lineStyle(1, 0xf1ba7a, 0.8).lineBetween(x - 2, y - 1, x + 1, y - 2);
}

export function drawFactory(g: GameObjects.Graphics): void {
    g.fillStyle(0x25191b, 0.68).fillRoundedRect(-521, -151, 1042, 366, 15);
    g.lineStyle(2, 0xb68156, 0.75).strokeRoundedRect(-521, -151, 1042, 366, 15);
    for (const y of [-104, -44, 16, 74]) {
        g.lineStyle(2, 0x190f15, 0.72).lineBetween(-514, y, 514, y);
        g.lineStyle(1, COPPER, 0.28).lineBetween(-514, y + 2, 514, y + 2);
    }
    for (const x of [-264, 0, 264]) {
        g.fillStyle(0x24171b).fillRect(x - 7, -146, 14, 240);
        g.fillStyle(0x55312d).fillRect(x - 4, -146, 5, 240);
        rivet(g, x, -135);
        rivet(g, x, 54);
    }
    g.lineStyle(19, INK).lineBetween(-498, -120, 497, -120);
    g.lineStyle(12, 0x754533).lineBetween(-498, -121, 497, -121);
    g.lineStyle(2, BRASS, 0.5).lineBetween(-498, -124, 497, -124);
    for (const x of [-478, -222, 42, 212, 468]) plate(g, x - 6, -130, 12, 17, 0x945333);

    const bench = STATION_X.raw;
    plate(g, bench - 87, 30, 174, 64, 0x613529);
    plate(g, bench - 101, 19, 202, 22, 0xaa6941);
    for (const x of [-68, 0, 67]) {
        g.lineStyle(2, 0xe2a971, 0.48).lineBetween(bench + x - 14, 26, bench + x + 13, 26);
    }
    g.fillStyle(0xe4c598, 0.85).fillEllipse(bench - 42, 17, 81, 13);
    g.fillStyle(0xffe4b7, 0.5).fillEllipse(bench - 46, 16, 54, 7);
    g.lineStyle(8, INK).lineBetween(bench - 39, -7, bench + 66, 11);
    g.lineStyle(4, BRASS).lineBetween(bench - 39, -8, bench + 66, 10);
    g.lineStyle(18, 0xae663a).lineBetween(bench - 17, -4, bench + 44, 6);
    g.lineStyle(3, 0xeaae69).lineBetween(bench - 16, -8, bench + 43, 2);

    const oven = STATION_X.baked;
    plate(g, oven + 35, -122, 34, 51, 0x744030);
    plate(g, oven + 28, -124, 49, 13, 0xa45a37);
    plate(g, oven - 101, -92, 202, 184, 0x75423b);
    plate(g, oven - 77, -53, 154, 100, 0x3c252b, 0x995e48);
    plate(g, oven - 64, -43, 128, 79, 0x2a1921, 0x603735);
    g.lineStyle(5, BRASS, 0.65).lineBetween(oven - 43, 61, oven + 43, 61);
    plate(g, oven - 88, 83, 176, 20, 0x674139);
    for (const x of [-82, 82]) g.fillStyle(0x482b2c).fillRect(oven + x - 5, 96, 10, 17);
    for (const x of [-82, 82]) {
        rivet(g, oven + x, -76);
        rivet(g, oven + x, 75);
    }
    g.fillStyle(0x442833).fillCircle(oven, -74, 11);
    g.lineStyle(1, BRASS).strokeCircle(oven, -74, 11).lineBetween(oven, -74, oven + 4, -79);

    const glazer = STATION_X.glazed;
    plate(g, glazer - 83, -92, 166, 83, 0x406158);
    g.fillStyle(0x7d9580).fillEllipse(glazer, -87, 140, 21);
    g.lineStyle(2, 0xa9b79a, 0.65).strokeEllipse(glazer, -88, 140, 21);
    for (const x of [-91, 91]) plate(g, glazer + x - 7, -42, 14, 127, 0x533d38);
    plate(g, glazer - 17, -95, 34, 74, 0x263933, 0x87957a);
    g.fillStyle(0xead8b1).fillRoundedRect(glazer - 8, -66, 16, 37, 5);
    for (const y of [-64, -52, -40]) g.lineStyle(1, 0xc7a883).lineBetween(glazer - 7, y, glazer + 3, y);
    plate(g, glazer - 82, -13, 164, 24, 0x8b5237);
    for (const x of SLOT_X) {
        plate(g, glazer + x - 8, 7, 16, 59, 0x8b5137);
        plate(g, glazer + x - 13, 58, 26, 13, 0xb8784d);
    }

    const delivery = STATION_X.delivered;
    plate(g, delivery - 89, -77, 178, 165, 0x3c5460, 0x8b9390);
    plate(g, delivery - 73, -45, 146, 128, 0x24212a, 0x7d7b70);
    plate(g, delivery - 71, 13, 142, 71, 0x895032);
    for (const y of [23, 45, 66]) {
        g.lineStyle(2, 0xb6764b).lineBetween(delivery - 65, y, delivery + 65, y);
        g.lineStyle(2, 0x583128).lineBetween(delivery - 65, y + 2, delivery + 65, y + 2);
    }
    for (const x of [-58, 58]) {
        g.fillStyle(0x51332b).fillRect(delivery + x - 5, 15, 10, 68);
        rivet(g, delivery + x, 29);
        rivet(g, delivery + x, 66);
    }
    g.fillStyle(0xd0a36f).fillRoundedRect(delivery - 27, 38, 54, 22, 4);
    g.lineStyle(2, 0x8c5c37).lineBetween(delivery - 13, 49, delivery + 13, 49);

    plate(g, -494, 126, 988, 72, 0x694139);
    for (const x of [-424, -270, -130, 0, 130, 270, 424]) rivet(g, x, 191);
}

export function drawBelt(g: GameObjects.Graphics, distance: number): void {
    g.clear();
    g.fillStyle(0x171820).fillRoundedRect(-493, 91, 986, 94, 15);
    g.fillStyle(0x474147).fillRoundedRect(BELT_LEFT, 96, BELT_RIGHT * 2, 67, 11);
    g.fillStyle(0x292831).fillRoundedRect(BELT_LEFT, 161, BELT_RIGHT * 2, 19, 6);
    for (let x = BELT_LEFT + (distance % BELT_PITCH) - BELT_PITCH; x <= BELT_RIGHT; x += BELT_PITCH) {
        const top = Math.max(BELT_LEFT + 5, x + 7);
        const bottom = Math.max(BELT_LEFT + 5, x);
        g.lineStyle(2, 0x211d25).lineBetween(Math.min(BELT_RIGHT - 5, top), 99, Math.min(BELT_RIGHT - 5, bottom), 163);
        g.lineStyle(1, 0x827274, 0.74).lineBetween(Math.min(BELT_RIGHT - 5, top + 3), 100, Math.min(BELT_RIGHT - 5, bottom + 3), 158);
    }
    g.lineStyle(2, 0x94684e).lineBetween(-482, 165, 482, 165);
    for (const x of [-466, 466]) {
        g.fillStyle(INK).fillCircle(x, 174, 15);
        g.fillStyle(0x93654e).fillCircle(x, 174, 11);
        g.lineStyle(2, BRASS).lineBetween(x - 8 * Math.cos(distance / 11), 174 - 8 * Math.sin(distance / 11),
            x + 8 * Math.cos(distance / 11), 174 + 8 * Math.sin(distance / 11));
        g.fillStyle(0x412d32).fillCircle(x, 174, 3);
    }
}

export function drawTray(g: GameObjects.Graphics): void {
    g.fillStyle(0x150f16, 0.63).fillEllipse(3, 27, 207, 27);
    plate(g, -101, -31, 202, 67, 0x9b7664, 0xc3a493);
    g.fillStyle(0x514249).fillRoundedRect(-93, -23, 186, 49, 8);
    g.lineStyle(2, 0x382934).strokeRoundedRect(-93, -23, 186, 49, 8);
    g.lineStyle(2, 0xf0c6a1, 0.55).lineBetween(-86, 27, 86, 27);
    for (const x of [-96, 96]) rivet(g, x, 3);
}

export function drawMachineEffects(g: GameObjects.Graphics, phase: Phase, station?: Station, progress = 0,
    nozzles: readonly boolean[] = [], trayX = STATION_X.raw): void {
    g.clear();
    const oven = STATION_X.baked;
    const heating = station === 'oven';
    const heat = heating ? Math.min(1, progress * 5) : 0;
    g.fillStyle(0xc4572a, 0.25 + 0.7 * heat).fillRoundedRect(oven - 56, -36, 112, 64, 7);
    for (let i = 0; i < 5; i++) {
        const x = oven - 42 + i * 21;
        const wave = Math.sin(progress * 34 + i * 2);
        const height = 11 + heat * (19 + wave * 10);
        g.fillStyle(0xff9d42, 0.4 + heat * 0.45).fillTriangle(x - 9, 24, x + wave * heat * 7, 24 - height, x + 11, 24);
        g.fillStyle(0xffe5a1, 0.33 + heat * 0.6).fillTriangle(x - 4, 24, x + 2, 24 - height * 0.48, x + 6, 24);
    }
    if (heating && progress > 0.66) {
        g.fillStyle(0xf29948, Math.sin(progress * Math.PI) * 0.42).fillEllipse(oven, 106, 170, 35);
        for (let i = 0; i < 7; i++) {
            const drift = ((progress - 0.66) * 2.8 + i / 7) % 1;
            const x = oven + (i - 3) * 21 + Math.sin(drift * 5 + i) * 8;
            const y = TRAY_Y - 15 - drift * 60;
            g.fillStyle(0xfbe1c2, (1 - drift) * 0.34).fillEllipse(x, y, 10 + drift * 18, 8 + drift * 10);
        }
    }
    const glazer = STATION_X.glazed;
    for (let i = 0; i < SLOT_X.length; i++) {
        const x = glazer + SLOT_X[i];
        const open = nozzles[i] && (phase === 'baked' || phase === 'glazed');
        g.fillStyle(open ? 0xffdf8c : 0x422c2a).fillCircle(x, -1, 4);
        if (station !== 'glazer' || !open || progress < 0.75) continue;
        const endX = trayX + SLOT_X[i];
        g.lineStyle(5, 0xffedcb, 0.82).lineBetween(x, 70, endX, TRAY_Y - 10);
        for (let j = 0; j < 3; j++) {
            const drop = (progress * 12 + j / 3) % 1;
            g.fillStyle(0xffffff, 0.85).fillEllipse(x + (endX - x) * drop, 70 + 54 * drop, 4, 8);
        }
    }
    const dispatch = STATION_X.delivered;
    const ready = station === 'dispatch' || phase === 'delivered';
    g.fillStyle(ready ? 0x92be80 : 0x4a3435).fillCircle(dispatch, -60, 7);
    if (ready) g.fillStyle(0xd3f5a1, 0.25 + progress * 0.28).fillCircle(dispatch, -60, 14);
}
