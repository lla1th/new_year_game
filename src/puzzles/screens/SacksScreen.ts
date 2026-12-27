import type { GameObjects, Time } from 'phaser';
import { getGameData } from '../../game/data/gameData';
import { GAME_WIDTH } from '../../game/data/types';
import { createContactShadow } from '../../game/scenes/characterGrounding';
import { OverlayScreen } from '../../game/scenes/OverlayScene';
import { UI_CREAM } from '../../ui/canvasTheme';
import { CAPACITY, CART, createSacks, HELP_AFTER, press, resetSacks, solveSacks, TAGS, type Sack, type SackKind } from '../logic/sacks';
import { INK, seeded, sprite, statusPill, zone, type Zone } from './fullScene';
import { puzzleButton, puzzleLabel } from './puzzleStyle';

const SET = 'pz_sacks_set';
const FRAME: Record<SackKind | 'dusty' | 'hook', number> = { sugar: 0, salt: 1, flour: 2, dusty: 3, hook: 4 };
const PLACES: readonly Zone[] = [zone(5, 26, 24, 78), zone(28, 48.5, 24, 78), zone(50.5, 71, 24, 78), zone(74, 96.5, 24, 78)];
const TAG_ZONES: readonly Zone[] = [zone(10, 20.5, 82, 89), zone(32.7, 43.4, 82, 89), zone(55.2, 66, 82, 89)];
const RESET = zone(63, 81, 2, 14);
const RAIL_Y = 205;
/** Верх поддона и дно тележки. */
const FLOOR_Y = 836;
const SACK = { size: 216, step: 148 };
const HELD_Y = 350;
const HOOK = { size: 86, idle: 263 };
const IDLE_HELP = 5000;

const t = (id: string) => getGameData()?.texts.t(`factory.sacks.${id}`) ?? id;
/** Склад: лебёдка на рельсе переставляет верхние мешки, на тележке нужны три мешка сахара. */
export class SacksScreen extends OverlayScreen {
    readonly fullscreen = true;
    readonly bg = 'pz_sacks_bg';
    readonly art = [SET];
    private state = createSacks();
    private sacks = new Map<number, GameObjects.Image>();
    private root!: GameObjects.Container;
    private hook!: GameObjects.Image;
    private rope!: GameObjects.Graphics;
    private contacts: GameObjects.Image[] = [];
    private frames!: GameObjects.Graphics;
    private status!: ReturnType<typeof statusPill>;
    private counter!: GameObjects.Text;
    private idle: Time.TimerEvent | null = null;

    isSolved(): boolean { return this.state.solved; }

    create(root: GameObjects.Container): void {
        const { scene } = this;
        this.root = root;
        this.sacks.clear();
        this.idle = null;
        this.frames = scene.add.graphics();
        this.rope = scene.add.graphics();
        this.hook = sprite(scene, SET, FRAME.hook, HOOK.size).setPosition(PLACES[0].cx, HOOK.idle);
        this.contacts = PLACES.map(z => createContactShadow(scene, 0x271328, 285, 40).setPosition(z.cx, FLOOR_Y - 9).setAlpha(.8));
        root.add([this.frames, this.rope, ...this.contacts]);
        TAG_ZONES.forEach((z, i) => root.add(puzzleLabel(scene, z.cx, z.cy, t(`label.${TAGS[i]}`), 40, { ...INK, fontStyle: 'bold' })));
        root.add(puzzleLabel(scene, PLACES[CART].cx, FLOOR_Y + 19, t('cart'), 30, { strokeThickness: 5 }));
        for (const sack of this.state.places.flat()) this.createSack(sack);
        root.add(this.hook);
        PLACES.forEach((z, place) => {
            const hit = scene.add.rectangle(z.cx, (z.y + 960) / 2, z.w + 26, 960 - z.y).setInteractive({ cursor: 'var(--cursor-action)' }).setName(`sacks-place-${place}`);
            hit.on('pointerdown', () => this.press(place));
            root.add(hit);
        });
        root.add(puzzleLabel(scene, 76, 62, t('title'), 44, { strokeThickness: 6 }).setOrigin(0, .5));
        this.counter = puzzleLabel(scene, 76, 118, '', 30, { strokeThickness: 5 }).setOrigin(0, .5);
        root.add(this.counter);
        puzzleButton(root, RESET.cx, RESET.cy, RESET.w - 30, 118, t('reset'), 34, 'sacks-reset', () => {
            if (this.state.solved) return;
            this.state = resetSacks(this.state);
            this.services.sfx('sfx_click');
            this.status.set(t('start'));
            this.refresh(true);
        });
        this.status = statusPill(root, GAME_WIDTH / 2, 1032, 1500, 32, 'sacks-status');
        this.status.set(t(this.state.solved ? 'solved' : 'start'));
        this.refresh();
    }

