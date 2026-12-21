import { Math as PMath, type GameObjects, type Input } from 'phaser';
import { OverlayScreen } from '../../game/scenes/OverlayScene';
import { UI_GOLD } from '../../ui/canvasTheme';
import { loadFrostProgress, saveFrostProgress } from '../../state/SaveService';
import { adjacent, AURORA, clearGoal, complete, endlessRound, fall, freeSwap, freshTiles, hint, isBonus, SIDE, VERTICAL, wave,
    STAGES, startGoal, swap, toolHits, TOOLS, type FrostGoal, type FrostTool } from '../logic/frost';
import { puzzleButton, puzzleLabel } from './puzzleStyle';
import { mobileBoard, MOBILE_BOARD } from './mobileLayout';

const PITCH = 92;
const x = (i: number) => -497 + i % SIDE * PITCH;
const y = (i: number) => 22 + (Math.floor(i / SIDE) - 3) * PITCH;
const COLORS = [0xe24b63, 0x37b68b, 0xffbb39, 0x9681ed, 0x4ab4ee];

const BONUS_RULE = '4 в ряд — Вспышка, 5 — Сияние. Меняй бонусы с фигурками или друг с другом.';

function candy(g: GameObjects.Graphics, kind: number) {
    g.clear().setAngle(0);
    if (isBonus(kind)) {
        g.fillStyle(0xffe6a0, 0.22).fillCircle(0, 0, 36);
        g.fillStyle(0x301b39).fillCircle(0, 0, 31);
        g.lineStyle(3, 0xffdf8f).strokeCircle(0, 0, 31);
        if (kind === AURORA) {
            COLORS.forEach((color, i) => {
                const angle = 2 * Math.PI * i / COLORS.length;
                g.fillStyle(color).fillCircle(17 * Math.sin(angle), -17 * Math.cos(angle), 10);
            });
            g.fillStyle(0xfff6d5).fillCircle(0, 0, 9);
        } else {
            if (kind === VERTICAL) g.setAngle(90);
            g.fillStyle(0xffb03a).fillRoundedRect(-21, -7, 42, 14, 5);
            for (const sign of [-1, 1]) g.fillTriangle(sign*31, 0, sign*12, -16, sign*12, 16);
            g.fillStyle(0xfff7cc).fillRect(-18, -2, 36, 4).fillCircle(0, 0, 7);
        }
        return;
    }
    for (const offset of [5, 0]) {
        g.fillStyle(offset ? 0x10172b : COLORS[kind]);
        if (kind === 0) g.fillCircle(0, offset, 28);
        if (kind === 1) {
            g.fillRoundedRect(-5, 17 + offset, 10, 14, 2);
            for (const [top, w] of [[-33, 22], [-16, 29]]) g.fillTriangle(0, top + offset, -w, top + 37 + offset, w, top + 37 + offset);
        }
        if (kind === 2) {
            const points = Array.from({ length: 10 }, (_, j) => {
                const radius = j % 2 ? 16 : 33;
                return new PMath.Vector2(radius * Math.sin(j * Math.PI / 5), offset - radius * Math.cos(j * Math.PI / 5));
            });
            g.fillPoints(points, true);
        }
        if (kind === 3) g.fillRoundedRect(-25, -25 + offset, 50, 50, 9);
        if (kind === 4) g.fillTriangle(0, offset - 33, 27, offset, -27, offset).fillTriangle(0, offset + 33, 27, offset, -27, offset);
    }
    g.fillStyle(0xffffff, 0.6);
    if (kind === 3) g.fillRect(-4, -25, 8, 50).fillRect(-25, -4, 50, 8);
    else g.fillEllipse(kind === 0 ? -10 : -4, -10, 9, 12);
}

const TOOL_NAMES = { hammer: 'Молоток', cross: 'Вихрь', swap: 'Обмен' };
const TOOL_HELP = {
    hammer: 'Нажми на одну клетку, чтобы разбить фигурку и слой льда.',
    cross: 'Выбери центр вихря. Он очистит строку и столбец.',
    swap: 'Выбери две разные фигурки в любых местах поля.',
};

