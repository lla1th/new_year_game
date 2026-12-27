import type { GameObjects } from 'phaser';
import { bus } from '../../events';
import { getGameData } from '../../game/data/gameData';
import { createContactShadow } from '../../game/scenes/characterGrounding';
import { OverlayScreen } from '../../game/scenes/OverlayScene';
import { UI_GOLD } from '../../ui/canvasTheme';
import { ACTIONS, canPlay, createDuel, cupAt, GIGGLE_LIMIT, lookAt, moodFor, play, pourAgain, SOFT_GOAL, TELL_MS, type Action, type DuelState } from '../logic/duel';
import { statusPill } from './fullScene';
import { puzzleLabel } from './puzzleStyle';

/** Строки листа `duel_hmurych` по четыре кадра, как в import_bar.py. */
const POSES = ['polish', 'sniff', 'yawn', 'away', 'watch', 'asleep', 'won', 'sip'] as const;
type Pose = typeof POSES[number];
/** Порядок кадров; у зевка пасть дольше открыта: по ней примету и узнают. */
const LOOP = [0, 1, 0, 2, 0, 3];
const ORDER: Record<Pose, readonly number[]> = {
    polish: [0, 1, 0, 2, 0, 1, 0, 3], sniff: LOOP, yawn: [0, 1, 2, 2, 2, 2, 2, 3, 3], away: [0, 1, 0, 2, 0, 3, 3],
    watch: [0, 0, 1, 1, 0, 2, 2, 3, 3], asleep: [0, 1, 2, 2, 3], won: [0, 0, 1, 1, 0, 2, 2, 3, 3],
    sip: [0, 1, 2, 3, 3, 2, 1, 0],
};
/** Самый узнаваемый кадр — для тех, кто отключил движение. */
const STILL: Record<Pose, number> = { polish: 0, sniff: 1, yawn: 2, away: 0, watch: 0, asleep: 2, won: 0, sip: 3 };
const FRAME_MS = 360;
const SHEET = 'duel_hmurych', MUG = 'duel_mug', COUNTER = 'duel_counter';
/** Дальний край стойки: ниже него Хмурыча закрывает вырезка `duel_counter`. */
const COUNTER_Y = 672;
const MUG_Y = 806, MUG_H = 210;
const SIDE_W = 400;
const METER = { x: 825, next: 1055, y: 966 };
const ENAMEL = 0x06252b, BRASS = 0xe7b669;
/** Сколько показываем ответ на кружку. */
const ANSWER_MS = 2600;
const REACH_MS = 310, LIFT_MS = 330, HOLD_MS = 280;
const smooth = (value: number) => {
    const t = Math.max(0, Math.min(1, value));
    return t * t * (3 - 2 * t);
};
const SIP_START_MS = REACH_MS + 2 * LIFT_MS + HOLD_MS; // Кружка Ксюши уже вернулась на стойку.
const SET_DOWN_MS = 440;
const SIP_MS = ANSWER_MS - SIP_START_MS - SET_DOWN_MS;
const HIS_CUP = { x: 1270, y: 741 };

const t = (id: string) => getGameData()?.texts.t(`bar.duel.${id}`) ?? id;

