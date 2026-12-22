import type { GameObjects, Scene } from 'phaser';
import { getGameData } from '../../game/data/gameData';
import { GAME_HEIGHT, GAME_WIDTH } from '../../game/data/types';
import { OverlayScreen } from '../../game/scenes/OverlayScene';
import { loadArcadeProgress, saveArcadeProgress } from '../../state/SaveService';
import { UI_GOLD, UI_INK } from '../../ui/canvasTheme';
import { ask, choosing, COOKIES, createArcadeRound, createHide, impostors, PRYANYA, STORY_CLUES, tap, type ArcadeRound, type Clue, type Cookie, type HideState } from '../logic/hide';
import { hasArt, outline, seeded, zone } from './fullScene';
import { puzzleButton, puzzleLabel } from './puzzleStyle';

const BG = 'pz_hide_bg';
const SPEECH = zone(4, 76, 3, 20);
const ROWS = [zone(4, 76, 24, 52), zone(4, 76, 60, 88)] as const;
const ASK = zone(79, 97, 24, 40);
const NOTE = zone(79, 97, 46, 92);
const PER_ROW = 6;
const KONDITER = 'hide_konditer';
/** Сколько реплик «Попался!» у бесконечных пряток (`factory.hide.arcade.caught.N`). */
export const ARCADE_CAUGHT_LINES = 6;

const t = (id: string) => getGameData()?.texts.t(`factory.hide.${id}`) ?? id;
const clueKey = ({ trait, value }: Clue) => `${trait}.${value}`;
type Pen = GameObjects.Graphics;
type Mood = 'calm' | 'peek' | 'angry';

/** Пряник: тело у всех одно, отличаются завиток, рукава, пуговицы и бабочка. */
function drawCookie(g: Pen, cookie: Cookie, mood: Mood = 'calm', back = false): void {
    const dough = back ? 0xae5c58 : 0xcf7c33, light = 0xe2994c, edge = back ? 0x8d4147 : 0x5c2c12, icing = 0xfff6e0;
    g.clear();
    g.fillStyle(0x3d1420, .3).fillEllipse(0, 139, 150, 26);
    g.fillStyle(dough).lineStyle(6, edge);
    for (const side of [-1, 1]) g.fillEllipse(side * 30, 98, 48, 82).strokeEllipse(side * 30, 98, 48, 82);
    for (const side of [-1, 1]) g.fillEllipse(side * 66, 12, 62, 40).strokeEllipse(side * 66, 12, 62, 40);
    g.fillRoundedRect(-48, -28, 96, 122, 36).strokeRoundedRect(-48, -28, 96, 122, 36);
    g.fillCircle(0, -78, 58).strokeCircle(0, -78, 58);
    if (back) return;
    g.fillStyle(light, .55).fillEllipse(-16, -98, 58, 40).fillEllipse(-16, 6, 34, 54);
    const wave = (x: number, y: number, dx: number, dy: number) => {
        for (const [width, color] of [[11, edge], [7, icing]] as const) {
            g.lineStyle(width, color).beginPath().moveTo(x - dx * 1.5 - dy * .5, y - dy * 1.5 + dx * .5);
            for (let i = -1; i <= 1.5; i += .5) g.lineTo(x + dx * i + (Math.round(i * 2) % 2 ? -dy : dy) * .5, y + dy * i + (Math.round(i * 2) % 2 ? dx : -dx) * .5);
            g.strokePath();
        }
    };
    for (const side of [-1, 1]) wave(side * 30, 122, 15, 0);
    if (cookie.sleeves) for (const side of [-1, 1]) wave(side * 80, 12, 0, 14);
    if (cookie.hair === 'curl') {
        for (const [width, color] of [[21, edge], [14, icing]] as const) {
            g.lineStyle(width, color);
            g.beginPath().arc(-6, -96, 47, Math.PI * .98, Math.PI * 1.55).strokePath();
            g.beginPath().arc(10, -148, 19, Math.PI * .7, Math.PI * 2.45).strokePath();
        }
    } else {
        for (const [width, color] of [[17, edge], [11, icing]] as const) {
            g.lineStyle(width, color).beginPath().moveTo(-48, -104);
            for (const [x, y] of [[-34, -122], [-20, -103], [-4, -125], [12, -104], [28, -123], [48, -104]]) g.lineTo(x, y);
            g.strokePath();
        }
    }
    for (let i = 0; i < cookie.buttons; i++) {
        const y = cookie.buttons === 2 ? 28 + i * 34 : 16 + i * 28;
        g.fillStyle(edge).fillCircle(0, y, 12).fillStyle(icing).fillCircle(0, y, 9);
    }
    if (cookie.bow) {
        g.fillStyle(0xc4283a).lineStyle(5, 0x4f0f1a);
        for (const side of [-1, 1]) g.fillTriangle(0, -17, side * 36, -36, side * 36, 3).strokeTriangle(0, -17, side * 36, -36, side * 36, 3);
        g.fillCircle(0, -17, 10).strokeCircle(0, -17, 10);
    }
    for (const x of [-21, 21]) {
        g.fillStyle(0xfffdf6).lineStyle(3, edge).fillEllipse(x, -80, 25, 29).strokeEllipse(x, -80, 25, 29);
        g.fillStyle(0x2a1208).fillCircle(x + (mood === 'peek' ? 6 : 0), -79, 8).fillStyle(0xffffff).fillCircle(x - 3 + (mood === 'peek' ? 6 : 0), -83, 3);
        g.lineStyle(6, icing);
        const inner = mood === 'angry' ? -96 : -104, outer = mood === 'angry' ? -108 : -103;
        g.lineBetween(x - Math.sign(x) * 11, inner, x + Math.sign(x) * 11, outer);
    }
    if (mood === 'angry') g.fillStyle(0x4f1712).lineStyle(4, icing).fillEllipse(0, -48, 27, 21).strokeEllipse(0, -48, 27, 21);
    else g.lineStyle(5, icing).beginPath().arc(0, -57, 13, .3, Math.PI - .3).strokePath();
}

