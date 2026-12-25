import type { GameObjects } from 'phaser';
import { bus } from '../../events';
import { getGameData } from '../../game/data/gameData';
import { OverlayScreen } from '../../game/scenes/OverlayScene';
import { UI_GOLD } from '../../ui/canvasTheme';
import { ACTIONS, canPlay, createDuel, cupAt, GIGGLE_LIMIT, lookAt, moodFor, play, pourAgain, SOFT_GOAL, type Action, type DuelState } from '../logic/duel';
import { statusPill } from './fullScene';
import { puzzleLabel } from './puzzleStyle';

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
const FRAME_MS = 360;
const SHEET = 'duel_hmurych', MUG = 'duel_mug', COUNTER = 'duel_counter';
/** Дальний край стойки: ниже него Хмурыча закрывает вырезка `duel_counter`. */
const COUNTER_Y = 672;
const MUG_Y = 806, MUG_H = 198;
const SIDE_W = 400;
const METER = { x: 850, next: 1080, y: 961 };
/** Сколько показываем ответ на кружку. */
const ANSWER_MS = 2600;

const t = (id: string) => getGameData()?.texts.t(`bar.duel.${id}`) ?? id;

/** «Ворчливая кружка»: разморить Хмурыча раньше, чем Ксюша хихикнет. Правила и ход Хмурыча — `logic/duel.ts`. */
export class DuelScreen extends OverlayScreen {
    readonly fullscreen = true;
    readonly bg = 'duel_bg';
    readonly art = [SHEET, MUG, COUNTER, 'shkoda_talk'];
    private state: DuelState = createDuel();
    private busy = false;
    private current: Pose = 'polish';
    private poseTime = 0;
    /** Время выбора текущей кружки, без пауз. */
    private elapsed = 0;
    private stream!: GameObjects.Graphics;
    private shkoda!: GameObjects.Image;
    private bread!: GameObjects.Graphics[];
    private face!: GameObjects.Image;
    private mug!: GameObjects.Image;
    private drops!: GameObjects.Graphics;
    private bars!: GameObjects.Graphics;
    private labels!: GameObjects.Text[];
    private status!: ReturnType<typeof statusPill>;
    private targets!: Record<Action, ReturnType<DuelScreen['target']>>;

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
        this.labels = [puzzleLabel(scene, METER.x, METER.y - 22, t('strength'), 28, { color: UI_GOLD }), puzzleLabel(scene, METER.next, METER.y - 22, t('next'), 28, { color: UI_GOLD })];
        this.stream = scene.add.graphics();
        const otherMug = scene.add.image(1270, 741, MUG).setOrigin(.5, 1).setFlipX(true).setScale(this.mug.scaleX * .8);
        this.shkoda = scene.add.image(460, 690, 'shkoda_talk', 0);
        this.shkoda.setScale(258 / this.shkoda.height);
        const plate = scene.add.graphics();
        plate.fillStyle(0x36180c, .6).fillEllipse(1610, 792, 290, 76);
        plate.fillStyle(0x734532).fillEllipse(1610, 776, 278, 85);
        plate.fillStyle(0xffedbf).fillEllipse(1610, 766, 280, 82);
        plate.lineStyle(5, 0x39716d).strokeEllipse(1610, 766, 254, 67);
        plate.fillStyle(0xd5a976).fillEllipse(1610, 766, 214, 50);
        this.bread = [-1, 1].map(side => {
            const slice = scene.add.graphics().setPosition(1610 + side * 46, 729).setAngle(side * 16);
            slice.fillStyle(0x57240f).fillRoundedRect(-56, -46, 112, 98, 21);
            slice.fillStyle(0xb4551c).fillRoundedRect(-52, -45, 104, 87, 18);
            slice.fillStyle(0xffbd54).fillRoundedRect(-44, -38, 88, 72, 12);
            for (const [x, y] of [[-25, -13], [14, -24], [25, 8], [-7, 17], [0, -4]]) {
                slice.fillStyle(0xd47e2a).fillCircle(x, y, 5);
                slice.fillStyle(0xffe399).fillCircle(x, y + 3, 3);
            }
            return slice;
        });
        root.add([this.face, counter, otherMug, this.shkoda, plate, ...this.bread, this.stream, this.mug, this.drops, this.bars,
            puzzleLabel(scene, 300, 236, t('you'), 30, { color: UI_GOLD }),
            puzzleLabel(scene, 1620, 236, t('him'), 30, { color: UI_GOLD }),
            ...this.labels]);
        this.status = statusPill(root, 860, 104, 1240, 34, 'duel-status');
        this.targets = {
            pour: this.target(root, 'pour', 460, 690, 265, 256),
            drink: this.target(root, 'drink', 960, 706, 196, 212),
            swap: this.target(root, 'swap', 1270, 662, 178, 178),
            toast: this.target(root, 'toast', 1610, 740, 284, 160),
        };
        this.poseTime = 0;
        this.pour();
        if (!this.isSolved()) this.status.set(t('intro'));
        let highlightMs = 0;
        const highlight = (on: boolean) => {
            for (const target of Object.values(this.targets)) target.highlight(on);
        };
        const offHighlight = bus.on('puzzle:highlight', () => {
            if (this.busy || this.state.status !== 'playing') return;
            highlightMs = 2000;
            highlight(true);
        });
        // Время выбора течёт только при обновлениях активной сцены.
        const update = (_time: number, delta: number) => {
            if (highlightMs > 0) {
                highlightMs -= delta;
                if (highlightMs <= 0) highlight(false);
            }
            if (!this.busy) this.elapsed += delta;
            this.poseTime += delta;
            this.look();
        };
        scene.events.on('update', update);
        scene.events.once('shutdown', () => {
            offHighlight();
            scene.events.off('update', update);
        });
        if (this.isSolved()) scene.time.delayedCall(600, () => this.solve());
    }

    private target(root: GameObjects.Container, action: Action, x: number, y: number, w: number, h: number) {
        const glow = this.scene.add.graphics().setName(`duel-glow-${action}`).setVisible(false);
        const base = y + h / 2 - 7;
        glow.fillStyle(0xffcb50, .26).fillEllipse(x, base, w + 24, 46);
        glow.lineStyle(5, 0xffdf83).strokeEllipse(x, base, w, 32);
        const hit = this.scene.add.rectangle(x, y, w, h).setName(`duel-${action}`);
        root.add([glow, hit]);
        let active = false, hovered = false, highlighted = false;
        const paint = () => glow.setVisible(active && (hovered || highlighted));
        const highlight = (on: boolean) => { highlighted = active && on; paint(); };
        hit.on('pointerover', () => { hovered = true; paint(); });
        hit.on('pointerout', () => { hovered = false; paint(); });
        hit.on('pointerdown', () => this.act(action));
        const setState = (enabled: boolean) => {
            if (active === enabled) return;
            active = enabled;
            if (enabled) hit.setInteractive({ cursor: 'var(--cursor-action)' });
            else { hit.disableInteractive(); hovered = highlighted = false; }
            paint();
        };
        return { setState, highlight };
    }

    private draw(frame: number): void { this.face.setFrame(POSES.indexOf(this.current) * 4 + frame); }

    private pose(name: Pose): void {
        if (name !== this.current) this.poseTime = 0;
        this.current = name;
        const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        this.draw(still ? STILL[name] : ORDER[name][Math.floor(this.poseTime / FRAME_MS) % ORDER[name].length]);
    }

    private pour(): void {
        this.elapsed = 0;
        this.status.set('');
        this.refresh();
    }

    /** Хмурыч живёт сам: примета, за ней состояние, и так по кругу, пока Ксюша выбирает момент. */
    private look(): void {
        if (this.busy || this.state.status !== 'playing') return this.pose(this.current);
        const { tell, mood, turning } = lookAt(this.state, this.elapsed);
        this.pose(turning ? tell : mood);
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

    /** Шкалы, крепость этой и двух следующих кружек, предметы на стойке. */
    private refresh(snacking = false): void {
        const { giggle, soft, toasts, round, chew, status } = this.state;
        if (status === 'won' && !this.busy) this.pose('won');
        this.bars.clear();
        this.gauge(300, giggle, GIGGLE_LIMIT, 0xe58a9b);
        this.gauge(1620, soft, SOFT_GOAL, 0xe0a63c);
        // Пока показан ответ на выпитую кружку, крепость следующей не видна.
        const choosing = status === 'playing' && !this.busy;
        this.drops.clear();
        for (const label of this.labels) label.setVisible(choosing || snacking);
        if (choosing || snacking) {
            this.drops.fillStyle(0x1b1526, .8).fillRoundedRect(METER.x - 85, METER.y - 48, 440, 92, 18);
            this.dots(METER.x, METER.y + 20, cupAt(round), 14);
            this.dots(METER.next - 60, METER.y + 20, cupAt(round + 1), 10);
            this.dots(METER.next + 60, METER.y + 20, cupAt(round + 2), 10);
        }
        this.bread.forEach((slice, i) => slice.setVisible(i < toasts));
        for (const action of ACTIONS) this.targets[action].setState(choosing && canPlay(this.state, action));
        if (choosing) {
            this.shkoda.setFrame(chew ? 0 : 1);
            this.look();
        }
    }

    private act(action: Action): void {
        if (this.busy) return;
        const mood = moodFor(this.state, action, this.elapsed);
        const { state, caught } = play(this.state, action, mood);
        if (state === this.state) return;
        this.state = state;
        this.services.progress();
        this.status.set(t(caught ? `caught.${action}` : action === 'drink' && mood === 'watch' ? 'ok.drink.watch' : `ok.${action}`));
        this.busy = true;
        for (const target of Object.values(this.targets)) target.setState(false);
        if (action === 'toast') {
            this.services.sfx('sfx_crate_hit');
            this.scene.tweens.add({
                targets: this.bread[state.toasts], y: 640, alpha: 0, duration: 320, yoyo: true,
                onYoyo: () => this.refresh(true),
            });
            this.scene.time.delayedCall(1600, () => { this.busy = false; this.status.set(''); this.refresh(); });
            return;
        }
        this.services.sfx(caught ? 'voice_grunt' : 'sfx_glaze_flow');
        this.pose(caught ? 'watch' : mood);
        const pour = action === 'pour', swap = action === 'swap';
        const x = caught ? 960 : pour ? 650 : swap ? 1100 : 960;
        const y = caught ? MUG_Y - 22 : swap || pour ? 585 : 555;
        if (!caught && pour) this.shkoda.setFrame(3);
        this.scene.tweens.add({
            targets: this.mug, x, y, angle: caught ? 5 : pour ? -56 : swap ? 52 : -15,
            duration: 240, hold: 300, yoyo: true,
            onYoyo: () => this.stream.clear(),
            onComplete: () => { this.stream.clear(); },
        });
        this.scene.time.delayedCall(245, () => {
            if (!caught && (pour || swap)) {
                this.stream.lineStyle(10, 0xf6b64e).lineBetween(x + (pour ? -118 : 118), y - 96, pour ? 440 : 1280, pour ? 650 : 605);
            }
            this.refresh();
        });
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
    }
}
