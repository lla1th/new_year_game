import type { GameObjects, Input } from 'phaser';
import { getGameData } from '../../game/data/gameData';
import { GAME_HEIGHT, GAME_WIDTH } from '../../game/data/types';
import { OverlayScreen } from '../../game/scenes/OverlayScene';
import { UI_INK } from '../../ui/canvasTheme';
import { canChoose, canSniff, choose, clearSpot, createTracks, FORKS, SIDES, sniff, SPOTS, SPOTS_TO_CHOOSE, type Fork, type Print, type Side, type Trail } from '../logic/tracks';
import { hasArt, outline, seeded, statusPill, zone } from './fullScene';
import { localPointer } from './mobileLayout';
import { puzzleButton, puzzleLabel } from './puzzleStyle';

const BG = 'pz_tracks_bg';
const PAPER = zone(3, 22, 62, 93);
const NOTE = zone(74, 97, 76, 92);
/** Тропы: от развилки внизу к лесу; ширина полосы — 14 % сцены. */
const PATH: Record<Side, { from: [number, number]; to: [number, number]; sign: [number, number] }> = {
    left: { from: [50, 84], to: [10, 27], sign: [10.5, 21] },
    ahead: { from: [50, 72], to: [50, 16], sign: [50, 13] },
    right: { from: [50, 84], to: [90, 27], sign: [89.5, 21] },
};
const WIPE_RADIUS = 82;
/** Сколько пикселей провести по сугробу, чтобы его смахнуть; одно касание снимает половину. */
const WIPE_LENGTH = 170;

const t = (id: string) => getGameData()?.texts.t(`forest.tracks.${id}`) ?? id;
type Pen = GameObjects.Graphics;

interface Spot { side: Side; index: number; x: number; y: number; snow: GameObjects.Container; wiped: number }

/** След: вмятина в снегу, пальцы смотрят вверх. Кошка прячет когти, у лисы и собаки они видны. */
function drawPrint(g: Pen, print: Print, x: number, y: number, dent = 0x4d5a9a, rim = 0xf4f8ff): void {
    const pad = (dx: number, dy: number, w: number, h: number) => {
        g.fillStyle(rim, .9).fillEllipse(x + dx, y + dy + 3, w + 3, h + 3);
        g.fillStyle(dent).fillEllipse(x + dx, y + dy, w, h);
    };
    const claw = (dx: number, dy: number) => g.fillStyle(dent).fillTriangle(x + dx - 4, y + dy, x + dx + 4, y + dy, x + dx, y + dy - 13);
    if (print === 'cat') {
        pad(0, 15, 42, 33);
        for (const [dx, dy] of [[-25, -8], [-9, -23], [9, -23], [25, -8]]) pad(dx, dy, 17, 19);
    } else if (print === 'dog') {
        pad(0, 17, 38, 30);
        for (const [dx, dy] of [[-24, -5], [-9, -22], [9, -22], [24, -5]]) { pad(dx, dy, 16, 22); claw(dx, dy - 10); }
    } else if (print === 'fox') {
        pad(0, 23, 25, 27);
        for (const [dx, dy] of [[-15, -1], [-7, -24], [7, -24], [15, -1]]) { pad(dx, dy, 12, 25); claw(dx, dy - 11); }
    } else if (print === 'hare') {
        pad(-17, -18, 18, 50); pad(17, -18, 18, 50); pad(0, 22, 16, 18); pad(0, 45, 16, 18);
    } else {
        const toe = (dx: number, dy: number) => {
            g.lineStyle(9, rim, .8).lineBetween(x, y + 9, x + dx, y + dy + 3);
            g.lineStyle(7, dent).lineBetween(x, y + 6, x + dx, y + dy);
        };
        toe(0, -36); toe(-26, -20); toe(26, -20); toe(0, 34);
    }
}

/** Развилка сверху: игрок смахивает порошу, сверяет следы с отпечатком и выбирает тропу Василисы. */
export class TracksScreen extends OverlayScreen {
    readonly fullscreen = true;
    private state;
    private root!: GameObjects.Container;
    private spots: Spot[] = [];
    private signs = new Map<Side, ReturnType<typeof puzzleButton>>();
    private crosses!: Pen;
    private status!: ReturnType<typeof statusPill>;
    private sniffButton!: ReturnType<typeof puzzleButton>;
    private last: { x: number; y: number } | null = null;

    constructor(fork: Fork) {
        super();
        this.state = createTracks(fork);
    }

