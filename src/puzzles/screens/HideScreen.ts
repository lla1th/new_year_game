import type { GameObjects } from 'phaser';
import { isPlaceholder } from '../../game/assets/placeholder';
import { getGameData } from '../../game/data/gameData';
import { OverlayScreen, PANEL_W } from '../../game/scenes/OverlayScene';
import { UI_GOLD } from '../../ui/canvasTheme';
import { createHide, guess, ROUNDS, roundInfo, tellStrength, type HideState, type Tell } from '../logic/hide';
import { puzzleLabel } from './puzzleStyle';
import { loadArcadeProgress, saveArcadeProgress } from '../../state/SaveService';

const t = (id: string) => getGameData()?.texts.t(`factory.hide.${id}`) ?? id;

const BELT_Y = 150;
const ROW_Y = 40;
const ROW_W = 960;
const FIG_W = 130;
const FIG_H = 180;
const SLIDE = 1250;
const EDGE_FADE = 48;

// Картинки по заданию docs/fix/FACTORY_CHATGPT.md. Пока их нет — фигурки рисуются кодом.
// Пряня и пряники — одна и та же картинка: в покое его не отличить, выдают только кадры blink/peek.
const ART = {
    bg: 'close_hide',
    cookie: 'hide_cookie',
    blink: 'hide_pryanya_blink',
    peek: 'hide_pryanya_peek',
} as const;

/** Сколько реплик «Попался!» у бесконечных пряток (`factory.hide.arcade.caught.N`). */
export const ARCADE_CAUGHT_LINES = 6;

type Eyes = 'open' | 'closed' | 'left' | 'right';

interface Figure {
    box: GameObjects.Container;
    face: GameObjects.Graphics | GameObjects.Image;
    hider: boolean;
    baseX: number;
    baseY: number;
}

/** Пряничный человечек для заглушки: все одинаковые, отличается только «живое» движение. */
function drawCookie(g: GameObjects.Graphics, eyes: Eyes): void {
    const dough = 0xc8742f, edge = 0x6b3416, icing = 0xfff4dc;
    g.clear();
    g.fillStyle(0x1d1218, 0.45).fillEllipse(0, 84, 96, 18);
    g.fillStyle(dough).lineStyle(4, edge);
    g.fillEllipse(-19, 62, 28, 44).strokeEllipse(-19, 62, 28, 44);
    g.fillEllipse(19, 62, 28, 44).strokeEllipse(19, 62, 28, 44);
    g.fillEllipse(-41, 4, 40, 22).strokeEllipse(-41, 4, 40, 22);
    g.fillEllipse(41, 4, 40, 22).strokeEllipse(41, 4, 40, 22);
    g.fillRoundedRect(-31, -14, 62, 76, 22).strokeRoundedRect(-31, -14, 62, 76, 22);
    g.fillCircle(0, -44, 36).strokeCircle(0, -44, 36);
    g.lineStyle(3, icing);
    for (const [x, y] of [[-55, 4], [55, 4], [-19, 78], [19, 78]] as const) {
        g.beginPath().moveTo(x - 7, y - 4).lineTo(x - 2, y + 4).lineTo(x + 3, y - 4).lineTo(x + 8, y + 4).strokePath();
    }
    g.fillStyle(icing).fillCircle(0, 8, 5).fillCircle(0, 30, 5);
    g.lineStyle(3, edge).beginPath().arc(0, -34, 11, 0.25, Math.PI - 0.25).strokePath();
    for (const x of [-13, 13]) {
        if (eyes === 'closed') {
            g.lineStyle(3, edge).beginPath().arc(x, -52, 6, 0.2, Math.PI - 0.2).strokePath();
            continue;
        }
        g.fillStyle(icing).fillCircle(x, -52, 7);
        const dx = eyes === 'left' ? -3 : eyes === 'right' ? 3 : 0;
        g.fillStyle(0x2a1610).fillCircle(x + dx, -51, 3.4);
    }
}

export class HideScreen extends OverlayScreen {
    private state: HideState;
    private root!: GameObjects.Container;
    private row: Figure[] = [];
    private rule!: GameObjects.Text;
    private status!: GameObjects.Text;
    private progress!: GameObjects.Text;
    private stripes!: GameObjects.Graphics;
    private busy = false;
    /** Номер ряда: таймеры прошлых рядов проверяют его и замолкают. */
    private generation = 0;

    /** Мини-игра после прохождения: раунды бесконечные, номер раунда хранится отдельно от сохранения. */
    constructor(private readonly arcade = false) {
        super();
        this.state = createHide(Math.random, arcade, arcade ? loadArcadeProgress().hide : 0);
    }

    isSolved(): boolean { return this.state.solved; }

    private hasArt(key: string): boolean {
        return this.scene.textures.exists(key) && !isPlaceholder(key);
    }

    private get rowWidth() { return this.mobile ? 1260 : ROW_W; }
    private get drawBeltArt() { return this.mobile || !this.hasArt(ART.bg); }