function drawTool(g: GameObjects.Graphics, tool: FrostTool) {
    if (tool === 'hammer') {
        g.setAngle(32).fillStyle(0xd58a4a).fillRoundedRect(-5, -12, 10, 39, 3);
        g.fillStyle(0xc3e6ee).fillRoundedRect(-21, -22, 42, 18, 4);
        g.fillStyle(0x57839a).fillRect(-13, -22, 4, 18).fillRect(9, -22, 4, 18);
    } else if (tool === 'cross') {
        for (const sign of [-1, 1]) {
            g.fillStyle(0xffcd6b).fillRect(-4, -18, 8, 36).fillRect(-18, -4, 36, 8);
            g.fillTriangle(-10, sign*14, 10, sign*14, 0, sign*26);
            g.fillTriangle(sign*14, -10, sign*14, 10, sign*14, 0);
        }
        g.fillStyle(0xfff5db).fillCircle(0, 0, 7);
    } else {
        for (const sign of [-1, 1]) {
            g.fillStyle(sign === 1 ? 0x84e1bc : 0xbba4ff).fillRect(-17, -sign*10-4, 34, 8);
            g.fillTriangle(sign*26, -sign*10, sign*10, -sign*20, sign*10, 0);
        }
    }
}

export class FrostScreen extends OverlayScreen {
    private tiles!: number[];
    // Closing during an animation must not cancel an already paid move.
    private pending?: ReturnType<typeof wave>;
    private stage = 0;
    private kind = 0;
    private moveLimit = 0;
    private moves = 0;
    private counter!: GameObjects.Text;
    private initialGoal!: FrostGoal;
    private goal!: FrostGoal;
    private stock: number[] = [];
    private refillSeed = 0;
    private tool: FrostTool | null = null;
    private buttons: ReturnType<typeof puzzleButton>[] = [];
    private action!: ReturnType<typeof puzzleButton>;
    private title!: GameObjects.Text;
    private rule!: GameObjects.Text;
    private markers!: GameObjects.Graphics;
    private selected = -1;
    private busy = false;
    private pieces: GameObjects.Graphics[] = [];
    private board!: GameObjects.Graphics;
    private status!: GameObjects.Text;
    private message!: GameObjects.Text;
    private press?: { id: number; index: number; x: number; y: number };

    constructor(private readonly endless = false) {
        super();
        const saved = endless ? loadFrostProgress() : null;
        if (saved) {
            this.stage = saved.stage;
            this.kind = saved.kind;
            this.moveLimit = saved.moveLimit;
            this.moves = saved.moves;
            this.initialGoal = saved.initialGoal;
            this.goal = saved.goal;
            this.tiles = saved.tiles;
            this.stock = saved.stock;
            this.refillSeed = saved.refillSeed;
            this.pending = saved.pending;
            return;
        }
        if (endless) this.refillSeed = Math.floor(Math.random() * 2 ** 32);
        this.setChallenge();
        this.startAttempt();
    }

    // У каскада после перезагрузки будут те же выпадающие фигурки.
    private refillRandom = () => {
        this.refillSeed = (Math.imul(this.refillSeed, 1664525) + 1013904223) >>> 0;
        return this.refillSeed / 2 ** 32;
    };

    private saveProgress() {
        if (!this.endless) return;
        const { stage, kind, moveLimit, moves, initialGoal, goal, tiles, stock, refillSeed, pending } = this;
        saveFrostProgress({ stage, kind, moveLimit, moves, initialGoal, goal, tiles, stock, refillSeed, pending });
    }

    isSolved() { return !this.endless && this.stage === STAGES.length - 1 && complete(this.goal); }

    private setChallenge(previousKind?: number) {
        const challenge = this.endless ? endlessRound(this.stage, previousKind)
            : { kind: this.stage, goal: startGoal(this.stage), moves: STAGES[this.stage].moves };
        this.kind = challenge.kind;
        this.initialGoal = challenge.goal;
        this.moveLimit = challenge.moves;
    }

    private startAttempt() {
        this.moves = this.moveLimit;
        this.goal = this.initialGoal;
        this.stock = [...STAGES[this.kind].stock];
        this.tiles = freshTiles(this.endless ? this.refillRandom : Math.random);
        this.saveProgress();
    }