interface Figure { box: GameObjects.Container; face: Pen; x: number; y: number }

/** Две ленты с пряниками: по приметам рассеянного Кондитера найти среди них Пряню. */
export class HideScreen extends OverlayScreen {
    readonly fullscreen = true;
    private state = createHide();
    private round: ArcadeRound | null = null;
    private roundNumber = 0;
    private startedAt = 0;
    private busy = false;
    private root!: GameObjects.Container;
    private row!: GameObjects.Container;
    private figures: Figure[] = [];
    private speech!: GameObjects.Text;
    private notes!: GameObjects.Container;
    private askButton: ReturnType<typeof puzzleButton> | null = null;
    private timer: GameObjects.Text | null = null;

    /** Мини-игра после прохождения: приметы верные и сразу все, раунды бесконечные, на время. */
    constructor(private readonly arcade = false) {
        super();
        if (arcade) this.roundNumber = loadArcadeProgress().hide;
    }

    isSolved(): boolean { return this.state.solved; }

    private get cookies(): readonly Cookie[] { return this.round?.cookies ?? COOKIES; }

    preload(scene: Scene): void {
        if (!scene.textures.exists(KONDITER)) scene.load.image(KONDITER, `${import.meta.env.BASE_URL}assets/img/portraits/portrait_konditer.png`);
    }

    create(root: GameObjects.Container): void {
        const { scene } = this;
        this.root = root;
        this.busy = false;
        if (!hasArt(scene, BG)) this.drawMachine();
        this.drawSpeech();
        this.drawNote();
        this.row = scene.add.container();
        this.notes = scene.add.container();
        root.add([this.row, this.notes]);
        if (this.arcade) {
            this.timer = puzzleLabel(scene, ASK.cx, ASK.cy, '', 40, { strokeThickness: 5 }).setName('hide-time');
            root.add(this.timer);
            scene.events.on('update', this.tick, this);
            scene.events.once('shutdown', () => scene.events.off('update', this.tick, this));
            this.nextRound();
            return;
        }
        this.askButton = puzzleButton(root, ASK.cx, ASK.cy, ASK.w - 6, 150, t('ask'), 34, 'hide-ask', () => this.askKonditer());
        this.buildRow();
        this.refresh();
        const { asked, solved } = this.state;
        this.say(solved ? 'solved' : asked ? `clue.${clueKey(STORY_CLUES[asked - 1])}` : 'intro');
    }

    private drawMachine(): void {
        const { scene, root } = this;
        const g = scene.add.graphics();
        g.fillGradientStyle(0xd98a95, 0xd98a95, 0xb9606f, 0xb9606f).fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
        for (let x = 0; x < GAME_WIDTH; x += 160) g.fillStyle(0xffffff, .045).fillRect(x, 0, 80, GAME_HEIGHT);
        // Глазурь стекает с крыши пряничного домика.
        g.fillStyle(0xfff4e4).fillRect(0, 0, GAME_WIDTH, 16);
        const rng = seeded(12);
        for (let x = 24; x < GAME_WIDTH; x += 76) g.fillRoundedRect(x - 26, -30, 54, 58 + rng() * 26, 26);
        for (const { y, h } of ROWS) {
            const top = y + h;
            g.fillStyle(0x3a1c26, .35).fillRect(0, top + 40, GAME_WIDTH, 22);
            g.fillStyle(0x7fc6ae).lineStyle(6, 0x23493f).fillRoundedRect(-20, top - 2, 1530, 54, 18).strokeRoundedRect(-20, top - 2, 1530, 54, 18);
            g.fillStyle(0x4b3038).fillRect(0, top, 1490, 18);
            for (let x = 34; x < 1480; x += 92) g.fillStyle(0xfff4e4).fillCircle(x, top + 34, 11).fillStyle(0x23493f).fillCircle(x, top + 34, 4);
        }
        // Леденцовая колонна между лентами и пультом.
        g.fillStyle(0xfff6ea).lineStyle(6, 0x5a2331).fillRoundedRect(1474, 200, 30, 840, 15).strokeRoundedRect(1474, 200, 30, 840, 15);
        for (let y = 216; y < 1000; y += 62) g.fillStyle(0xcf3345).fillPoints(outline([[1477, y + 26], [1501, y], [1501, y + 26], [1477, y + 52]]), true);
        root.add(g);
    }