    create(container: GameObjects.Container): void {
        const { scene } = this;
        this.root = container;
        this.busy = false;
        this.row = [];
        const belt = scene.add.graphics();
        // Если есть нарисованный крупный план ленты (close_hide), рисованная заглушка ленты не нужна.
        const margin = this.mobile ? 34 : 60;
        if (this.drawBeltArt) belt.fillStyle(0x2a1d22).fillRoundedRect(-this.rowWidth / 2 - margin, BELT_Y - 26, this.rowWidth + margin * 2, 64, 18);
        if (this.drawBeltArt) {
            belt.fillStyle(0x4b3a3d).fillRect(-this.rowWidth / 2 - 30, BELT_Y - 18, this.rowWidth + 60, 30);
            belt.fillStyle(0xb9894a);
            for (let x = -this.rowWidth / 2 - 30; x <= this.rowWidth / 2 + 30; x += 70) belt.fillCircle(x, BELT_Y + 26, 11);
        }
        this.stripes = scene.add.graphics().setVisible(this.drawBeltArt);
        this.drawStripes(0);
        container.add([
            belt, this.stripes,
            puzzleLabel(scene, 0, -340, t('title'), this.mobile ? 50 : 42, { color: UI_GOLD }),
        ]);
        this.rule = puzzleLabel(scene, 0, -260, '', this.mobile ? 36 : 27, { wordWrap: { width: this.mobile ? 1250 : 980 } });
        this.progress = puzzleLabel(scene, 0, -190, '', this.mobile ? 38 : 30);
        this.status = puzzleLabel(scene, 0, 270, '', this.mobile ? 38 : 28, { color: UI_GOLD, wordWrap: { width: this.mobile ? 1250 : 1000 } }).setName('hide-status');
        container.add([this.rule, this.progress, this.status]);
        scene.events.once('shutdown', () => { this.generation++; });
        if (this.state.solved) {
            this.status.setText(t('solved'));
            this.updateProgress();
            return;
        }
        this.buildRow();
    }

    private drawStripes(offset: number): void {
        const g = this.stripes.clear();
        g.lineStyle(3, 0x6c5654);
        for (let x = -this.rowWidth / 2 - 40 + (offset % 40); x < this.rowWidth / 2 + 40; x += 40) g.lineBetween(x, BELT_Y - 18, x + 12, BELT_Y + 12);
    }

    private updateProgress(): void {
        this.progress.setText(this.arcade ? t('arcade.round').replace('{n}', String(this.state.round + 1))
            : ROUNDS.map((_, i) => (i < this.state.round ? '●' : '○')).join('   '));
    }

    /** Новый ряд въезжает справа, когда с ленты уходит предыдущий. */
    private buildRow(outgoing?: Figure[]): void {
        const { scene } = this;
        const generation = ++this.generation;
        const { slots, tell } = roundInfo(this.state);
        this.rule.setText(t(this.arcade ? `arcade.rule.${tell}` : `rule.${tell}`));
        this.updateProgress();
        const step = this.rowWidth / slots;
        this.row = Array.from({ length: slots }, (_, slot) => {
            const hider = slot === this.state.hider;
            const x = -this.rowWidth / 2 + step * (slot + 0.5);
            const baseY = ROW_Y + (Math.random() * 8 - 4) - (this.mobile ? 36 : 0);
            const face = this.makeFace();
            const zoom = this.mobile ? Math.min(1.65, (step - 9) / FIG_W) : 1;
            const hit = scene.add.rectangle(0, 0, this.mobile ? (step - 6) / zoom : FIG_W, this.mobile ? 205 : FIG_H).setName(`hide-${slot}`);
            const box = scene.add.container(x + (outgoing ? SLIDE : 0), baseY, [face, hit]);
            // Чуть разный наклон, чтобы Пряня не выделялся тем, что стоит ровнее всех.
            box.setAngle(this.mobile ? 0 : Math.random() * 8 - 4).setScale(zoom * (this.mobile ? 1 : 0.94 + Math.random() * 0.08));
            hit.setInteractive({ cursor: 'var(--cursor-action)' });
            hit.on('pointerdown', () => this.pick(slot));
            this.root.add(box);
            if (outgoing) box.setAlpha(0);
            return { box, face, hider, baseX: x, baseY };
        });
        if (!outgoing) { this.scheduleTell(generation); return; }
        this.busy = true;
        this.status.setText(t('moving'));
        this.moveBelt(outgoing, this.row, () => {
            if (generation !== this.generation) return;
            this.busy = false;
            this.status.setText('');
            this.scheduleTell(generation);
        });
    }

    private makeFace(): GameObjects.Graphics | GameObjects.Image {
        if (this.hasArt(ART.cookie)) return this.scene.add.image(0, 0, ART.cookie).setDisplaySize(FIG_W, FIG_H);
        const g = this.scene.add.graphics();
        drawCookie(g, 'open');
        return g;
    }