    create(root: GameObjects.Container) {
        const { scene } = this;
        const touch = this.mobile;
        const side = touch ? MOBILE_BOARD.sideX : 330;
        const playfield = touch ? mobileBoard(root, -221, 22, 660) : root;
        this.selected = -1;
        this.busy = false;
        this.press = undefined;
        this.board = scene.add.graphics();
        this.tool = null;
        this.title = puzzleLabel(scene, touch ? side : -221, touch ? -367 : -350, '', touch ? 32 : 36,
            { color: UI_GOLD, wordWrap: { width: touch ? 480 : 650 } });
        playfield.add(this.board);
        root.add(this.title);
        const label = (v: string, top: number, size = 25) => {
            const obj = puzzleLabel(scene, side, top, v, touch ? Math.max(size, 29) : size, { wordWrap: { width: touch ? 470 : 400 }, lineSpacing: 4 });
            root.add(obj);
            return obj;
        };
        this.counter = label('', touch ? -307 : -349, 31).setName('frost-moves');
        this.status = label('', touch ? -254 : -277, 28).setColor(UI_GOLD);
        this.rule = label('', touch ? -152 : -170, 23);
        label('Инструменты', touch ? -47 : -55, 26).setColor(UI_GOLD);
        this.buttons = TOOLS.map((tool, i) => {
            const cx = touch ? side + (i - 1) * 157 : 190 + i * 141;
            const button = puzzleButton(root, cx, 40, touch ? 150 : 131, touch ? 122 : 109, '', touch ? 24 : 18, 'frost-' + tool, () => {
                if (this.busy || this.press || !this.moves || !this.stock[i] || complete(this.goal)) return;
                this.selected = -1;
                this.tool = this.tool === tool ? null : tool;
                this.message.setText(this.tool ? TOOL_HELP[this.tool] : BONUS_RULE);
                this.paint();
            });
            button.fitTo(touch ? 138 : 110);   // одинаковый размер у всех трёх подписей
            if (!touch) {
                button.caption.y += 31;
                const icon = scene.add.graphics({ x: cx, y: 23 });
                drawTool(icon, tool);
                root.add(icon);
            }
            return button;
        });
        this.message = label(BONUS_RULE, touch ? 182 : 186, 22);
        this.action = puzzleButton(root, side, touch ? 337 : 306, touch ? 450 : 340, touch ? 104 : 64, 'Показать ход', 25, 'frost-hint', () => {
            if (this.busy || this.press || this.isSolved()) return;
            this.selected = -1;
            this.tool = null;
            if (complete(this.goal) || !this.moves) {
                const advance = complete(this.goal);
                if (advance) {
                    this.stage++;
                    this.setChallenge(this.kind);
                }
                this.startAttempt();
                this.message.setText(advance ? 'Запас инструментов пополнен.' : 'Новая попытка. Удачи!');
                this.paint();
                return;
            }
            this.paint(hint(this.tiles, this.goal.ice, this.goal));
            this.message.setText('Поменяй выделенную пару.');
        });
        this.pieces = this.tiles.map((_, i) => {
            const piece = scene.add.graphics({ x: x(i), y: y(i) });
            const cell = scene.add.rectangle(x(i), y(i), PITCH, PITCH).setName(`frost-${i}`).setInteractive({ cursor: 'var(--cursor-action)' });
            cell.on('pointerdown', (p: Input.Pointer) => {
                if (!this.busy && this.moves > 0 && !complete(this.goal) && !this.press && !p.rightButtonDown()) this.press = { id: p.id, index: i, x: p.x, y: p.y };
            });
            playfield.add([piece, cell]);
            return piece;
        });
        this.markers = scene.add.graphics();
        playfield.add(this.markers);
        scene.input.on('pointerup', this.release, this);
        scene.input.on('pointerupoutside', this.cancel, this);
        this.paint();
        this.resolve(1, this.pending);
    }

    onClosed() {
        this.scene.input.off('pointerup', this.release, this);
        this.scene.input.off('pointerupoutside', this.cancel, this);
    }

    private cancel() { this.press = undefined; }

    private spend(tool: FrostTool) {
        this.stock[TOOLS.indexOf(tool)]--;
        this.selected = -1;
        this.tool = null;
        this.message.setText('');
        this.paint();
    }