    isSolved(): boolean { return this.state.solved; }

    create(root: GameObjects.Container): void {
        const { scene, state } = this;
        const { fork } = state;
        this.root = root;
        this.spots = [];
        this.last = null;
        if (!hasArt(scene, BG)) this.drawClearing();
        for (const side of SIDES) this.createTrail(side);
        for (const side of SIDES) {
            const [x, y] = PATH[side].sign;
            this.signs.set(side, puzzleButton(root, x * 19.2, y * 10.8, 300, 124, t(`go.${side}`), 34, `tracks-go-${side}`, () => this.choose(side)));
        }
        this.crosses = scene.add.graphics();
        root.add(this.crosses);
        this.drawPaper(fork);
        root.add(puzzleLabel(scene, 76, 84, `${t('title')} · ${fork} / 3`, 44, { strokeThickness: 6 }).setOrigin(0, .5));
        this.sniffButton = puzzleButton(root, NOTE.cx, NOTE.cy, 400, 126, t('sniff'), 34, 'tracks-sniff', () => {
            if (!canSniff(this.state)) return;
            this.state = sniff(this.state);
            this.services.sfx('sfx_click');
            this.explain(true);
        });
        this.status = statusPill(root, GAME_WIDTH / 2, 1006, 960, 32, 'tracks-status');
        scene.input.on('pointerdown', this.onDown, this);
        scene.input.on('pointermove', this.onMove, this);
        scene.input.on('pointerup', this.onUp, this);
        scene.events.once('shutdown', () => {
            scene.input.off('pointerdown', this.onDown, this);
            scene.input.off('pointermove', this.onMove, this);
            scene.input.off('pointerup', this.onUp, this);
        });
        this.refresh();
        if (state.reason) this.explain();
        else this.status.set(t(`start.${fork}`));
    }

    /** Пока картинки нет: ночная поляна сверху — тропы, круглые макушки ёлок, пни и камень под листок. */
    private drawClearing(): void {
        const g = this.scene.add.graphics();
        g.fillGradientStyle(0x223a63, 0x223a63, 0x5b77a9, 0x5b77a9).fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
        const lanes = SIDES.map(side => {
            const { from, to } = PATH[side];
            return { x1: from[0] * 19.2, y1: from[1] * 10.8, x2: to[0] * 19.2, y2: to[1] * 10.8 };
        });
        for (const [width, color, alpha] of [[330, 0x7f9bc9, .5], [286, 0xb9cdec, 1], [230, 0xcfdef5, 1]] as const) {
            g.lineStyle(width, color, alpha);
            for (const l of lanes) {
                const far = 1.45;   // тропа уходит за край сцены
                g.lineBetween(l.x1, l.y1, l.x1 + (l.x2 - l.x1) * far, l.y1 + (l.y2 - l.y1) * far);
            }
            g.fillStyle(color, alpha).fillCircle(GAME_WIDTH / 2, 860, width * .62).fillRect(GAME_WIDTH / 2 - width / 2, 860, width, 240);
        }
        const distance = (x: number, y: number) => Math.min(...lanes.map(l => {
            const dx = l.x2 - l.x1, dy = l.y2 - l.y1;
            const k = Math.max(0, Math.min(1.45, ((x - l.x1) * dx + (y - l.y1) * dy) / (dx * dx + dy * dy)));
            return Math.hypot(x - l.x1 - dx * k, y - l.y1 - dy * k);
        }), Math.hypot(x - GAME_WIDTH / 2, y - 1000));
        const rng = seeded(41);
        const trees: [number, number, number][] = [];
        for (let i = 0; i < 900 && trees.length < 95; i++) {
            const x = rng() * 2000 - 40, y = rng() * 1140 - 30, r = 46 + rng() * 52;
            if (distance(x, y) < 165 + r || trees.some(([a, b, c]) => Math.hypot(a - x, b - y) < (r + c) * .68)) continue;
            trees.push([x, y, r]);
        }
        for (const [x, y, r] of trees.sort((a, b) => a[1] - b[1])) {
            g.fillStyle(0x14264a, .45).fillEllipse(x + 12, y + r * .5, r * 2.1, r * 1.5);
            for (let ring = 0; ring < 4; ring++) {
                const size = r * (1 - ring * .23), cy = y - ring * r * .2;
                g.fillStyle([0x16343d, 0x1d454b, 0x27575a, 0x33696a][ring]).lineStyle(3, 0x0d1f2c, .8);
                const points = outline(Array.from({ length: 22 }, (_, i) => {
                    const angle = i / 22 * Math.PI * 2, radius = size * (i % 2 ? .82 : 1);
                    return [x + Math.cos(angle) * radius, cy + Math.sin(angle) * radius * .82] as const;
                }));
                g.fillPoints(points, true).strokePoints(points, true);
                g.fillStyle(0xe4eefc, .85).fillEllipse(x - size * .18, cy - size * .34, size * .95, size * .34);
            }
        }
        for (const [x, y] of [[640, 160], [1270, 170], [1420, 1010], [560, 1010]]) {
            for (let i = 0; i < 7; i++) g.fillStyle(0xb92f3c).fillCircle(x + Math.cos(i * 2.4) * 24, y + Math.sin(i * 2.4) * 15, 7);
        }
        g.fillStyle(0x182a4c, .5).fillEllipse(PAPER.cx + 10, PAPER.cy + 34, PAPER.w * 1.2, PAPER.h * 1.08);
        g.fillStyle(0x7c8bad).lineStyle(5, 0x24345a).fillEllipse(PAPER.cx, PAPER.cy + 16, PAPER.w * 1.18, PAPER.h * 1.06).strokeEllipse(PAPER.cx, PAPER.cy + 16, PAPER.w * 1.18, PAPER.h * 1.06);
        g.fillStyle(0xe6effc).fillEllipse(PAPER.cx, PAPER.cy, PAPER.w * 1.12, PAPER.h * .98);
        this.root.add(g);
    }