    private moveBelt(outgoing: Figure[], incoming: Figure[], done: () => void): void {
        const travel = { x: 0 };
        const halfWidth = this.mobile ? this.rowWidth / 2 + 30 : this.hasArt(ART.bg) ? PANEL_W / 2 - 6 : ROW_W / 2 + 60;
        this.scene.tweens.add({
            targets: travel, x: SLIDE, duration: 700, ease: 'Sine.easeInOut',
            onUpdate: () => {
                this.drawStripes(-travel.x);
                for (const f of outgoing) this.moveFigure(f, -travel.x, halfWidth);
                for (const f of incoming) this.moveFigure(f, SLIDE - travel.x, halfWidth);
            },
            onComplete: () => {
                for (const f of outgoing) f.box.destroy();
                done();
            },
        });
    }

    private moveFigure(figure: Figure, offset: number, halfWidth: number): void {
        const { box } = figure;
        const x = figure.baseX + offset;
        // Тень рисованной фигурки на 3 пикселя ниже её обычной высоты.
        const halfHeight = FIG_H / 2 + 3;
        const extent = FIG_W / 2 * box.scaleX * Math.abs(Math.cos(box.rotation))
            + halfHeight * box.scaleY * Math.abs(Math.sin(box.rotation));
        const spaceToEdge = halfWidth - Math.abs(x) - extent;
        box.x = x;
        box.setAlpha(Math.max(0, Math.min(1, spaceToEdge / EDGE_FADE)));
    }

    private setEyes(f: Figure, eyes: Eyes): void {
        if (!('setTexture' in f.face)) { drawCookie(f.face, eyes); return; }
        const frame = eyes === 'closed' ? ART.blink : eyes === 'open' ? ART.cookie : ART.peek;
        const key = this.hasArt(frame) ? frame : ART.cookie;
        f.face.setTexture(key).setDisplaySize(FIG_W, FIG_H).setFlipX(eyes === 'left');
    }

    private scheduleTell(generation: number): void {
        const clear = tellStrength(this.state) === 'clear';
        const later = this.arcade ? Math.min(this.state.round, 12) * 60 : 0;   // в мини-игре Пряня с каждым раундом терпеливее
        const wait = clear ? 900 + Math.random() * 600 : 1500 + later + Math.random() * 1300;
        this.scene.time.delayedCall(wait, () => {
            if (generation !== this.generation || this.state.solved) return;
            if (!this.busy) this.doTell(roundInfo(this.state).tell, clear);
            this.scheduleTell(generation);
        });
    }

    private doTell(tell: Tell, clear: boolean): void {
        const f = this.row.find(r => r.hider);
        if (!f) return;
        const hold = clear ? 900 : this.arcade ? Math.max(220, 380 - this.state.round * 12) : 380;
        if (tell === 'blink') this.setEyes(f, 'closed');
        if (tell === 'peek' || (tell === 'wiggle' && clear)) this.setEyes(f, Math.random() < 0.5 ? 'left' : 'right');
        if (tell === 'wiggle') {
            this.scene.tweens.add({ targets: f.box, y: f.baseY - (clear ? 16 : 8), duration: 90, yoyo: true, repeat: clear ? 3 : 1 });
        }
        if (clear) this.sparkle(f);
        this.scene.time.delayedCall(hold, () => { if (f.box.active) this.setEyes(f, 'open'); });
    }

    /** Явная подсказка: блик глазури над Пряней. */
    private sparkle(f: Figure): void {
        const glint = this.scene.add.graphics({ x: f.box.x + 34, y: f.box.y - 92 });
        glint.fillStyle(0xffe7a3).fillTriangle(-4, 0, 4, 0, 0, -18).fillTriangle(-4, 0, 4, 0, 0, 18)
            .fillTriangle(0, -4, 0, 4, -18, 0).fillTriangle(0, -4, 0, 4, 18, 0);
        this.root.add(glint);
        this.scene.tweens.add({ targets: glint, alpha: 0, scale: 1.6, duration: 700, onComplete: () => glint.destroy() });
    }

    private pick(slot: number): void {
        if (this.busy || this.state.solved) return;
        const figure = this.row[slot];
        this.state = guess(this.state, slot);
        if (this.state.result === 'miss') {
            this.services.sfx('sfx_nope');
            this.scene.tweens.add({ targets: figure.box, angle: figure.box.angle + 5, duration: 70, yoyo: true, repeat: 1 });
            this.status.setText(t(tellStrength(this.state) === 'clear' ? 'miss_clear' : 'miss'));
            return;
        }
        this.busy = true;
        this.generation++;
        this.updateProgress();
        this.setEyes(figure, 'open');
        this.scene.tweens.add({ targets: figure.box, y: figure.baseY - 60, angle: 0, duration: 220, yoyo: true, ease: 'Quad.easeOut' });
        if (this.state.solved) {
            this.services.sfx('sfx_solve');
            this.status.setText(t('solved'));
            this.scene.time.delayedCall(1400, () => this.solve());
            return;
        }
        this.services.sfx('sfx_click');
        if (this.arcade) {
            saveArcadeProgress({ hide: this.state.round });
            this.status.setText(t(`arcade.caught.${this.state.round % ARCADE_CAUGHT_LINES}`));
        } else this.status.setText(t(`caught.${this.state.round}`));
        this.scene.time.delayedCall(1500, () => {
            if (!this.root.active) return;
            this.buildRow(this.row);
        });
    }
}