/** «Ворчливая кружка»: разморить Хмурыча раньше, чем Ксюша хихикнет. Правила и ход Хмурыча — `logic/duel.ts`. */
export class DuelScreen extends OverlayScreen {
    readonly fullscreen = true;
    readonly bg = 'duel_bg';
    readonly art = [SHEET, MUG, COUNTER, 'duel_set_down', 'duel_plate', 'duel_toast', 'duel_hand', 'duel_snack_hand', 'duel_sleeve', 'shkoda_talk'];
    private state: DuelState = createDuel();
    private busy = false;
    private current: Pose = 'polish';
    private poseTime = 0;
    /** Время выбора текущей кружки, без пауз. */
    private elapsed = 0;
    private stream!: GameObjects.Graphics;
    private shkoda!: GameObjects.Image;
    private bread!: GameObjects.Image[];
    private face!: GameObjects.Image;
    private reach!: GameObjects.Image;
    private mugShadow!: GameObjects.Image;
    private mug!: GameObjects.Image;
    private hand!: GameObjects.Image;
    private palm!: GameObjects.Image;
    private thumb!: GameObjects.Image;
    private heldToast!: GameObjects.Image;
    private sleeve!: GameObjects.Image;
    private otherMug!: GameObjects.Image;
    private otherShadow!: GameObjects.Image;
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
        this.reach = scene.add.image(988, COUNTER_Y + 6, 'duel_set_down').setOrigin(.5, 1).setScale(.95).setName('duel-reach');
        const counter = scene.add.image(0, COUNTER_Y, COUNTER).setOrigin(0, 0);
        this.mug = scene.add.image(960, MUG_Y, MUG).setOrigin(.5, 1);
        this.mug.setScale(MUG_H / this.mug.height);
        this.hand = scene.add.image(0, 0, 'duel_hand').setOrigin(.25, .42).setVisible(false).setName('duel-hand');
        this.sleeve = scene.add.image(0, 0, 'duel_sleeve').setOrigin(.51, .025).setVisible(false);
        this.drops = scene.add.graphics();
        this.bars = scene.add.graphics();
        this.labels = [puzzleLabel(scene, METER.x, METER.y - 22, t('strength'), 28, { color: UI_GOLD }), puzzleLabel(scene, METER.next, METER.y - 22, t('next'), 28, { color: UI_GOLD })];
        this.stream = scene.add.graphics();
        this.otherMug = scene.add.image(HIS_CUP.x, HIS_CUP.y, MUG).setOrigin(.5, 1).setFlipX(true).setScale(this.mug.scaleX * .8).setName('duel-other-mug');
        this.shkoda = scene.add.image(460, 690, 'shkoda_talk', 0);
        this.shkoda.setScale(258 / this.shkoda.height);
        const plate = scene.add.image(1610, 765, 'duel_plate').setScale(.5);
        this.bread = [
            scene.add.image(1564, 737, 'duel_toast').setScale(.5).setAngle(-6),
            scene.add.image(1656, 744, 'duel_toast').setScale(.5).setAngle(8),
        ];
        const contact = (x: number, y: number, width: number) => createContactShadow(scene, 0x310d13, width, 38)
            .setPosition(x, y).setVisible(true).setAlpha(.78);
        this.mugShadow = contact(940, MUG_Y - 6, 182);
        this.otherShadow = contact(HIS_CUP.x + 13, HIS_CUP.y - 4, 140);
        root.add([this.face, this.reach, counter, this.otherShadow, contact(435, 811, 204), this.mugShadow, this.otherMug, this.shkoda, contact(1610, 804, 282), plate, ...this.bread, this.stream, this.mug, this.drops, this.bars,
            puzzleLabel(scene, 300, 236, t('you'), 30, { color: UI_GOLD }),
            puzzleLabel(scene, 1620, 236, t('him'), 30, { color: UI_GOLD }),
            ...this.labels]);
        // Ломтик лежит на ладони, большой палец виден поверх корочки.
        const snackHand = () => scene.add.image(0, 0, 'duel_snack_hand').setOrigin(.54, .33).setVisible(false);
        this.palm = snackHand();
        this.thumb = snackHand().setCrop(0, 0, this.palm.width, this.palm.height * .28);
        this.heldToast = scene.add.image(0, 0, 'duel_toast').setVisible(false).setName('duel-held-toast');
        root.add([this.hand, this.palm, this.heldToast, this.thumb, this.sleeve]);
        this.status = statusPill(root, 860, 104, 1240, 34, 'duel-status');
        this.targets = {
            pour: this.target(root, 'pour', 460, 690, 265, 256),
            drink: this.target(root, 'drink', 960, 706, 196, 212),
            swap: this.target(root, 'swap', HIS_CUP.x, HIS_CUP.y - 79, 178, 178),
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

    /** В лапах кружка уже нарисована в кадре. На стойку опускается один игровой предмет. */
    private placeMug(still: boolean): void {
        const start = this.current === 'polish' ? TELL_MS - SET_DOWN_MS : this.current === 'sip' ? SIP_MS : null;
        const progress = start === null ? 1 : (this.poseTime - start) / SET_DOWN_MS;
        const moving = !still && progress >= 0 && progress < 1;
        const resting = progress >= 1 || (still && progress >= 0);
        this.face.setVisible(!moving && !(resting && start !== null));
        this.reach.setVisible(!this.face.visible);
        this.otherMug.setVisible(moving || resting);
        this.otherShadow.setVisible(moving || resting);
        if (moving || resting) {
            const left = moving ? (1 - progress) ** 2 : 0;
            this.otherMug.setPosition(HIS_CUP.x - 240 * left, HIS_CUP.y - 140 * left);
            this.otherShadow.setPosition(this.otherMug.x + 13, HIS_CUP.y - 4).setAlpha(.78 * (1 - left));
        }
        this.targets.swap.setState(resting && !this.busy && canPlay(this.state, 'swap'));
    }

    private pose(name: Pose): void {
        if (name !== this.current) this.poseTime = 0;
        this.current = name;
        const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        this.placeMug(still);
        const frames = ORDER[name];
        const index = name === 'sip'
            ? Math.min(frames.length - 1, Math.floor(this.poseTime * frames.length / SIP_MS))
            : Math.floor(this.poseTime / FRAME_MS) % frames.length;
        this.draw(still ? STILL[name] : frames[index]);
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
        g.fillStyle(ENAMEL, .95).fillRoundedRect(left - 18, y - 59, SIDE_W + 36, h + 75, 24);
        g.lineStyle(3, BRASS).strokeRoundedRect(left - 18, y - 59, SIDE_W + 36, h + 75, 24);
        g.fillStyle(0x031316).fillRoundedRect(left, y, SIDE_W, h, 20);
        const w = SIDE_W * Math.min(1, value / max);
        if (w > 0) g.fillStyle(color).fillRoundedRect(left, y, Math.max(40, w), h, 20);
        g.lineStyle(2, 0x1b1526, .7);
        for (let i = 1; i < max; i++) g.lineBetween(left + SIDE_W * i / max, y + 6, left + SIDE_W * i / max, y + h - 6);
        g.lineStyle(4, 0xf3cf89).strokeRoundedRect(left, y, SIDE_W, h, 20);
    }

    private dots(x: number, y: number, strength: number, radius: number): void {
        for (let i = 0; i < 3; i++) {
            const cx = x + (i - 1) * radius * 2.8;
            this.drops.fillStyle(i < strength ? 0xffc65c : 0x031316).lineStyle(2, BRASS);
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
            this.drops.fillStyle(ENAMEL, .95).fillRoundedRect(METER.x - 85, METER.y - 48, 440, 92, 18);
            this.drops.lineStyle(3, BRASS).strokeRoundedRect(METER.x - 85, METER.y - 48, 440, 92, 18);
            this.dots(METER.x, METER.y + 20, cupAt(round), 14);
            this.dots(METER.next - 60, METER.y + 20, cupAt(round + 1), 10);
            this.dots(METER.next + 60, METER.y + 20, cupAt(round + 2), 10);
        }
        this.bread.forEach((slice, i) => slice.setVisible(i < toasts));
        for (const action of ACTIONS) {
            if (action !== 'swap') this.targets[action].setState(choosing && canPlay(this.state, action));
        }
        if (choosing) {
            this.shkoda.setFrame(chew ? 0 : 1);
            this.look();
        }
    }

    /** Центр ручки относительно дна кружки. Кисть поворачивается вместе с ручкой, локоть остаётся за кадром. */
    private grip(ms: number, zoom: number): void {
        const a = this.mug.rotation;
        const away = 1 - smooth(ms / (REACH_MS - 40));
        const x = this.mug.x + zoom * (57 * Math.cos(a) + 99 * Math.sin(a)) + 260 * away + 45 * Math.sin(Math.PI * away);
        const y = this.mug.y + zoom * (57 * Math.sin(a) - 99 * Math.cos(a)) + 500 * away;
        const wrist = a * .66 - .16 - .22 * away;
        const scale = zoom * (1 + .24 * away);
        const closed = ms >= REACH_MS - 48;
        this.hand.setVisible(closed).setPosition(x, y).setRotation(wrist).setScale(.49 * scale);
        this.palm.setVisible(!closed).setPosition(x + 10 * scale, y - 5 * scale).setRotation(wrist).setScale(.36 * scale);
        this.positionSleeve(x, y, wrist, scale, 40, 58);
    }

    /** Манжета следует за точкой запястья в локальных координатах кисти. */
    private positionSleeve(x: number, y: number, wrist: number, scale: number, dx: number, dy: number): void {
        const wx = x + scale * (dx * Math.cos(wrist) - dy * Math.sin(wrist));
        const wy = y + scale * (dx * Math.sin(wrist) + dy * Math.cos(wrist));
        const forearm = wrist * .66 - .11;
        this.sleeve.setPosition(wx, wy).setRotation(forearm).setScale(.72 * scale, .99 * scale);
    }

    private takeToast(slice: GameObjects.Image): void {
        const motion = { ms: 0 };
        const update = () => {
            const away = 1 - smooth(motion.ms / 340);
            const lift = smooth((motion.ms - 410) / 860);
            const zoom = 1 + 1.05 * lift;
            const wrist = -.12 - .27 * Math.sin(Math.PI * lift) - .16 * away;
            const angle = slice.rotation + (.32 - slice.rotation) * lift;
            const x = slice.x + (960 - slice.x) * lift;
            const y = slice.y + (1290 - slice.y) * lift - 260 * Math.sin(Math.PI * lift);
            const hx = x + zoom * (73 * Math.cos(angle) + 18 * Math.sin(angle)) + 165 * away + 32 * Math.sin(Math.PI * away);
            const hy = y + zoom * (73 * Math.sin(angle) - 18 * Math.cos(angle)) + 465 * away;
            const grasped = motion.ms >= 340;
            slice.setVisible(!grasped);
            this.heldToast.setVisible(grasped).setPosition(x, y).setRotation(angle).setScale(.5 * zoom);
            const scale = zoom * (1 + .22 * away);
            for (const part of [this.palm, this.thumb]) {
                part.setVisible(true).setPosition(hx, hy).setRotation(wrist).setScale(.36 * scale);
            }
            this.positionSleeve(hx, hy, wrist, scale, 32, 63);
        };
        update();
        this.sleeve.setVisible(true);
        this.scene.tweens.add({
            targets: motion, ms: 1270, duration: 1270, onUpdate: update,
            onComplete: () => {
                for (const part of [this.palm, this.thumb, this.heldToast, this.sleeve]) part.setVisible(false);
                this.refresh(true);
            },
        });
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
            this.takeToast(this.bread[state.toasts]);
            this.scene.time.delayedCall(1600, () => { this.busy = false; this.status.set(''); this.refresh(); });
            return;
        }
        this.services.sfx(caught ? 'voice_grunt' : 'sfx_glaze_flow');
        this.pose(caught ? 'watch' : mood);
        const pour = action === 'pour', swap = action === 'swap';
        const x = caught ? 960 : pour ? 650 : swap ? 1030 : 960;
        const y = caught ? MUG_Y - 22 : swap ? 535 : pour ? 585 : 925;
        const angle = caught ? 5 : pour ? -56 : swap ? 52 : -15;
        if (!caught && pour) this.shkoda.setFrame(3);
        const motion = { ms: 0 };
        this.refresh();
        this.grip(0, 1);
        this.sleeve.setVisible(true);
        this.scene.tweens.add({
            targets: motion, ms: REACH_MS + LIFT_MS, duration: REACH_MS + LIFT_MS, hold: HOLD_MS, yoyo: true,
            onUpdate: () => {
                const t = Math.max(0, (motion.ms - REACH_MS) / LIFT_MS);
                const lift = smooth(t);
                const zoom = action === 'drink' ? 1 + .85 * lift : 1;
                const arc = caught ? 8 : action === 'drink' ? 48 : 68;
                this.mug.setPosition(960 + (x - 960) * lift, MUG_Y + (y - MUG_Y) * lift - arc * Math.sin(Math.PI * lift))
                    .setAngle(angle * smooth((t - .2) / .8)).setScale(MUG_H * zoom / this.mug.height);
                this.mugShadow.setAlpha(.78 * (1 - lift));
                this.grip(motion.ms, zoom);
                this.stream.clear();
                if (t === 1 && !caught && (pour || swap)) {
                    this.stream.lineStyle(10, 0xf6b64e).lineBetween(x + (pour ? -118 : 130), y - 96, pour ? 440 : HIS_CUP.x + 13, pour ? 650 : HIS_CUP.y - 121);
                }
            },
            onComplete: () => {
                this.stream.clear();
                this.hand.setVisible(false);
                this.palm.setVisible(false);
                this.sleeve.setVisible(false);
            },
        });
        if (!caught) this.scene.time.delayedCall(SIP_START_MS, () => this.pose('sip'));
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