    private createSack(sack: Sack): void {
        const box = sprite(this.scene, SET, FRAME.dusty, SACK.size);
        this.sacks.set(sack.id, box);
        this.root.add(box);
        this.paint(sack);
    }

    private paint(sack: Sack): void {
        this.sacks.get(sack.id)!.setFrame(FRAME[this.state.seen.includes(sack.id) ? sack.kind : 'dusty']);
    }

    private at(place: number, level: number): { x: number; y: number } {
        return { x: PLACES[place].cx, y: FLOOR_Y - SACK.size / 2 - level * SACK.step };
    }

    private press(place: number): void {
        const before = this.state;
        this.state = press(before, place);
        if (this.state === before) {
            if (before.held !== null) {
                this.state = press(before, before.held);
                this.refresh(true);
                this.services.sfx('sfx_nope');
                this.status.set(t('full'));
            }
            else if (!before.solved) this.status.set(t('empty'));
            return;
        }
        const { held, solved, moves, places, seen } = this.state;
        if (held !== null && seen.length > before.seen.length) this.shakeDust(places[held].at(-1)!);
        this.services.sfx(solved ? 'sfx_solve' : 'sfx_click');
        if (held !== null && held !== CART && moves === 0) {
            const actual = places[held].at(-1)!.kind;
            this.status.set(`На бирке — ${t('label.' + TAGS[held])}. На крюке — ${t('label.' + actual)}. Куда поставить?`);
        } else this.status.set(t(solved ? 'solved' : held !== null ? 'held' : 'start'));
        this.refresh(true);
        if (solved) this.leave();
        else if (moves >= HELP_AFTER && moves > before.moves) this.offerHelp();
    }

    /** Мука осыпалась: рисунок на мешке виден до конца загадки. */
    private shakeDust(sack: Sack): void {
        const { scene } = this;
        const box = this.sacks.get(sack.id)!;
        this.paint(sack);
        const rng = seeded(sack.id + 3);
        for (let i = 0; i < 12; i++) {
            const puff = scene.add.circle(box.x + rng() * 260 - 130, box.y + rng() * 120 - 40, 14 + rng() * 22, 0xfffaf0, .75);
            this.root.add(puff);
            scene.tweens.add({ targets: puff, y: puff.y + 90 + rng() * 90, alpha: 0, scale: 1.7, duration: 600 + rng() * 300, onComplete: () => puff.destroy() });
        }
    }

    private offerHelp(): void {
        const { state, note, checkpoint } = this.services;
        if (state.hasFlag('FACTORY_HINT_NOTED')) return;
        state.setFlag('FACTORY_SACKS_HELP');
        state.setFlag('FACTORY_HINT_NOTED');
        void note('NOTE_M3');
        checkpoint();
    }

