import type { GameObjects } from 'phaser';
import { getGameData } from '../../game/data/gameData';
import { OverlayScreen } from '../../game/scenes/OverlayScene';
import { UI_GOLD } from '../../ui/canvasTheme';
import { ACTIONS, createDuel, GIGGLE_LIMIT, MOOD_OF, play, roundOf, SOFT_GOAL, type Action, type DuelState } from '../logic/duel';
import { boxText, INK, statusPill, zone } from './fullScene';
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
const NOTEBOOK = 'pz_ask_notebook';
const SCORE_X = 350, SCORE_W = 500;
const METER = { x: 1190, y: 740 };

const t = (id: string) => getGameData()?.texts.t(`bar.duel.${id}`) ?? id;

/** «Ворчливая кружка»: разморить Хмурыча раньше, чем Ксюша хихикнет. Правила — `logic/duel.ts`. */
export class DuelScreen extends OverlayScreen {
    readonly fullscreen = true;
    readonly bg = 'duel_bg';
    readonly art = [SHEET, MUG, COUNTER, NOTEBOOK];
    private state: DuelState = createDuel();
    private busy = false;
    private current: Pose = 'polish';
    private tick = 0;
    private face!: GameObjects.Image;
    private mug!: GameObjects.Image;
    private drops!: GameObjects.Graphics;
    private bars!: GameObjects.Graphics;
    private strength!: GameObjects.Text;
    private notes!: ReturnType<typeof boxText>;
    private status!: ReturnType<typeof statusPill>;
    private buttons!: Record<Action, ReturnType<typeof puzzleButton>>;

    isSolved(): boolean { return this.state.status === 'won'; }

    create(root: GameObjects.Container): void {
        const { scene } = this;
        // Закрыли посреди паузы после «Хихик!» — при новом открытии дуэль уже начата заново.
        if (this.state.status === 'lost') this.state = createDuel(this.state.learned);
        this.busy = false;
        this.face = scene.add.image(960, COUNTER_Y + 6, SHEET, 0).setOrigin(.5, 1).setScale(.95).setName('duel-hmurych');
        const counter = scene.add.image(0, COUNTER_Y, COUNTER).setOrigin(0, 0);
        this.mug = scene.add.image(960, MUG_Y, MUG).setOrigin(.5, 1);
        this.mug.setScale(MUG_H / this.mug.height);
        this.drops = scene.add.graphics();
        this.bars = scene.add.graphics();
        this.strength = puzzleLabel(scene, METER.x, METER.y - 24, t('strength'), 32, { color: UI_GOLD });
        root.add([this.face, counter, this.mug, this.drops, this.bars,
            puzzleLabel(scene, SCORE_X, 300, t('you'), 34, { color: UI_GOLD }),
            puzzleLabel(scene, SCORE_X, 480, t('him'), 34, { color: UI_GOLD }),
            scene.add.image(1550, 420, NOTEBOOK).setDisplaySize(590, 490),
            this.strength]);
        boxText(root, zone(72, 93, 19, 25), 40, { ...INK, color: '#762e38', fontStyle: 'bold' }).set(t('notes'));
        this.notes = boxText(root, zone(70.5, 94.5, 26, 54), 33, INK, 'duel-notes');
        this.status = statusPill(root, 920, 100, 1300, 36, 'duel-status');
        this.buttons = Object.fromEntries(ACTIONS.map((a, i) =>
            [a, puzzleButton(root, 330 + i * 420, 902, 396, 112, t(a), 34, `duel-${a}`, () => this.act(a))])) as typeof this.buttons;
        this.tick = 0;
        if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            scene.time.addEvent({ delay: FRAME_MS, loop: true, callback: () => { this.tick++; this.draw(ORDER[this.current][this.tick % ORDER[this.current].length]); } });
        }
        this.status.set(t(`tell.${roundOf(this.state).tell}`));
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

