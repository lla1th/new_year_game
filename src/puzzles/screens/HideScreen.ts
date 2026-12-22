import type { GameObjects, Scene } from 'phaser';
import { getGameData } from '../../game/data/gameData';
import { OverlayScreen } from '../../game/scenes/OverlayScene';
import { loadArcadeProgress, saveArcadeProgress } from '../../state/SaveService';
import { UI_GOLD, UI_INK } from '../../ui/canvasTheme';
import { ask, choosing, COOKIES, createArcadeRound, createHide, impostors, PRYANYA, STORY_CLUES, tap, type ArcadeRound, type Clue, type Cookie, type HideState } from '../logic/hide';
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

/** Пряник с листа: порядок кадров — порядок COOKIES (logic/hide.ts). Убранный темнеет и отходит назад. */
function showCookie(face: GameObjects.Image, cookie: Cookie, out = false): void {
    face.setTexture(COOKIE_SHEET, COOKIES.indexOf(cookie)).setTint(out ? 0x8a5560 : 0xffffff).setAlpha(out ? .55 : 1);
    face.setScale(COOKIE_H / face.height);
}

function showPryanya(face: GameObjects.Image, mood: keyof typeof PRYANYA_MOODS): void {
    face.setTexture(PRYANYA_SHEET, PRYANYA_MOODS[mood]);
    face.setScale(COOKIE_H / face.height);
}

interface Figure { box: GameObjects.Container; face: GameObjects.Image; x: number; y: number }

/** Две ленты с пряниками: по приметам рассеянного Кондитера найти среди них Пряню. */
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
        this.askButton = puzzleButton(root, ASK.cx, ASK.cy, ASK.w, ASK.h, t('ask'), 34, 'hide-ask', () => this.askKonditer());
        this.buildRow();
        this.refresh();
        const { asked, solved } = this.state;
        this.say(solved ? 'solved' : asked ? `clue.${clueKey(STORY_CLUES[asked - 1])}` : 'intro');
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
        this.root.add(puzzleLabel(this.scene, NOTE.cx, NOTE.y + 44, t('traits'), 32, { color: '#9a5a2c', strokeThickness: 0, fontStyle: 'bold' }));
    }

    private buildRow(): void {
        const { scene } = this;
        this.row.removeAll(true);
        this.figures = this.cookies.map((cookie, i) => {
            const z = ROWS[Math.floor(i / PER_ROW)];
            const step = z.w / PER_ROW;
            const x = z.x + step * (i % PER_ROW + .5), y = z.y + z.h - COOKIE_H / 2;
            const face = scene.add.image(0, 0, COOKIE_SHEET);
            const hit = scene.add.rectangle(0, 0, step - 8, COOKIE_H + 12).setName(`hide-${i}`).setInteractive({ cursor: 'var(--cursor-action)' });
            hit.on('pointerdown', () => this.pick(i));
            const box = scene.add.container(x, y, [face, hit]);
            showCookie(face, cookie);
            this.row.add(box);
            return { box, face, x, y };
        });
    }

    private say(key: string): void { this.speech.setText(t(key)); }

    private writeNotes(clues: readonly Clue[]): void {
        this.notes.removeAll(true);
        clues.forEach((clue, i) => {
            const wrong = this.state.solved && !this.arcade && clue === STORY_CLUES[3];
            const text = puzzleLabel(this.scene, NOTE.cx, NOTE.y + 128 + 88 * i, t(`note.${clueKey(clue)}`), 32, { color: wrong ? '#b3262f' : UI_INK, strokeThickness: 0, wordWrap: { width: NOTE.w - 20 } });
            this.notes.add(text);
        });
    }

    private refresh(): void {
        const { removed, asked, solved } = this.state;
        this.figures.forEach(({ face, box }, i) => {
            const out = removed.includes(i);
            showCookie(face, this.cookies[i], out);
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
        showPryanya(face, 'peek');
        scene.time.delayedCall(right ? 900 : 1500, () => {
            this.services.sfx('sfx_solve');
            this.say('outburst');
            showPryanya(face, 'angry');
            scene.tweens.add({ targets: box, y: y - 46, scale: 1.16, duration: 190, yoyo: true, repeat: 2, ease: 'Quad.easeOut' });
            scene.time.delayedCall(2300, () => showPryanya(face, 'caught'));
            scene.time.delayedCall(3400, () => this.solve());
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
        if (cookies[i] === COOKIES[PRYANYA]) showPryanya(face, 'caught');
        this.timer?.setText(seconds(time)).setColor(UI_GOLD);
        this.scene.tweens.add({ targets: box, y: y - 46, duration: 200, yoyo: true, repeat: 1, ease: 'Quad.easeOut' });
        this.scene.time.delayedCall(1700, () => { this.timer?.setColor('#fff0cf'); this.nextRound(); });
    }
}

const loadBest = (): number | null => loadArcadeProgress().hideBest;
const seconds = (ms: number): string => `${(ms / 1000).toFixed(1).replace('.', ',')} с`;