    private drawSpeech(): void {
        const { scene, root } = this;
        const g = scene.add.graphics();
        const { x, y, w, h } = SPEECH;
        g.fillStyle(0x3a1c26, .35).fillRoundedRect(x + 6, y + 14, w, h, 30);
        g.fillStyle(0xfff3d6).lineStyle(5, 0x5a3b27).fillRoundedRect(x, y + 6, w, h, 30).strokeRoundedRect(x, y + 6, w, h, 30);
        root.add(g);
        const portrait = !this.arcade && scene.textures.exists(KONDITER);
        if (portrait) root.add(scene.add.image(x + 108, y + h / 2 + 4, KONDITER).setDisplaySize(176, 176));
        const left = x + (portrait ? 214 : 40), width = x + w - 34 - left;
        root.add(puzzleLabel(scene, left, y + 40, t(this.arcade ? 'arcade.title' : 'title'), 27, { color: '#9a5a2c', strokeThickness: 0, fontStyle: 'bold' }).setOrigin(0, .5));
        this.speech = puzzleLabel(scene, left, y + h / 2 + 24, '', 36, { color: UI_INK, strokeThickness: 0, align: 'left', wordWrap: { width } }).setOrigin(0, .5).setName('hide-status');
        root.add(this.speech);
    }

    private drawNote(): void {
        const g = this.scene.add.graphics();
        const { x, y, w, h } = NOTE;
        g.fillStyle(0x3a1c26, .35).fillRoundedRect(x + 7, y + 9, w, h, 12);
        g.fillStyle(0xfff3d6).lineStyle(4, 0x5a3b27).fillRoundedRect(x, y, w, h, 12).strokeRoundedRect(x, y, w, h, 12);
        for (let line = y + 118; line < y + h - 20; line += 92) g.lineStyle(2, 0xc9a878, .7).lineBetween(x + 20, line, x + w - 20, line);
        this.root.add([g, puzzleLabel(this.scene, x + w / 2, y + 48, t('traits'), 32, { color: '#9a5a2c', strokeThickness: 0, fontStyle: 'bold' })]);
    }

    private buildRow(): void {
        const { scene } = this;
        this.row.removeAll(true);
        this.figures = this.cookies.map((cookie, i) => {
            const z = ROWS[Math.floor(i / PER_ROW)];
            const step = z.w / PER_ROW;
            const x = z.x + step * (i % PER_ROW + .5), y = z.y + z.h - 146;
            const face = scene.add.graphics();
            const hit = scene.add.rectangle(0, -10, step - 12, 308).setName(`hide-${i}`).setInteractive({ cursor: 'var(--cursor-action)' });
            hit.on('pointerdown', () => this.pick(i));
            const box = scene.add.container(x, y, [face, hit]);
            drawCookie(face, cookie);
            this.row.add(box);
            return { box, face, x, y };
        });
    }

    private say(key: string): void { this.speech.setText(t(key)); }

    private writeNotes(clues: readonly Clue[]): void {
        this.notes.removeAll(true);
        clues.forEach((clue, i) => {
            const wrong = this.state.solved && !this.arcade && clue === STORY_CLUES[3];
            const text = puzzleLabel(this.scene, NOTE.cx, NOTE.y + 118 + 92 * i + 46, t(`note.${clueKey(clue)}`), 32, { color: wrong ? '#b3262f' : UI_INK, strokeThickness: 0, wordWrap: { width: NOTE.w - 30 } });
            this.notes.add(text);
        });
    }

    private refresh(): void {
        const { removed, asked, solved } = this.state;
        this.figures.forEach(({ face, box }, i) => {
            const out = removed.includes(i);
            drawCookie(face, this.cookies[i], 'calm', out);
            box.setScale(out ? .84 : 1);
        });
        const done = solved || choosing(this.state);
        this.askButton?.setState(!done, !done && (asked === 0 || removed.length > 0) && impostors(this.state).length === 0);
        this.askButton?.caption.setText(t(done ? 'ask_done' : asked ? 'ask_more' : 'ask'));
        this.writeNotes(STORY_CLUES.slice(0, asked));
    }