    private release(p: Input.Pointer) {
        const start = this.press;
        if (!start || p.id !== start.id) return;
        this.cancel();
        if (this.tool && this.tool !== 'swap') {
            const hits = toolHits(this.tool, start.index);
            this.spend(this.tool);
            this.resolve(1, wave(this.tiles, undefined, hits));
            return;
        }
        const dx = p.x - start.x, dy = p.y - start.y;
        const swipe = this.tool !== 'swap' && Math.max(Math.abs(dx), Math.abs(dy)) > (this.mobile ? 38 : 28);
        const a = swipe ? start.index : this.selected;
        const b = start.index + (swipe ? Math.abs(dx) > Math.abs(dy) ? Math.sign(dx) : Math.sign(dy) * SIDE : 0);
        this.message.setText('');
        this.selected = -1;
        if (this.tool === 'swap' && (a < 0 || a === b || (this.tiles[a] === this.tiles[b] && !isBonus(this.tiles[a])))) {
            this.selected = a === b ? -1 : b;
            this.message.setText(this.selected < 0 ? TOOL_HELP.swap : 'Выбери другую фигурку.');
            this.paint();
            return;
        }
        if (!this.tool && !adjacent(a, b)) {
            if (!swipe && a !== b) this.selected = b;
            const kind = this.tiles[this.selected];
            this.message.setText(kind === AURORA ? 'Обменяй Сияние с нужным цветом или с другим бонусом.'
                : isBonus(kind) ? 'Стрелки показывают линию очистки. Обменяй Вспышку с соседом.'
                : BONUS_RULE);
            this.paint();
            return;
        }
        const next = this.tool ? freeSwap(this.tiles, a, b) : swap(this.tiles, a, b);
        if (next) {
            if (this.tool) this.spend(this.tool);
            else this.moves--;
        }
        this.busy = true;
        this.paint();
        if (next) {
            this.tiles = next;
            this.pending = wave(next, [a,b]);
            this.saveProgress();
        }
        for (const [from, to] of [[a, b], [b, a]]) {
            this.scene.tweens.add({ targets: this.pieces[from], x: x(to), y: y(to), duration: 130, yoyo: !next,
                onComplete: () => {
                    if (from !== b) return;
                    this.paint();
                    if (next) this.resolve(1, this.pending);
                    else { this.busy = false; this.message.setText('Так ряд не получится.'); }
                } });
        }
    }

    private paint(marked = [this.selected]) {
        const g = this.board.clear();
        g.fillStyle(0x121c30).fillRoundedRect(-551, -308, 660, 660, 22);
        g.lineStyle(3, 0xc49863).strokeRoundedRect(-551, -308, 660, 660, 22);
        this.tiles.forEach((v, i) => {
            const ice = this.goal.ice[i];
            g.fillStyle(ice ? 0x487fa2 : i % 2 ? 0x253448 : 0x202c40).fillRoundedRect(x(i)-43, y(i)-43, 86, 86, 12);
            for (let j = 0; j < ice; j++) {
                const r = 42 - j * 6;
                g.lineStyle(3, 0xb9f6ff).strokeRoundedRect(x(i)-r, y(i)-r, 2*r, 2*r, 11);
            }
            if (marked.includes(i)) g.lineStyle(6, 0xffda73).strokeRoundedRect(x(i)-43, y(i)-43, 86, 86, 12);
            candy(this.pieces[i].setPosition(x(i), y(i)).setScale(1), v);
        });
        const { ice, keys, stars, gifts } = this.goal;
        const mark = this.markers.clear();
        for (const i of keys) {
            const cx = x(i) + 24, cy = y(i) - 25;
            mark.fillStyle(0x41232a).fillCircle(cx, cy, 22);
            mark.lineStyle(4, 0xffdc73).strokeCircle(cx, cy-7, 6);
            mark.fillStyle(0xffdc73).fillRect(cx-2, cy, 5, 15).fillRect(cx, cy+10, 10, 5);
            mark.fillTriangle(x(i)-10, y(42+i%SIDE)+30, x(i)+10, y(42+i%SIDE)+30, x(i), y(42+i%SIDE)+41);
        }
        const config = STAGES[this.kind];
        const progress = this.endless ? `Раунд ${this.stage + 1}` : `${this.stage + 1} / ${STAGES.length}`;
        this.title.setText(`${progress}   ·   ${config.title}`);
        this.rule.setText(config.rule);
        const layers = ice.reduce((a,b) => a+b, 0);
        this.status.setText(this.kind === 1 ? `Звёзды  ${stars}   ·   Подарки  ${gifts}`
            : this.kind === 2 ? `Ключи  ${keys.length}   ·   Лёд  ${layers}` : `Слоёв льда осталось  ${layers}`);
        const done = complete(this.goal);
        const lost = !done && !this.busy && this.moves === 0;
        this.counter.setText(`Ходы  ${this.moves} / ${this.moveLimit}`).setColor(this.moves <= 3 && !done ? '#ff937e' : UI_GOLD);
        this.buttons.forEach((button, i) => {
            button.caption.setText(`${TOOL_NAMES[TOOLS[i]]}${this.mobile ? '\n' : ' '}×${this.stock[i]}`);
            button.setState(!done && this.moves > 0 && this.stock[i] > 0, this.tool === TOOLS[i]);
        });
        this.action.caption.setText(done ? (this.endless ? 'Следующий раунд' : 'Следующий уровень')
            : lost ? (this.endless ? 'Повторить раунд' : 'Переиграть уровень') : 'Показать ход');
        this.action.setState(!this.isSolved() && (this.moves > 0 || !this.busy), done || lost);
    }