    private createTrail(side: Side): void {
        const { scene, root } = this;
        const { from, to } = PATH[side];
        const trail: Trail = FORKS[this.state.fork].trails[side];
        const x1 = from[0] * 19.2, y1 = from[1] * 10.8, dx = to[0] * 19.2 - x1, dy = to[1] * 10.8 - y1;
        const angle = Math.atan2(dx, -dy) + (trail.toward ? Math.PI : 0);
        const covers: GameObjects.Container[] = [];
        const rng = seeded(7 + this.state.fork * 10 + SIDES.indexOf(side));
        for (let index = 0; index < SPOTS; index++) {
            const at = .24 + index * .165;
            const x = x1 + dx * at, y = y1 + dy * at;
            const g = scene.add.graphics();
            const step = index % 2 ? 1 : -1;
            const shift = trail.groove && trail.print ? -34 : 0;
            if (trail.groove) {
                g.fillStyle(0xf4f8ff, .9).fillRoundedRect(shift ? 14 : -22, -62, 48, 128, 20);
                g.fillStyle(0x6573ae).fillRoundedRect(shift ? 17 : -19, -64, 42, 126, 19);
                g.lineStyle(3, 0x4d5a9a, .7);
                for (const line of [10, 21, 32]) g.lineBetween((shift ? 17 : -19) + line, -54, (shift ? 17 : -19) + line, 52);
            }
            if (trail.print) drawPrint(g, trail.print, shift + (trail.print === 'hare' ? 0 : step * (shift ? 10 : 26)), 0);
            const print = scene.add.container(x, y, [g]).setRotation(angle).setScale(1.12);
            const snow = scene.add.graphics();
            for (let i = 0; i < 9; i++) {
                const a = i / 9 * Math.PI * 2;
                snow.fillStyle(i % 2 ? 0xeef5ff : 0xdfeafb).fillCircle(Math.cos(a) * 44 + rng() * 14 - 7, Math.sin(a) * 40 + rng() * 12 - 6, 42 + rng() * 10);
            }
            snow.fillStyle(0xf7fbff).fillEllipse(-8, -14, 104, 76);
            for (let i = 0; i < 5; i++) snow.fillStyle(0xffffff).fillCircle(rng() * 110 - 55, rng() * 90 - 45, 3 + rng() * 3);
            const cover = scene.add.container(x, y, [snow]);
            const cleared = this.state.cleared[side][index];
            cover.setVisible(!cleared);
            this.spots.push({ side, index, x, y, snow: cover, wiped: cleared ? 1 : 0 });
            root.add(print);
            covers.push(cover);
        }
        root.add(covers);
    }

