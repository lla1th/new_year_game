import type { GameObjects } from 'phaser';
import { getGameData } from '../../game/data/gameData';
import { OverlayScreen } from '../../game/scenes/OverlayScene';
import { UI_GOLD } from '../../ui/canvasTheme';
import { ACTIONS, canPlay, createDuel, cupAt, GIGGLE_LIMIT, lookAt, moodFor, play, pourAgain, SOFT_GOAL, type Action, type DuelState } from '../logic/duel';
import { statusPill } from './fullScene';
import { puzzleButton, puzzleLabel } from './puzzleStyle';

/** Строки листа `duel_hmurych` (по четыре кадра): три приметы, три ответа и финал. */
const POSES = ['polish', 'sniff', 'yawn', 'away', 'watch', 'asleep', 'won'] as const;
type Pose = typeof POSES[number];
/** Порядок кадров; у зевка пасть дольше открыта: по ней примету и узнают. */
const LOOP = [0, 1, 0, 2, 0, 3];
const ORDER: Record<Pose, readonly number[]> = {
    polish: [0, 1, 0, 2, 0, 1, 0, 3], sniff: LOOP, yawn: [0, 1, 2, 2, 2, 2, 2, 3, 3], away: [0, 1, 0, 2, 0, 3, 3],
    watch: [0, 0, 1, 1, 0, 2, 2, 3, 3], asleep: [0, 1, 2, 2, 3], won: [0, 0, 1, 1, 0, 2, 2, 3, 3],
};
/** Самый узнаваемый кадр — для тех, кто отключил движение. */
const STILL: Record<Pose, number> = { polish: 0, sniff: 1, yawn: 2, away: 0, watch: 0, asleep: 2, won: 0 };
const FRAME_MS = 230;
const SHEET = 'duel_hmurych', MUG = 'duel_mug', COUNTER = 'duel_counter';
/** Дальний край стойки: ниже него Хмурыча закрывает вырезка `duel_counter`. */
const COUNTER_Y = 672;
const MUG_Y = 806, MUG_H = 170;
const SIDE_W = 400;
const NOTES = { cx: 300, y: 330, h: 226 };
const METER = { x: 1170, next: 1400, y: 740 };
/** Сколько показываем ответ на кружку. */
const ANSWER_MS = 1900;

const t = (id: string) => getGameData()?.texts.t(`bar.duel.${id}`) ?? id;

/** «Ворчливая кружка»: разморить Хмурыча раньше, чем Ксюша хихикнет. Правила и ход Хмурыча — `logic/duel.ts`. */
export class DuelScreen extends OverlayScreen {
    readonly fullscreen = true;
    readonly bg = 'duel_bg';
    readonly art = [SHEET, MUG, COUNTER];
    private state: DuelState = createDuel();
    private busy = false;
    private current: Pose = 'polish';
    private tick = 0;
    /** Когда налили эту кружку: от неё Хмурыч идёт по кругу (`lookAt`). */
    private pouredAt = 0;
    private line = '';
    private fresh = true;
    private face!: GameObjects.Image;
    private mug!: GameObjects.Image;
    private drops!: GameObjects.Graphics;
    private bars!: GameObjects.Graphics;
    private labels!: GameObjects.Text[];
    private status!: ReturnType<typeof statusPill>;
    private buttons!: Record<Action, ReturnType<typeof puzzleButton>>;

    isSolved(): boolean { return this.state.status === 'won'; }

    create(root: GameObjects.Container): void {
        const { scene } = this;
        // Закрыли посреди паузы после «Хихик!» — при новом открытии уже налито заново.
        if (this.state.status === 'lost') this.state = pourAgain(this.state);
        this.busy = false;
        this.face = scene.add.image(960, COUNTER_Y + 6, SHEET, 0).setOrigin(.5, 1).setScale(.95).setName('duel-hmurych');
        const counter = scene.add.image(0, COUNTER_Y, COUNTER).setOrigin(0, 0);
        this.mug = scene.add.image(960, MUG_Y, MUG).setOrigin(.5, 1);
        this.mug.setScale(MUG_H / this.mug.height);
        this.drops = scene.add.graphics();
        this.bars = scene.add.graphics();
        const notes = puzzleLabel(scene, NOTES.cx, NOTES.y + 60, ['away', 'watch', 'asleep'].map(m => t(`note.${m}`)).join('\n'), 28, { wordWrap: { width: SIDE_W - 20 }, lineSpacing: 10 }).setOrigin(.5, 0);
        this.labels = [puzzleLabel(scene, METER.x, METER.y - 22, t('strength'), 28, { color: UI_GOLD }), puzzleLabel(scene, METER.next, METER.y - 22, t('next'), 28, { color: UI_GOLD })];
        root.add([this.face, counter, this.mug, this.drops, this.bars, notes,
            puzzleLabel(scene, 300, 236, t('you'), 30, { color: UI_GOLD }),
            puzzleLabel(scene, 1620, 236, t('him'), 30, { color: UI_GOLD }),
            puzzleLabel(scene, NOTES.cx, NOTES.y + 24, t('notes'), 32, { color: UI_GOLD }),
            ...this.labels]);
        this.status = statusPill(root, 860, 104, 1240, 34, 'duel-status');
        this.buttons = Object.fromEntries(ACTIONS.map((a, i) =>
            [a, puzzleButton(root, 330 + i * 420, 902, 396, 112, t(a), 34, `duel-${a}`, () => this.act(a))])) as typeof this.buttons;
        this.tick = 0;
        this.fresh = true;
        this.pour();
        scene.time.addEvent({ delay: FRAME_MS, loop: true, callback: () => { this.tick++; this.look(); } });
        this.refresh();
        if (this.isSolved()) scene.time.delayedCall(600, () => this.solve());
    }

