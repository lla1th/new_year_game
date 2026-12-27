import type { GameObjects, Input } from 'phaser';
import { getGameData } from '../../game/data/gameData';
import { GAME_WIDTH } from '../../game/data/types';
import { OverlayScreen } from '../../game/scenes/OverlayScene';
import { UI_INK } from '../../ui/canvasTheme';
import { canChoose, canSniff, choose, clearSpot, createTracks, FORKS, SIDES, sniff, SPOTS, SPOTS_TO_CHOOSE, type Fork, type Print, type Side, type Trail } from '../logic/tracks';
import { seeded, sprite, statusPill, zone } from './fullScene';
import { localPointer } from './mobileLayout';
import { puzzleButton, puzzleLabel } from './puzzleStyle';

const PRINTS = 'pz_tracks_prints';
const FRAME: Record<Print | 'groove', number> = { cat: 0, fox: 1, dog: 2, hare: 3, crow: 4, groove: 5 };
const PAPER = zone(2, 22, 61, 89);
const NOTE = zone(74, 97, 76, 92);
/** Тропы: от развилки внизу к лесу; ширина полосы — 14 % сцены. */
const PATH: Record<Side, { from: [number, number]; to: [number, number]; sign: [number, number] }> = {
    left: { from: [50, 84], to: [10, 27], sign: [10.5, 21] },
    ahead: { from: [50, 72], to: [50, 16], sign: [50, 13] },
    right: { from: [50, 84], to: [90, 27], sign: [89.5, 21] },
};
const WIPE_RADIUS = 82;

const t = (id: string) => getGameData()?.texts.t(`forest.tracks.${id}`) ?? id;

interface Spot { side: Side; index: number; x: number; y: number; snow: GameObjects.Container; print: GameObjects.Container; wiped: number }

/** Развилка сверху: игрок смахивает порошу, сверяет следы с отпечатком и выбирает тропу Василисы. */
export class TracksScreen extends OverlayScreen {
    readonly fullscreen = true;
    readonly bg = 'pz_tracks_bg';
    readonly art = [PRINTS];
    private state;
    private root!: GameObjects.Container;
    private spots: Spot[] = [];
    private signs = new Map<Side, ReturnType<typeof puzzleButton>>();
    private crosses!: GameObjects.Graphics;
    private status!: ReturnType<typeof statusPill>;
    private sniffButton!: ReturnType<typeof puzzleButton>;
    private progressLabels = new Map<Side, GameObjects.Text>();
    private activePointer?: number;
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
        this.activePointer = undefined;
        this.last = null;
        for (const side of SIDES) this.createTrail(side);
        for (const side of SIDES) {
            const [x, y] = PATH[side].sign;
            const count = puzzleLabel(scene, x * 19.2, y * 10.8 + 89, '', 30, { strokeThickness: 5 });
            this.progressLabels.set(side, count);
            root.add(count);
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
        scene.input.on('pointerupoutside', this.onUp, this);
        scene.events.once('shutdown', () => {
            scene.input.off('pointerdown', this.onDown, this);
            scene.input.off('pointermove', this.onMove, this);
            scene.input.off('pointerup', this.onUp, this);
            scene.input.off('pointerupoutside', this.onUp, this);
        });
        this.refresh();
        if (state.reason) this.explain();
        else this.status.set(t(`start.${fork}`));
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
            const step = index % 2 ? 1 : -1;
            const shift = trail.groove && trail.print ? -34 : 0;
            const marks: GameObjects.Image[] = [];
            if (trail.groove) marks.push(sprite(scene, PRINTS, FRAME.groove, 200, 176).setX(shift ? 42 : 0));
            if (trail.print) marks.push(sprite(scene, PRINTS, FRAME[trail.print], 100, 128).setX(shift + (trail.print === 'hare' ? 0 : step * (shift ? 8 : 26))));
            const print = scene.add.container(x, y, marks).setRotation(angle);
            const snow = scene.add.graphics();
            // Пороша пропускает цвет нарисованной тропы. Сам след проявляем только при смахивании.
            const width = 145 + rng() * 22;
            for (let layer = 0; layer < 9; layer++) {
                const w = width - layer * 11;
                snow.fillStyle(0x405caa, .075).fillEllipse(0, 11, w, w * .53);
                snow.fillStyle(0xe4efff, .14).fillEllipse(-3, -3, w, w * .56);
            }
            for (let i = 0; i < 23; i++) {
                const px = rng() * 124 - 62, py = rng() * 54 - 27;
                snow.fillStyle(0xffffff, .45 + rng() * .5).fillCircle(px, py, 1 + rng() * 2.4);
            }
            snow.setAngle(rng() * 20 - 10);
            const cover = scene.add.container(x, y, [snow]);
            const cleared = this.state.cleared[side][index];
            print.setAlpha(cleared ? 1 : 0);
            cover.setVisible(!cleared);
            this.spots.push({ side, index, x, y, snow: cover, print, wiped: cleared ? 1 : 0 });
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
        const paw = sprite(scene, PRINTS, FRAME.cat, 150, 150).setPosition(PAPER.cx + 8, PAPER.cy - 14).setAngle(-3);
        const ink = { color: UI_INK, strokeThickness: 0, wordWrap: { width: 285 } };
        root.add([g, paw,
            puzzleLabel(scene, PAPER.cx + 8, PAPER.cy - 116, t('paper.title'), 27, { ...ink, fontStyle: 'bold' }),
            puzzleLabel(scene, PAPER.cx + 8, PAPER.cy + 92, t(`paper.${fork}`), 27, ink)]);
    }

