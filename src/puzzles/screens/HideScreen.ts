import type { GameObjects } from 'phaser';
import { getGameData } from '../../game/data/gameData';
import { OverlayScreen } from '../../game/scenes/OverlayScene';
import { loadArcadeProgress, saveArcadeProgress } from '../../state/SaveService';
import { UI_GOLD, UI_INK } from '../../ui/canvasTheme';
import { COLUMNS, COUNT, COOKIES, createArcadeRound, createHide, PRYANYA, rotate, showMilk, stopBelt, tap, type ArcadeRound, type Clue, type Cookie } from '../logic/hide';
import { zone } from './fullScene';
import { puzzleButton, puzzleLabel } from './puzzleStyle';

const COOKIE_SHEET = 'pz_hide_cookies', PRYANYA_SHEET = 'pz_hide_pryanya';
const SPEECH = zone(12.5, 66.5, 4, 22);
/** Место над лентой; низ — верх ленты, на нём стоят пряники. */
const ROWS = [zone(5.5, 70, 26, 50.8), zone(5.5, 70, 60, 84.4)] as const;
const ASK = zone(80, 96.6, 28.6, 41.4);
const NOTE = zone(80, 96.4, 46, 90);
const COOKIE_H = 266;
const PER_ROW = 6;
const KONDITER = 'hide_konditer';
/** Сколько реплик «Попался!» у бесконечных пряток (`factory.hide.arcade.caught.N`). */
export const ARCADE_CAUGHT_LINES = 6;

const t = (id: string) => getGameData()?.texts.t(`factory.hide.${id}`) ?? id;
const clueKey = ({ trait, value }: Clue) => `${trait}.${value}`;
const PRYANYA_MOODS = { peek: 0, angry: 1, caught: 2 } as const;

function showCookie(face: GameObjects.Image, cookie: Cookie): void {
    face.setTexture(COOKIE_SHEET, COOKIES.indexOf(cookie));
    face.setScale(COOKIE_H / face.height);
}

function showPryanya(face: GameObjects.Image, mood: keyof typeof PRYANYA_MOODS): void {
    face.setTexture(PRYANYA_SHEET, PRYANYA_MOODS[mood]);
    face.setScale(COOKIE_H / face.height);
}

interface Figure { box: GameObjects.Container; face: GameObjects.Image; x: number; y: number }

/** Две ленты с пряниками: следим за Пряней в сюжете, ищем по приметам в аркаде. */
export class HideScreen extends OverlayScreen {
    readonly fullscreen = true;
    readonly bg = 'pz_hide_bg';
    readonly art = [COOKIE_SHEET, PRYANYA_SHEET];
    private state = createHide();
    private round: ArcadeRound | null = null;
    private roundNumber = 0;
    private startedAt = 0;
    private busy = false;
    private root!: GameObjects.Container;
    private row!: GameObjects.Container;
    private figures: Figure[] = [];
    private instruction!: GameObjects.Text;
    private speech!: GameObjects.Text;
    private notes!: GameObjects.Container;
    private peekTimer?: import('phaser').Time.TimerEvent;
    private milk: ReturnType<typeof puzzleButton> | null = null;
    private timer: GameObjects.Text | null = null;

    /** Мини-игра после прохождения: приметы верные и сразу все, раунды бесконечные, на время. */
    constructor(private readonly arcade = false) {
        super();
        if (arcade) this.roundNumber = loadArcadeProgress().hide;
        else this.art.push(KONDITER);
    }

    isSolved(): boolean { return this.state.solved; }

    private get cookies(): readonly Cookie[] { return this.round?.cookies ?? COOKIES; }

    create(root: GameObjects.Container): void {
        const { scene } = this;
        this.root = root;
        this.busy = false;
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
        this.milk = puzzleButton(root, ASK.cx, ASK.cy, ASK.w, ASK.h, t('milkButton'), 34, 'hide-milk', () => this.showMilk());
        this.buildRow();
        this.refreshStory();
        this.peekTimer = scene.time.delayedCall(900, () => this.peek());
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
        this.instruction = puzzleLabel(scene, left, y + 40, t(this.arcade ? 'arcade.title' : 'title'), 27, { color: '#9a5a2c', strokeThickness: 0, fontStyle: 'bold' }).setOrigin(0, .5);
        root.add(this.instruction);
        this.speech = puzzleLabel(scene, left, y + h / 2 + 24, '', 36, { color: UI_INK, strokeThickness: 0, align: 'left', wordWrap: { width } }).setOrigin(0, .5).setName('hide-status');
        root.add(this.speech);
    }