    /** Листок с отпечатком из муки на складе фабрики. */
    private drawPaper(fork: Fork): void {
        const { scene, root } = this;
        const g = scene.add.graphics();
        const w = 330, h = 300;
        g.fillStyle(0x23304f, .35).fillRoundedRect(-w / 2 + 8, -h / 2 + 10, w, h, 10);
        g.fillStyle(0xfff3d6).lineStyle(4, 0x5a3b27).fillRoundedRect(-w / 2, -h / 2, w, h, 10).strokeRoundedRect(-w / 2, -h / 2, w, h, 10);
        for (let y = -h / 2 + 26; y < h / 2; y += 34) g.fillStyle(0x7f93bd).fillCircle(-w / 2 + 16, y, 6);
        g.setAngle(-3).setPosition(PAPER.cx, PAPER.cy);
        const paw = scene.add.graphics({ x: PAPER.cx + 8, y: PAPER.cy - 22 }).setScale(1.35);
        drawPrint(paw, 'cat', 0, 0, 0x7a5236, 0xfff3d6);
        const ink = { color: UI_INK, strokeThickness: 0, wordWrap: { width: 285 } };
        root.add([g, paw,
            puzzleLabel(scene, PAPER.cx + 8, PAPER.cy - 116, t('paper.title'), 27, { ...ink, fontStyle: 'bold' }),
            puzzleLabel(scene, PAPER.cx + 8, PAPER.cy + 92, t(`paper.${fork}`), 27, ink)]);
    }

    private onDown(p: Input.Pointer): void {
        this.last = localPointer(this.root, p);
        this.wipe(this.last.x, this.last.y, WIPE_LENGTH / 2);
    }

    private onMove(p: Input.Pointer): void {
        if (!p.isDown || !this.last) return;
        const at = localPointer(this.root, p);
        const length = Math.hypot(at.x - this.last.x, at.y - this.last.y);
        // Быстрый мах: проверяем и точки между двумя событиями.
        const steps = Math.max(1, Math.ceil(length / 50));
        for (let i = 1; i <= steps; i++) {
            this.wipe(this.last.x + (at.x - this.last.x) * i / steps, this.last.y + (at.y - this.last.y) * i / steps, length / steps);
        }
        this.last = at;
    }

    private onUp(): void { this.last = null; }

    private wipe(x: number, y: number, amount: number): void {
        if (this.state.solved) return;
        for (const spot of this.spots) {
            if (spot.wiped >= 1 || Math.hypot(spot.x - x, spot.y - y) > WIPE_RADIUS) continue;
            spot.wiped = Math.min(1, spot.wiped + amount / WIPE_LENGTH);
            spot.snow.setAlpha(1 - spot.wiped * .55);
            if (spot.wiped < 1) continue;
            this.scene.tweens.add({ targets: spot.snow, alpha: 0, scale: 1.35, duration: 260, onComplete: () => spot.snow.setVisible(false) });
            this.services.sfx('sfx_step_snow');
            this.state = clearSpot(this.state, spot.side, spot.index);
            this.refresh();
            if (this.state.cleared[spot.side].filter(Boolean).length === SPOTS_TO_CHOOSE && !this.state.rejected.includes(spot.side)) this.status.set(t('compare'));
        }
    }

    private choose(side: Side): void {
        if (!canChoose(this.state, side)) return;
        this.state = choose(this.state, side);
        if (this.state.solved) {
            this.services.sfx('sfx_solve');
            this.status.set(t(`solved.${this.state.fork}`));
            this.refresh();
            this.scene.time.delayedCall(1300, () => this.solve());
            return;
        }
        this.services.sfx('sfx_nope');
        this.explain();
    }

    private explain(sniffed = false): void {
        this.refresh();
        const reason = this.state.reason;
        if (reason) this.status.set((sniffed ? `${t('sniffed')} ` : '') + t(`wrong.${reason}`));
    }

    private refresh(): void {
        const { rejected, solved, fork } = this.state;
        this.crosses.clear();
        for (const side of SIDES) {
            const ready = canChoose(this.state, side);
            this.signs.get(side)!.setState(ready, ready || (solved && FORKS[fork].answer === side));
            if (!rejected.includes(side)) continue;
            const [x, y] = [PATH[side].sign[0] * 19.2, PATH[side].sign[1] * 10.8];   // крест на указателе: следы остаются видны
            for (const [width, color] of [[26, 0x3b1420], [15, 0xc8434b]] as const) {
                this.crosses.lineStyle(width, color, .9).lineBetween(x - 58, y - 58, x + 58, y + 58).lineBetween(x + 58, y - 58, x - 58, y + 58);
            }
        }
        this.sniffButton.setState(canSniff(this.state));
    }
}