    private draw(frame: number): void { this.face.setFrame(POSES.indexOf(this.current) * 4 + frame); }

    private pose(name: Pose): void {
        if (name !== this.current) this.tick = 0;
        this.current = name;
        const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        this.draw(still ? STILL[name] : ORDER[name][this.tick % ORDER[name].length]);
    }

    private pour(): void {
        this.pouredAt = this.scene.time.now;
        this.line = '';
        if (this.state.status === 'playing') this.look();
    }

    /** Хмурыч живёт сам: примета, за ней состояние, и так по кругу, пока Ксюша выбирает момент. */
    private look(): void {
        if (this.busy || this.state.status !== 'playing') return this.pose(this.current);
        const { tell, mood, turning } = lookAt(this.state, this.scene.time.now - this.pouredAt);
        const pose = turning ? tell : mood, line = t(`${turning ? 'tell' : 'mood'}.${pose}`);
        this.pose(pose);
        if (line === this.line) return;
        this.line = line;
        this.status.set(this.fresh ? `${t('intro')}\n${line}` : line);
    }

    private gauge(x: number, value: number, max: number, color: number): void {
        const g = this.bars, left = x - SIDE_W / 2, y = 266, h = 46;
        g.fillStyle(0x1b1526, .86).fillRoundedRect(left, y, SIDE_W, h, 20);
        const w = SIDE_W * Math.min(1, value / max);
        if (w > 0) g.fillStyle(color).fillRoundedRect(left, y, Math.max(40, w), h, 20);
        g.lineStyle(2, 0x1b1526, .7);
        for (let i = 1; i < max; i++) g.lineBetween(left + SIDE_W * i / max, y + 6, left + SIDE_W * i / max, y + h - 6);
        g.lineStyle(4, 0xf3cf89).strokeRoundedRect(left, y, SIDE_W, h, 20);
    }

    private dots(x: number, y: number, strength: number, radius: number): void {
        for (let i = 0; i < 3; i++) {
            const cx = x + (i - 1) * radius * 2.8;
            this.drops.fillStyle(i < strength ? 0xffc65c : 0x1b1526, i < strength ? 1 : .6).lineStyle(3, 0x2b1610);
            this.drops.fillCircle(cx, y, radius).strokeCircle(cx, y, radius);
        }
    }

    /** Шкалы, крепость этой и двух следующих кружек, доступные кнопки. */
    private refresh(): void {
        const { giggle, soft, toasts, round, chew, awake, status } = this.state;
        if (status === 'won' && !this.busy) this.pose('won');
        this.bars.clear();
        this.gauge(300, giggle, GIGGLE_LIMIT, 0xe58a9b);
        this.gauge(1620, soft, SOFT_GOAL, 0xe0a63c);
        this.bars.fillStyle(0x1b1526, .72).fillRoundedRect(NOTES.cx - SIDE_W / 2, NOTES.y, SIDE_W, NOTES.h, 20);
        // Пока показан ответ на выпитую кружку, крепость следующей не видна.
        const choosing = status === 'playing' && !this.busy;
        this.drops.clear();
        for (const label of this.labels) label.setVisible(choosing);
        if (choosing) {
            this.drops.fillStyle(0x1b1526, .8).fillRoundedRect(METER.x - 85, METER.y - 48, 440, 92, 18);
            this.dots(METER.x, METER.y + 20, cupAt(round), 14);
            this.dots(METER.next - 60, METER.y + 20, cupAt(round + 1), 10);
            this.dots(METER.next + 60, METER.y + 20, cupAt(round + 2), 10);
        }
        for (const a of ACTIONS) this.buttons[a].setState(choosing && canPlay(this.state, a));
        this.buttons.pour.caption.setText(chew ? `${t('rest.pour')} (${chew})` : t('pour'));
        this.buttons.swap.caption.setText(awake ? `${t('rest.swap')} (${awake})` : t('swap'));
        this.buttons.toast.caption.setText(`${t('toast')} (${toasts})`);
    }

    private act(action: Action): void {
        if (this.busy) return;
        const mood = moodFor(this.state, action, this.scene.time.now - this.pouredAt);
        const { state, caught } = play(this.state, action, mood);
        if (state === this.state) return;
        this.state = state;
        this.fresh = false;
        this.services.progress();
        this.status.set(t(caught ? `caught.${action}` : action === 'drink' && mood === 'watch' ? 'ok.drink.watch' : `ok.${action}`));
        if (action === 'toast') { this.services.sfx('sfx_crate_hit'); return this.refresh(); }
        this.services.sfx(caught ? 'sfx_nope' : 'sfx_glaze_flow');
        this.busy = true;
        this.pose(caught ? 'watch' : mood);
        this.refresh();
        this.scene.tweens.add({ targets: this.mug, y: MUG_Y - 45, angle: -14, duration: 220, yoyo: true });
        this.scene.time.delayedCall(ANSWER_MS, () => this.next());
    }

    private next(): void {
        const { status } = this.state;
        if (status === 'won') {
            this.busy = false;
            this.status.set(t('won'));
            this.services.sfx('sfx_solve');
            this.refresh();
            this.scene.time.delayedCall(2200, () => this.solve());
            return;
        }
        if (status === 'lost') {
            this.state = pourAgain(this.state);
            this.services.sfx('sfx_hihik');
            this.pose('watch');
            this.status.set(t('lost'));
            this.refresh();
            this.scene.time.delayedCall(2600, () => this.next());
            return;
        }
        this.busy = false;
        this.pour();
        this.refresh();
    }
}