    private onDown(p: Input.Pointer): void {
        if (this.activePointer !== undefined || p.rightButtonDown()) return;
        this.activePointer = p.id;
        this.last = localPointer(this.root, p);
        this.wipe(this.last.x, this.last.y);
    }

    private onMove(p: Input.Pointer): void {
        if (p.id !== this.activePointer || !p.isDown || !this.last) return;
        const at = localPointer(this.root, p);
        const length = Math.hypot(at.x - this.last.x, at.y - this.last.y);
        // Быстрый мах: проверяем и точки между двумя событиями.
        const steps = Math.max(1, Math.ceil(length / 50));
        for (let i = 1; i <= steps; i++) {
            this.wipe(this.last.x + (at.x - this.last.x) * i / steps, this.last.y + (at.y - this.last.y) * i / steps);
        }
        this.last = at;
    }

    private onUp(p: Input.Pointer): void {
        if (p.id !== this.activePointer) return;
        this.activePointer = undefined;
        this.last = null;
    }

    private wipe(x: number, y: number): void {
        if (this.state.solved) return;
        // В зоне пересечения кругов выбираем только ближайший отпечаток.
        let nearest: Spot | undefined;
        let radius = WIPE_RADIUS;
        for (const spot of this.spots) {
            const d = Math.hypot(spot.x - x, spot.y - y);
            if (d <= radius) { nearest = spot; radius = d; }
        }
        if (nearest && !nearest.wiped) {
            const spot = nearest;
            spot.wiped = 1;
            this.scene.tweens.add({ targets: spot.print, alpha: 1, duration: 185 });
            for (const dx of [-50, 0, 50]) {
                const snow = this.scene.add.circle(x, y, 8, 0xffffff);
                this.root.add(snow);
                this.scene.tweens.add({ targets: snow, x: x + dx, y: y - 52, alpha: 0, duration: 230, onComplete: () => snow.destroy() });
            }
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
            const count = this.state.cleared[side].filter(Boolean).length;
            this.progressLabels.get(side)!.setText(count && !ready && !solved && !rejected.includes(side) ? 'Открыто 1 из 2' : '');
            this.signs.get(side)!.setState(ready, ready || (solved && FORKS[fork].answer === side));
            if (!rejected.includes(side)) continue;
            const sample = this.spots.find(s => s.side === side && s.wiped);
            if (sample) this.crosses.lineStyle(6, 0xc8434b, .85).strokeCircle(sample.x, sample.y, 74);
            const [x, y] = [PATH[side].sign[0] * 19.2, PATH[side].sign[1] * 10.8];   // крест на указателе: следы остаются видны
            for (const [width, color] of [[26, 0x3b1420], [15, 0xc8434b]] as const) {
                this.crosses.lineStyle(width, color, .9).lineBetween(x - 58, y - 58, x + 58, y + 58).lineBetween(x + 58, y - 58, x - 58, y + 58);
            }
        }
        this.sniffButton.setState(canSniff(this.state));
    }
}