    private refresh(animate = false): void {
        const { scene } = this;
        const { places, held, moves, solved } = this.state;
        this.counter.setText(t('moves').replace('{n}', String(moves)));
        this.contacts.forEach((contact, place) => contact.setVisible(places[place].length > (place === held ? 1 : 0)));
        let carried: GameObjects.Image | undefined;
        let destination = this.hook.x;
        places.forEach((sacks, place) => sacks.forEach((sack, level) => {
            const box = this.sacks.get(sack.id)!;
            this.paint(sack);
            this.root.moveBelow(box, this.hook);
            const lifted = held === place && level === sacks.length - 1;
            const { x, y } = lifted ? { x: PLACES[place].cx, y: HELD_Y } : this.at(place, level);
            scene.tweens.killTweensOf(box);
            if (!animate) box.setPosition(x, y);
            else if (box.x !== x) {
                // Крюк и мешок едут по рельсу вместе.
                destination = x;
                carried = box;
                scene.tweens.add({ targets: box, x, duration: 200, ease: 'Sine.easeInOut' });
                scene.tweens.add({ targets: box, y, delay: 170, duration: 200, ease: 'Quad.easeIn' });
            } else scene.tweens.add({ targets: box, y, duration: 180, ease: 'Sine.easeOut' });
        }));
        // При переносе верхний мешок идёт перед промежуточными штабелями.
        if (carried) this.root.moveBelow(carried, this.hook);
        const hookX = held === null ? destination : PLACES[held].cx;
        const hookY = held === null ? HOOK.idle : HELD_Y - SACK.size / 2 - 7;
        scene.tweens.killTweensOf(this.hook);
        const drawRope = () => {
            const { x, y } = this.hook;
            const top = y - HOOK.size / 2 + 6;
            this.rope.clear();
            if (top > RAIL_Y) this.rope.lineStyle(12, 0x3a2119).lineBetween(x, RAIL_Y, x, top).lineStyle(7, 0xc79a5c).lineBetween(x, RAIL_Y, x, top);
        };
        if (animate) scene.tweens.add({ targets: this.hook, x: hookX, y: hookY, duration: 200, ease: 'Sine.easeInOut', onUpdate: drawRope });
        else { this.hook.setPosition(hookX, hookY); drawRope(); }
        this.frames.clear();
        if (held !== null) places.forEach((sacks, place) => {
            if (place !== held && sacks.length < CAPACITY) this.frame(place, .5);
        });
        this.idle?.remove();
        this.idle = null;
        if (!solved && this.services.state.hasFlag('FACTORY_SACKS_HELP')) this.idle = scene.time.delayedCall(IDLE_HELP, () => this.showMove());
    }

    private frame(place: number, alpha: number): void {
        const z = PLACES[place];
        this.frames.lineStyle(6, 0xf3cf89, alpha).strokeRoundedRect(z.x - 6, z.y, z.w + 12, FLOOR_Y - z.y + 12, 24);
    }

    /** Шпиц показывает один ход: откуда взять или куда поставить. */
    private showMove(): void {
        const { held, places } = this.state;
        const [next] = solveSacks(places);
        if (!next) return;
        const wrongSack = held !== null && held !== next.from;
        this.frames.clear();
        this.frame(held === null || wrongSack ? (wrongSack ? held : next.from) : next.to, 1);
        this.status.set(t(held === null ? 'hint.take' : wrongSack ? 'hint.back' : 'hint.put'));
    }

    private leave(): void {
        const { scene } = this;
        this.frames.clear();
        const load = this.state.places[CART].map(s => this.sacks.get(s.id)!);
        scene.time.delayedCall(620, () => {
            for (const box of load) scene.tweens.add({ targets: box, y: box.y - 14, duration: 130, yoyo: true, repeat: 1 });
            const thanks = puzzleLabel(scene, PLACES[CART].cx, 236, t('cheer'), 40, { color: UI_CREAM, strokeThickness: 6 });
            this.root.add(thanks);
        });
        scene.time.delayedCall(1500, () => this.solve());
    }
}