    private drawNote(): void {
        this.root.add(puzzleLabel(this.scene, NOTE.cx, NOTE.y + 44, t(this.arcade ? 'traits' : 'plan'), 32, { color: '#9a5a2c', strokeThickness: 0, fontStyle: 'bold' }));
    }

    private buildRow(): void {
        const { scene } = this;
        this.row.removeAll(true);
        const columns = this.arcade ? PER_ROW : COLUMNS;
        const cookies = this.arcade ? this.cookies : Array<Cookie>(COUNT).fill(COOKIES[PRYANYA]);
        this.figures = cookies.map((cookie, i) => {
            const z = ROWS[Math.floor(i / columns)];
            const step = z.w / columns;
            const x = z.x + step * (i % columns + .5), y = z.y + z.h - COOKIE_H / 2;
            const face = scene.add.image(0, 0, COOKIE_SHEET);
            const hit = scene.add.rectangle(0, 0, step - 8, COOKIE_H + 12).setName(`hide-${i}`).setInteractive({ cursor: 'var(--cursor-action)' });
            hit.on('pointerdown', () => this.pick(i));
            const contact = scene.add.graphics();
            contact.fillStyle(0x5b2819, .18).fillEllipse(0, COOKIE_H / 2 - 4, 116, 17)
                .fillStyle(0x501b0e, .35).fillEllipse(0, COOKIE_H / 2 - 5, 86, 10);
            const box = scene.add.container(x, y, [contact, face, hit]);
            showCookie(face, cookie);
            this.row.add(box);
            return { box, face, x, y };
        });
    }

    private say(key: string): void { this.speech.setText(t(key)); }

    private writeNotes(clues: readonly Clue[]): void {
        this.notes.removeAll(true);
        clues.forEach((clue, i) => {
            const text = puzzleLabel(this.scene, NOTE.cx, NOTE.y + 128 + 88 * i, t(`note.${clueKey(clue)}`), 32, { color: UI_INK, strokeThickness: 0, wordWrap: { width: NOTE.w - 20 } });
            this.notes.add(text);
        });
    }

    private refreshStory(message?: string): void {
        const { phase } = this.state;
        const step = phase === 'watch' ? 0 : phase === 'moving' || phase === 'choose' ? 1 : 2;
        this.instruction.setText(t(`step.${step}`));
        this.say(message ?? phase);
        this.notes.removeAll(true);
        for (let i = 0; i < 3; i++) {
            const active = step === i;
            const label = puzzleLabel(this.scene, NOTE.cx, NOTE.y + 120 + i * 92,
                t(`step.${i}`), 32, { color: active ? '#ab3020' : UI_INK, fontStyle: active ? 'bold' : 'normal', strokeThickness: 0 });
            this.notes.add(label.setAlpha(i < step ? .55 : 1));
        }
        this.milk?.setState(phase === 'milk', phase === 'milk');
        this.milk?.caption.setText(t(phase === 'catch' || phase === 'done' ? 'milkShown' : 'milkButton'));
    }

    private peek(): void {
        if (this.state.phase !== 'watch' && this.state.phase !== 'catch') return;
        const scared = this.state.phase === 'catch';
        const { face } = this.figures[this.state.target];
        showPryanya(face, scared ? 'angry' : 'peek');
        this.scene.tweens.add({ targets: face, y: scared ? -46 : -18, angle: scared ? -9 : 7,
            duration: 230, hold: 380, yoyo: true, onComplete: () => {
                showCookie(face, COOKIES[PRYANYA]);
                this.peekTimer = this.scene.time.delayedCall(1500, () => this.peek());
            } });
    }