    private gauge(y: number, value: number, max: number, color: number): void {
        const g = this.bars, left = SCORE_X - SCORE_W / 2;
        g.fillStyle(0x1b1526, .88).fillRoundedRect(left, y - 78, SCORE_W, 144, 28);
        g.lineStyle(3, 0xf3cf89, .7).strokeRoundedRect(left, y - 78, SCORE_W, 144, 28);
        const step = (SCORE_W - 48) / max;
        for (let i = 0; i < max; i++) {
            const x = left + 27 + i * step, w = step - 6;
            g.fillStyle(i < value ? color : 0x49313a).fillRoundedRect(x, y, w, 38, 8);
            g.lineStyle(2, 0xf3cf89, i < value ? 1 : .45).strokeRoundedRect(x, y, w, 38, 8);
            if (i < value) g.fillStyle(0xfff0cf, .45).fillRoundedRect(x + 4, y + 4, w - 8, 6, 3);
        }
    }

    /** Состояние перед кружкой: примета, крепость, шкалы, записанные приметы и доступные кнопки. */
    private refresh(): void {
        const { giggle, soft, toasts, learned, status } = this.state;
        const { tell, strength } = roundOf(this.state);
        const playing = status === 'playing';
        if (!this.busy) this.pose(status === 'won' ? 'won' : tell);
        this.bars.clear();
        this.gauge(340, giggle, GIGGLE_LIMIT, 0xe56679);
        this.gauge(520, soft, SOFT_GOAL, 0xe0a63c);
        this.notes.set(learned.length ? learned.map(l => t(`note.${l}`)).join('\n\n') : t('intro'));
        // Пока показан ответ на выпитую кружку, крепость следующей не видна.
        this.drops.clear();
        this.strength.setVisible(playing && !this.busy);
        if (this.strength.visible) {
            this.drops.fillStyle(0x1b1526, .86).fillRoundedRect(METER.x - 105, METER.y - 56, 210, 112, 24);
            this.drops.lineStyle(3, 0xf3cf89, .7).strokeRoundedRect(METER.x - 105, METER.y - 56, 210, 112, 24);
        }
        for (let i = 0; i < 3 && this.strength.visible; i++) {
            this.drops.fillStyle(i < strength ? 0xffc65c : 0x49313a).lineStyle(2, 0xf3cf89);
            this.drops.fillCircle(METER.x - 40 + i * 40, METER.y + 20, 14).strokeCircle(METER.x - 40 + i * 40, METER.y + 20, 14);
        }
        for (const a of ACTIONS) this.buttons[a].setState(playing && !this.busy && (a !== 'toast' || (toasts > 0 && giggle > 0)));
        this.buttons.toast.caption.setText(`${t('toast')} (${toasts})`);
    }

    private act(action: Action): void {
        if (this.busy || this.state.status !== 'playing') return;
        const { tell } = roundOf(this.state);
        const { state, caught } = play(this.state, action);
        if (state === this.state) return;
        this.state = state;
        this.services.progress();
        this.status.set(t(`${caught ? 'caught' : 'ok'}.${action}`));
        if (action === 'toast') { this.services.sfx('sfx_crate_hit'); return this.refresh(); }
        this.services.sfx(caught ? 'sfx_nope' : 'sfx_glaze_flow');
        this.busy = true;
        this.pose(MOOD_OF[tell]);
        this.refresh();
        this.scene.tweens.add({ targets: this.mug, y: MUG_Y - 45, angle: -14, duration: 220, yoyo: true });
        this.scene.time.delayedCall(2000, () => this.next());
    }

    private next(): void {
        this.busy = false;
        const { status, learned } = this.state;
        if (status === 'won') {
            this.status.set(t('won'));
            this.services.sfx('sfx_solve');
            this.refresh();
            this.scene.time.delayedCall(2200, () => this.solve());
            return;
        }
        if (status === 'lost') {
            this.state = createDuel(learned);
            this.status.set(t('lost'));
            this.services.sfx('sfx_hihik');
        } else this.status.set(t(`tell.${roundOf(this.state).tell}`));
        this.refresh();
    }
}
