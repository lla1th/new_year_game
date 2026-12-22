import type { GameObjects, Time } from 'phaser';
import { getGameData } from '../../game/data/gameData';
import { GAME_HEIGHT, GAME_WIDTH } from '../../game/data/types';
import { OverlayScreen } from '../../game/scenes/OverlayScene';
import { UI_CREAM } from '../../ui/canvasTheme';
import { CAPACITY, CART, createSacks, HELP_AFTER, press, resetSacks, solveSacks, TAGS, type Sack, type SackKind } from '../logic/sacks';
import { hasArt, outline, seeded, statusPill, zone, type Zone } from './fullScene';
import { puzzleButton, puzzleLabel } from './puzzleStyle';

const BG = 'pz_sacks_bg';
const PLACES: readonly Zone[] = [zone(4, 23, 24, 79), zone(27, 46, 24, 79), zone(50, 69, 24, 79), zone(75, 96, 24, 79)];
const TAG_ZONES: readonly Zone[] = [zone(5, 22, 83, 92), zone(28, 45, 83, 92), zone(51, 68, 83, 92)];
const RESET = zone(64, 82, 2, 14);
const RAIL_Y = 190;
const SACK = { w: 316, h: 226, step: 192 };
const HELD_Y = 392;
const IDLE_HELP = 5000;

const t = (id: string) => getGameData()?.texts.t(`factory.sacks.${id}`) ?? id;
type Pen = GameObjects.Graphics;

const CLOTH: Record<SackKind | 'dusty', readonly [number, number]> = {
    sugar: [0xf0dcb4, 0xc9a878], salt: [0x93a8c4, 0x65799a], flour: [0xd89c4c, 0xa66c2c], dusty: [0xb59678, 0x8a6b50],
};

function drawEmblem(g: Pen, kind: SackKind): void {
    if (kind === 'sugar') {
        // Леденец-трость: красно-белая дуга и ножка.
        for (const [width, color] of [[34, 0x5a2a22], [25, 0xfffaf0]] as const) {
            g.lineStyle(width, color).lineBetween(20, 62, 20, -16);
            g.beginPath().arc(-6, -16, 26, Math.PI, 0).strokePath();
        }
        g.lineStyle(9, 0xd1313d);
        for (const y of [52, 26, 0]) g.lineBetween(10, y + 7, 30, y - 7);
        g.lineBetween(14, -36, 0, -46).lineBetween(-17, -46, -26, -30);
    } else if (kind === 'salt') {
        g.fillStyle(0x20365f).lineStyle(5, 0x13213d).fillRoundedRect(-28, -14, 56, 76, 14).strokeRoundedRect(-28, -14, 56, 76, 14);
        g.fillStyle(0xe6edf8).fillRoundedRect(-23, -46, 46, 32, 14).strokeRoundedRect(-23, -46, 46, 32, 14);
        for (const [x, y] of [[-10, -34], [0, -38], [10, -34], [-5, -26], [6, -26]]) g.fillStyle(0x13213d).fillCircle(x, y, 3.4);
        g.fillStyle(0xe6edf8, .9).fillRoundedRect(-14, 8, 28, 30, 6);
    } else {
        g.lineStyle(7, 0x5b3310).lineBetween(0, 66, 0, -40);
        for (let i = 0; i < 4; i++) for (const side of [-1, 1]) {
            const y = -34 + i * 22;
            const leaf = outline([[0, y + 12], [side * 24, y + 2], [side * 28, y - 18], [side * 8, y - 8]]);
            g.fillStyle(0xffd65e).lineStyle(4, 0x5b3310).fillPoints(leaf, true).strokePoints(leaf, true);
        }
        g.fillStyle(0xffd65e).fillEllipse(0, -48, 17, 30).strokeEllipse(0, -48, 17, 30);
        g.fillStyle(0x3b7a4b).fillRoundedRect(-22, 46, 44, 13, 5);
    }
}