    private ensureMove() {
        if (this.isSolved()) {
            this.busy = true;
            this.message.setText('Столик оттаял!');
            this.services.sfx('sfx_solve');
            this.scene.time.delayedCall(650, () => this.solve());
        } else if (complete(this.goal)) {
            this.busy = false;
            this.paint();
            this.message.setText(this.endless ? 'Задание выполнено!' : this.stage === 0 ? 'Иней растаял!' : 'Заказ собран!');
        } else if (this.moves === 0) {
            this.busy = false;
            this.message.setText('Ходы закончились. Попробуй ещё раз с новой раскладкой.');
            this.paint();
        } else {
            if (!hint(this.tiles, this.goal.ice).length) {
                this.tiles = freshTiles(this.endless ? this.refillRandom : Math.random);
                this.saveProgress();
                this.message.setText('Нет комбинаций. Поле обновлено!');
                this.paint();
            }
            this.busy = false;
        }
    }

    private resolve(chain: number, effect = wave(this.tiles)) {
        const { hits, rewards, message } = effect;
        if (!hits.size || complete(this.goal)) {
            if (this.pending) {
                this.pending = undefined;
                this.saveProgress();
            }
            return this.ensureMove();
        }
        if (this.pending !== effect) {
            this.pending = effect;
            this.saveProgress();
        }
        this.busy = true;
        const activated = [...hits].some(i => isBonus(this.tiles[i]));
        if (activated) {
            const glow = this.scene.add.graphics();
            this.markers.parentContainer.add(glow);
            for (const i of hits) {
                glow.fillStyle(0xffdc87, 0.48).fillRoundedRect(x(i)-42, y(i)-42, 84, 84, 12);
            }
            this.scene.tweens.add({ targets: glow, alpha: 0, duration: 330, onComplete: () => glow.destroy() });
        }
        if (message) this.message.setText(message);
        else if (rewards.size) this.message.setText([...rewards.values()].includes(AURORA)
            ? 'Сияние! Обменяй его с цветом или бонусом.'
            : 'Вспышка! Обменяй её с соседом, чтобы очистить линию.');
        else if (chain > 1) this.message.setText('Каскад × ' + chain);
        else this.message.setText(BONUS_RULE);
        this.services.sfx('sfx_click');
        this.scene.tweens.add({ targets: [...hits].map(i => this.pieces[i]), scale: 0, duration: 155, onComplete: () => {
            this.goal = clearGoal(this.goal, this.tiles, hits);
            if (this.endless && complete(this.goal)) this.services.sfx('sfx_solve');
            const { next, distance } = fall(this.tiles, hits, rewards, this.endless ? this.refillRandom : Math.random);
            this.pending = undefined;
            this.tiles = next;
            this.saveProgress();
            this.services.progress();
            this.paint();
            distance.forEach((d, i) => {
                if (!d) return;
                const piece = this.pieces[i].setY(y(i) - Math.min(d, Math.floor(i / SIDE) + 0.4) * PITCH);
                this.scene.tweens.add({ targets: piece, y: y(i), duration: 190, ease: 'Quad.easeIn' });
            });
            this.scene.time.delayedCall(215, () => this.resolve(chain + 1));
        } });
    }
}