    private showMilk(): void {
        const next = showMilk(this.state);
        if (next === this.state || this.busy) return;
        this.state = next;
        this.refreshStory();
        this.services.sfx('sfx_hihik');
        const glass = this.scene.add.graphics({ x: NOTE.cx, y: NOTE.y + 394 });
        glass.fillStyle(0xcceaf0).fillRoundedRect(-43, -58, 86, 108, 14);
        glass.fillStyle(0xfffefa).fillRoundedRect(-35, -34, 70, 76, 8);
        glass.lineStyle(5, 0x644537).strokeRoundedRect(-43, -58, 86, 108, 14);
        this.notes.add(glass);
        this.scene.tweens.add({ targets: glass, y: glass.y - 16, duration: 200, yoyo: true });
        this.peek();
    }

    private pick(i: number): void {
        if (this.busy) return;
        if (this.round) { this.pickArcade(i); return; }
        const before = this.state;
        const next = tap(before, i);
        if (next === before) return;
        this.state = next;
        this.busy = true;
        const { face } = this.figures[before.target];
        this.scene.tweens.killTweensOf(face);
        face.setAngle(0).setY(0);
        showCookie(face, COOKIES[PRYANYA]);
        this.peekTimer?.remove();
        if (next.solved) { this.reveal(i); return; }
        if (next.phase === 'moving') {
            this.services.sfx('sfx_click');
            this.refreshStory();
            showPryanya(face, 'peek');
            this.scene.time.delayedCall(1200, () => {
                showCookie(face, COOKIES[PRYANYA]);
                this.moveBelt(0);
            });
            return;
        }
        const miss = i !== before.target;
        this.services.sfx(miss ? 'sfx_nope' : 'sfx_hihik');
        if (miss) this.shake(i);
        this.refreshStory(miss ? 'retry' : 'escaped');
        this.milk?.setState(false);
        this.scene.tweens.add({ targets: this.row, alpha: 0, delay: 650, duration: 300, yoyo: true,
            onComplete: () => {
                this.busy = false;
                this.refreshStory();
                if (next.phase === 'watch') this.peek();
            } });
    }

    // Двигаются только картинки. После поворота одинаковые пряники снова
    // привязаны к неподвижным областям нажатия на ленте.
    private moveBelt(index: number): void {
        const turn = this.state.turns[index];
        if (!turn) {
            this.state = stopBelt(this.state);
            this.busy = false;
            this.refreshStory();
            return;
        }
        this.services.sfx('sfx_click');
        let pending = turn.length;
        for (const slot of turn) {
            const { face, x, y } = this.figures[slot];
            const to = this.figures[rotate(slot, turn)];
            this.scene.tweens.add({ targets: face, x: to.x - x, y: to.y - y, duration: 880 - index * 90,
                ease: 'Sine.easeInOut', onComplete: () => {
                    if (--pending) return;
                    for (const i of turn) this.figures[i].face.setPosition(0, 0);
                    this.scene.time.delayedCall(230, () => this.moveBelt(index + 1));
                } });
        }
    }

    private shake(i: number): void {
        const { box } = this.figures[i];
        this.scene.tweens.killTweensOf(box);
        box.setAngle(0);
        this.scene.tweens.add({ targets: box, angle: 7, duration: 80, yoyo: true, repeat: 3, onComplete: () => box.setAngle(0) });
    }

    private reveal(i: number): void {
        const { box, face, y } = this.figures[i];
        this.services.sfx('sfx_solve');
        this.refreshStory();
        this.instruction.setText(t('caught'));
        this.row.bringToTop(box);
        showPryanya(face, 'angry');
        this.scene.tweens.add({ targets: box, y: y - 46, duration: 190, yoyo: true, repeat: 2 });
        this.scene.time.delayedCall(1800, () => {
            showPryanya(face, 'caught');
            this.say('reply');
        });
        this.scene.time.delayedCall(3900, () => this.solve());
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
        if (cookies[i] === COOKIES[PRYANYA]) showPryanya(face, 'caught');
        this.timer?.setText(seconds(time)).setColor(UI_GOLD);
        this.scene.tweens.add({ targets: box, y: y - 46, duration: 200, yoyo: true, repeat: 1, ease: 'Quad.easeOut' });
        this.scene.time.delayedCall(1700, () => { this.timer?.setColor('#fff0cf'); this.nextRound(); });
    }
}

const loadBest = (): number | null => loadArcadeProgress().hideBest;
const seconds = (ms: number): string => `${(ms / 1000).toFixed(1).replace('.', ',')} с`;