function drawSack(g: Pen, kind: SackKind | 'dusty'): void {
    const [cloth, shade] = CLOTH[kind];
    const { w, h } = SACK;
    g.clear();
    g.fillStyle(0x15101c, .4).fillEllipse(0, h / 2 - 8, w * .95, 34);
    const body = outline([[-.36, -.26], [-.47, .06], [-.49, .32], [-.4, .47], [0, .49], [.4, .47], [.49, .32], [.47, .06], [.36, -.26], [.12, -.33], [-.12, -.33]], w, h);
    g.fillStyle(cloth).lineStyle(6, 0x3a2119).fillPoints(body, true).strokePoints(body, true);
    g.fillStyle(shade, .55).fillEllipse(w * .3, h * .16, w * .25, h * .5).fillEllipse(0, h * .4, w * .72, h * .12);
    const neck = outline([[-.15, -.33], [-.22, -.48], [-.08, -.43], [0, -.5], [.09, -.43], [.22, -.47], [.15, -.33]], w, h);
    g.fillStyle(cloth).fillPoints(neck, true).strokePoints(neck, true);
    g.fillStyle(0xb98343).fillRoundedRect(-.17 * w, -.37 * h, .34 * w, 15, 7).lineStyle(4, 0x3a2119).strokeRoundedRect(-.17 * w, -.37 * h, .34 * w, 15, 7);
    if (kind !== 'dusty') return;
    const rng = seeded(5);
    for (let i = 0; i < 26; i++) g.fillStyle(0xfffaf0, .28 + rng() * .4).fillEllipse((rng() - .5) * w * .78, (rng() - .32) * h * .72, 30 + rng() * 62, 16 + rng() * 26);
}

/** Склад: лебёдка на рельсе переставляет верхние мешки, на тележке нужны три мешка сахара. */
export class SacksScreen extends OverlayScreen {
    readonly fullscreen = true;
    private state = createSacks();
    private sacks = new Map<number, GameObjects.Container>();
    private root!: GameObjects.Container;
    private hook!: GameObjects.Container;
    private rope!: Pen;
    private frames!: Pen;
    private status!: ReturnType<typeof statusPill>;
    private counter!: GameObjects.Text;
    private idle: Time.TimerEvent | null = null;

    isSolved(): boolean { return this.state.solved; }