    private askKonditer(): void {
        const before = this.state;
        this.state = ask(before);
        if (this.state === before) return;
        const { asked, result } = this.state;
        this.services.sfx(asked > before.asked ? 'sfx_click' : 'sfx_nope');
        this.say(result ?? `clue.${clueKey(STORY_CLUES[asked - 1])}`);
        this.refresh();
        if (result === 'spitz') this.shakeChanged(before);
    }

    private pick(i: number): void {
        if (this.busy) return;
        if (this.round) { this.pickArcade(i); return; }
        const before = this.state;
        this.state = tap(before, i);
        if (this.state === before) return;
        if (this.state.solved) { this.reveal(i); return; }
        const { result } = this.state;
        this.services.sfx(result === 'ask_first' ? 'sfx_nope' : 'sfx_click');
        if (result === 'snort') this.services.sfx('sfx_hihik');
        this.say(result!);
        this.refresh();
        if (result === 'ask_first' || result === 'snort') this.shake(i);
    }

    /** Кого шпиц убрал или вернул. */
    private shakeChanged(before: HideState): void {
        const { removed } = this.state;
        this.figures.forEach((_, i) => { if (removed.includes(i) !== before.removed.includes(i)) this.shake(i); });
    }

    private shake(i: number): void {
        const { box } = this.figures[i];
        this.scene.tweens.killTweensOf(box);
        box.setAngle(0);
        this.scene.tweens.add({ targets: box, angle: 7, duration: 80, yoyo: true, repeat: 3, onComplete: () => box.setAngle(0) });
    }

    /** Осталось двое. Кого бы ни взяли — Пряня не выдерживает: пуговиц две, а не три. */
    private reveal(picked: number): void {
        const { scene } = this;
        this.busy = true;
        this.refresh();
        const right = picked === PRYANYA;
        this.say(right ? 'picked_pryanya' : 'picked_cookie');
        this.services.sfx(right ? 'sfx_click' : 'sfx_nope');
        this.shake(picked);
        const { box, face, y } = this.figures[PRYANYA];
        this.row.bringToTop(box);
        drawCookie(face, COOKIES[PRYANYA], 'peek');
        scene.time.delayedCall(right ? 900 : 1500, () => {
            this.services.sfx('sfx_solve');
            this.say('outburst');
            drawCookie(face, COOKIES[PRYANYA], 'angry');
            scene.tweens.add({ targets: box, y: y - 46, scale: 1.16, duration: 190, yoyo: true, repeat: 2, ease: 'Quad.easeOut' });
            scene.time.delayedCall(3200, () => this.solve());
        });
    }

    // --- мини-игра ---

    private nextRound(): void {
        this.round = createArcadeRound();
        this.busy = false;
        this.buildRow();
        this.writeNotes(this.round.clues);
        this.say('arcade.rule');
        this.startedAt = this.scene.time.now;
    }

    private tick(): void {
        if (!this.timer || this.busy) return;
        const best = loadBest();
        const time = this.scene.time.now - this.startedAt;
        this.timer.setText(`${t('arcade.round').replace('{n}', String(this.roundNumber + 1))}\n${seconds(time)}${best ? `\n${t('arcade.best').replace('{t}', seconds(best))}` : ''}`);
    }

    private pickArcade(i: number): void {
        const { hider, cookies } = this.round!;
        if (i !== hider) {
            this.services.sfx('sfx_nope');
            this.shake(i);
            this.say('miss');
            return;
        }
        this.busy = true;
        const time = Math.max(1, Math.round(this.scene.time.now - this.startedAt));
        const best = loadBest();
        this.roundNumber++;
        saveArcadeProgress({ hide: this.roundNumber, ...(best === null || time < best ? { hideBest: time } : {}) });
        this.services.sfx('sfx_solve');
        this.say(`arcade.caught.${this.roundNumber % ARCADE_CAUGHT_LINES}`);
        const { box, face, y } = this.figures[i];
        drawCookie(face, cookies[i], 'peek');
        this.timer?.setText(seconds(time)).setColor(UI_GOLD);
        this.scene.tweens.add({ targets: box, y: y - 46, duration: 200, yoyo: true, repeat: 1, ease: 'Quad.easeOut' });
        this.scene.time.delayedCall(1700, () => { this.timer?.setColor('#fff0cf'); this.nextRound(); });
    }
}

const loadBest = (): number | null => loadArcadeProgress().hideBest;
const seconds = (ms: number): string => `${(ms / 1000).toFixed(1).replace('.', ',')} с`;