    create(root: GameObjects.Container): void {
        const { scene } = this;
        this.root = root;
        this.sacks.clear();
        this.idle = null;
        if (!hasArt(scene, BG)) this.drawWarehouse();
        this.frames = scene.add.graphics();
        this.rope = scene.add.graphics();
        const iron = scene.add.graphics();
        iron.lineStyle(14, 0x241c26).beginPath().arc(0, 30, 24, -Math.PI / 2, Math.PI * .75).strokePath();
        iron.lineStyle(7, 0x9aa3b5).beginPath().arc(0, 30, 24, -Math.PI / 2, Math.PI * .75).strokePath();
        iron.fillStyle(0x59627a).lineStyle(4, 0x241c26).fillRoundedRect(-20, -26, 40, 36, 8).strokeRoundedRect(-20, -26, 40, 36, 8);
        this.hook = scene.add.container(PLACES[0].cx, 250, [iron]);
        root.add([this.frames, this.rope]);
        TAG_ZONES.forEach((z, i) => root.add(puzzleLabel(scene, z.cx, z.cy, t(`label.${TAGS[i]}`), 40, { color: '#3e271d', strokeThickness: 0, fontStyle: 'bold' }).setAngle([-2, 2, -1][i])));
        root.add(puzzleLabel(scene, PLACES[CART].cx, TAG_ZONES[0].cy + 6, t('cart'), 34, { strokeThickness: 6 }));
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

    private drawWarehouse(): void {
        const { scene, root } = this;
        const g = scene.add.graphics();
        if (hasArt(scene, 'bg_factory_storage')) {
            root.add(scene.add.image(GAME_WIDTH / 2, GAME_HEIGHT / 2, 'bg_factory_storage').setDisplaySize(GAME_WIDTH, GAME_HEIGHT).setTint(0x59627f));
            g.fillStyle(0x161a2d, .66).fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
        } else g.fillGradientStyle(0x232a40, 0x232a40, 0x3c3a4a, 0x3c3a4a).fillRect(0, 0, GAME_WIDTH, GAME_HEIGHT);
        g.fillStyle(0x3a2c30).fillRect(0, 852, GAME_WIDTH, 230);
        g.fillStyle(0x241c26).fillRect(0, RAIL_Y - 20, GAME_WIDTH, 40);
        g.fillStyle(0x6d768c).fillRect(0, RAIL_Y - 14, GAME_WIDTH, 11);
        for (let x = 60; x < GAME_WIDTH; x += 150) g.fillStyle(0xa9b1c2).fillCircle(x, RAIL_Y + 8, 6);
        PLACES.forEach((z, i) => {
            if (i === CART) {
                g.fillStyle(0x4fa089).lineStyle(6, 0x1e3a35).fillRoundedRect(z.x - 8, 846, z.w + 16, 54, 14).strokeRoundedRect(z.x - 8, 846, z.w + 16, 54, 14);
                for (const x of [z.x + 60, z.x + z.w - 60]) {
                    g.fillStyle(0x241c26).fillCircle(x, 916, 34).fillStyle(0x8d96aa).fillCircle(x, 916, 21).fillStyle(0x241c26).fillCircle(x, 916, 7);
                }
                return;
            }
            g.fillStyle(0x8c5e38).lineStyle(5, 0x3a2119);
            g.fillRect(z.x - 4, 850, z.w + 8, 26).strokeRect(z.x - 4, 850, z.w + 8, 26);
            const tag = TAG_ZONES[i];
            g.fillStyle(0xe2bf86).fillRoundedRect(tag.x + 14, tag.y - 4, tag.w - 28, tag.h + 6, 12).strokeRoundedRect(tag.x + 14, tag.y - 4, tag.w - 28, tag.h + 6, 12);
        });
        root.add(g);
    }

    private createSack(sack: Sack): void {
        const { scene } = this;
        const cloth = scene.add.graphics();
        const emblem = scene.add.graphics({ x: 0, y: 26 });
        const box = scene.add.container(0, 0, [cloth, emblem]);
        this.sacks.set(sack.id, box);
        this.root.add(box);
        this.paint(sack);
    }

    private paint(sack: Sack): void {
        const [cloth, emblem] = this.sacks.get(sack.id)!.list as Pen[];
        const seen = this.state.seen.includes(sack.id);
        drawSack(cloth, seen ? sack.kind : 'dusty');
        emblem.clear();
        if (seen) drawEmblem(emblem, sack.kind);
    }

    private at(place: number, level: number): { x: number; y: number } {
        const bottom = place === CART ? 848 : 852;
        return { x: PLACES[place].cx, y: bottom - SACK.h / 2 + 6 - level * SACK.step };
    }

    private press(place: number): void {
        const before = this.state;
        this.state = press(before, place);
        if (this.state === before) {
            if (before.held !== null) { this.services.sfx('sfx_nope'); this.status.set(t('full')); }
            else if (!before.solved) this.status.set(t('empty'));
            return;
        }
        const { held, solved, moves, places, seen } = this.state;
        if (held !== null && seen.length > before.seen.length) this.shakeDust(places[held].at(-1)!);
        this.services.sfx(solved ? 'sfx_solve' : 'sfx_click');
        this.status.set(t(solved ? 'solved' : held !== null ? 'held' : 'start'));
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
        places.forEach((sacks, place) => sacks.forEach((sack, level) => {
            const box = this.sacks.get(sack.id)!;
            this.paint(sack);
            this.root.moveBelow(box, this.hook);
            const lifted = held === place && level === sacks.length - 1;
            const { x, y } = lifted ? { x: PLACES[place].cx, y: HELD_Y - 40 } : this.at(place, level);
            scene.tweens.killTweensOf(box);
            if (!animate) box.setPosition(x, y);
            else if (box.x !== x) {
                // Перенос по рельсу: поперёк, затем вниз.
                scene.tweens.add({ targets: box, x, duration: 200, ease: 'Sine.easeInOut' });
                scene.tweens.add({ targets: box, y, delay: 170, duration: 200, ease: 'Quad.easeIn' });
            } else scene.tweens.add({ targets: box, y, duration: 180, ease: 'Sine.easeOut' });
        }));
        const hookX = held === null ? this.hook.x : PLACES[held].cx;
        const hookY = held === null ? 250 : HELD_Y - 40 - SACK.h / 2 - 34;
        scene.tweens.killTweensOf(this.hook);
        this.hook.setPosition(hookX, hookY);
        this.rope.clear().lineStyle(9, 0x3a2119).lineBetween(hookX, RAIL_Y, hookX, hookY - 20).lineStyle(4, 0xc79a5c).lineBetween(hookX, RAIL_Y, hookX, hookY - 20);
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
        this.frames.lineStyle(6, 0xf3cf89, alpha).strokeRoundedRect(z.x - 6, z.y, z.w + 12, 852 - z.y, 24);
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
