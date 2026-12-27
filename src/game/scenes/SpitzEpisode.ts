import { bus } from '../../events';
import { gameState } from '../../state/gameState';
import { CAGE_START, cageAct } from '../../puzzles/logic/cage';
import { playVisualOnce } from '../assets/anims';
import { depthScaleAt } from '../systems/depthScale';
import { hitTestHotspots, hitTestTouch } from '../systems/hotspots';
import type { HotspotDef } from '../map/parseTiledMap';
import type { Vec2 } from '../nav/geometry';
import type { LevelScene } from './LevelScene';
import type { FlagId, SpeakerId } from '../data/types';

/** У шпица те же подходы, клики и ходьба, что у Ксюши. Меняются доступные действия. */
export class SpitzEpisode {
    private state = CAGE_START;
    private busy = false;
    private done: ((solved: boolean) => void) | null = null;
    private offBark?: () => void;

    constructor (private readonly scene: LevelScene) {}

    get isInputBusy (): boolean { return this.busy || !this.done; }
    private get active (): boolean { return this.done !== null; }

    static stageIntro (scene: LevelScene): void
    {
        if (!gameState.hasFlag('CHAPEL_CAGED') || gameState.hasFlag('CAGE_DONE') ||
            gameState.hasFlag('CHAPEL_CAGE_INTRO_SEEN')) return;
        // Падение клетки показал ролик cage_trap: экран башни проявляется уже с Ксюшей в клетке на полу.
        scene.setKsyushaHidden(true);
        scene.getSprite('cage_hung')?.setVisible(false);
        scene.getSprite('cage_reaction')?.setVisible(false);
        scene.getSprite('ksyusha_caged')?.setVisible(true);
    }

    async run (): Promise<boolean>
    {
        const completion = new Promise<boolean>(resolve => { this.done = resolve; });
        this.scene.setKsyushaHidden(true);
        this.scene.showSpitz(this.scene.map.points.spitz_spawn);
        this.busy = true;
        try {
            if (!gameState.hasFlag('CHAPEL_CAGE_INTRO_SEEN')) {
                await this.scene.dialog('chapel_cage_trap');
                if (!this.active) return completion;
                gameState.setFlag('CHAPEL_CAGE_INTRO_SEEN');
                this.scene.checkpoint();
            }
        } finally {
            this.busy = false;
        }
        // Пропуска нет: близнецов прогоняет сам игрок — кликом по ним или кнопкой «Гав!».
        this.offBark = bus.on('spitz:bark', () => {
            if (this.scene.episodeAcceptsInput) void this.bark();
        });
        bus.emit('spitz:mode', { on: true, canReset: false });
        return completion;
    }

    /** Пока близнецы сидят на стопоре, цель — они; потом — замок внизу дверцы. */
    supportsHotspot (id: string): boolean
    {
        if (id === 'twins') return !this.state.twinsGone;
        return id === 'cage_latch';
    }

    hotspotAt (point: Vec2, touchSize = 0): HotspotDef | null
    {
        const hotspots = this.scene.map.hotspots.filter(h => this.supportsHotspot(h.id));
        const has = (flag: FlagId) => gameState.hasFlag(flag);
        return hitTestHotspots(hotspots, point, has) ?? (touchSize ? hitTestTouch(hotspots, point, touchSize, has) : null);
    }

    async onClick (point: Vec2, touchSize = 0): Promise<void>
    {
        if (this.isInputBusy) return;
        const hotspot = this.hotspotAt(point, touchSize);
        if (hotspot?.id === 'twins') return this.bark();
        if (hotspot) {
            if (this.state.twinsGone) await this.unlock(hotspot.approach);
            else await this.say('ksyusha', 'chapel.cage.twins_first');
            return;
        }
        await this.scene.walkSpitzTo(point);
    }

    /** «Гав!»: на близнецов — шпиц подбегает и прогоняет их; когда их нет — просто гавкает. */
    private async bark (): Promise<void>
    {
        if (this.isInputBusy) return;
        this.busy = true;
        try {
            if (this.state.twinsGone) {
                this.scene.playSfx('sfx_spitz_bark');
                if (this.scene.spitz) await this.scene.playSpitzAction(this.scene.spitz, 'bark');
                return;
            }
            const twins = this.scene.map.hotspots.find(h => h.id === 'twins');
            if (twins) await this.scene.walkSpitzTo(twins.approach);
            if (this.active) await this.chaseTwins();
        } finally {
            this.busy = false;
        }
    }

    private async say (speaker: SpeakerId, key: string): Promise<void>
    {
        this.busy = true;
        try { await this.scene.say(speaker, key); } finally { this.busy = false; }
    }

    async onInspect (point: Vec2, touchSize = 0): Promise<void>
    {
        if (this.isInputBusy) return;
        const hotspot = this.hotspotAt(point, touchSize);
        if (!hotspot) return;
        this.busy = true;
        try {
            await this.scene.walkSpitzTo(hotspot.approach);
            if (this.active) await this.scene.say('ksyusha', 'chapel.cage.sniff');
        } finally {
            this.busy = false;
        }
    }

    /** Шпиц у замка собирает пятнашки; собрал — стопор выскакивает, Ксюша открывает щеколду. */
    private async unlock (approach: Vec2): Promise<void>
    {
        this.busy = true;
        try {
            await this.scene.walkSpitzTo(approach);
            if (!this.active || !await this.scene.openPuzzle('P-LOCK15') || !this.active) return;
            const result = cageAct(this.state, 'unlock');
            const stopper = this.scene.getSprite('stopper');
            if (stopper?.visible) {
                this.scene.playSfx('sfx_click');
                await this.tween(stopper, { x: stopper.x + 98, y: stopper.y + 177, alpha: 0 }, 470);
                if (!this.active) return;
            }
            this.state = result.state;
            if (result.line) await this.scene.say('ksyusha', result.line);
            if (this.active) await this.release();
        } finally {
            this.busy = false;
        }
    }

    /**
     * Близнецы висят на стопоре. Первый лай они высмеивают и хвастают, что замок перемешали ещё когда запирали;
     * второй — удирают. Стопор остаётся в щеколде: его держит замок.
     */
    private async chaseTwins (): Promise<void>
    {
        const result = cageAct(this.state, 'bark');
        if (result.state === this.state) return;
        const scene = this.scene;
        const spitz = scene.spitz;
        const points = scene.map.points;
        scene.playSfx('sfx_spitz_bark');
        if (spitz) await scene.playSpitzAction(spitz, 'bark');
        if (!this.active) return;
        await scene.say('tik', 'chapel.cage.tictac_taunt');
        if (!this.active) return;
        scene.playSfx('sfx_spitz_bark');
        if (spitz) await scene.playSpitzAction(spitz, 'bark');
        if (!this.active) return;
        if (result.line) await scene.say('tak', result.line);
        for (const name of ['tak', 'tik']) {
            if (!this.active) return;
            const twin = scene.getSprite(`${name}_cage`);
            if (!twin?.visible) continue;
            await Promise.all([
                playVisualOnce(twin, `${name}_panic_once`),
                this.tween(twin, points.cage_twins_run, 285, 'Quad.easeIn'),
            ]);
            if (!this.active) return;
            await this.tween(twin, { ...points.cage_twins_exit, alpha: 0 }, 150, 'Linear');
            if (!this.active) return;
            twin.setVisible(false);
        }
        this.state = result.state;
        if (!this.active) return;
        // Переводим внимание с убежавших близнецов на оставшийся стопор.
        const pin = scene.getSprite('stopper');
        if (pin?.visible) {
            const glow = scene.add.circle(pin.x, pin.y - 20, 42).setStrokeStyle(6, 0xffdc81).setDepth(pin.depth + 1);
            scene.tweens.add({ targets: glow, alpha: 0, scale: 1.65, duration: 540, repeat: 1, onComplete: () => glow.destroy() });
        }
        await scene.dialog('chapel_cage_lock');
    }

    private tween (
        target: object, props: Partial<Vec2 & { alpha: number; angle: number; scaleX: number }>,
        duration: number, ease = 'Sine.easeInOut', onUpdate?: () => void,
    ): Promise<void>
    {
        return new Promise(resolve => this.scene.tweens.add({
            targets: target,
            ...props,
            duration,
            ease,
            onUpdate,
            onComplete: () => resolve(),
            onStop: () => resolve(),
        }));
    }

    private async release (): Promise<void>
    {
        const scene = this.scene;
        const points = scene.map.points;
        this.busy = true;
        for (const name of ['stopper', 'tik_cage', 'tak_cage']) scene.getSprite(name)?.setVisible(false);
        scene.showSpitz(points.cage_spitz_wait);

        const caged = scene.getSprite('ksyusha_caged');
        const front = scene.getSprite('cage_front');
        const back = scene.getSprite('cage_back');
        const open = scene.getSprite('cage_open');
        if (caged && front && back && open) {
            const stand = points.cage_release_stand;
            const bolt = scene.add.graphics({ x: points.cage_bolt.x, y: points.cage_bolt.y }).setDepth(front.depth + 1);
            bolt.fillStyle(0x704217).fillRoundedRect(0, -4, 17, 8, 3);
            bolt.fillStyle(0xefbd58).fillRoundedRect(0, -3, 16, 5, 2);

            caged.anims.stop();
            caged.setTexture('ksyusha_use', 0).setOrigin(0.5, 1)
                .setPosition(stand.x - 12, stand.y).setScale(depthScaleAt(scene.map.depthScale, stand));
            await this.tween(caged, { x: stand.x }, 180);
            if (!this.active) return;

            // На ключе вытянутой руки только кисть проходит перед прутьями.
            caged.setFrame(1);
            const hand = scene.add.image(caged.x, caged.y, 'ksyusha_use', 1)
                .setOrigin(caged.originX, caged.originY).setScale(caged.scaleX).setTint(caged.tintTopLeft)
                .setCrop(268, 157, 36, 37).setDepth(front.depth + 2);
            await this.tween(bolt, { scaleX: 0.1 }, 220);
            if (!this.active) return;
            hand.destroy();
            bolt.destroy();
            scene.playSfx('sfx_click');
            caged.setFrame(2);

            // Дверца запечена в обе версии клетки. Совмещаем основания и раскрываем проём сменой слоёв.
            open.setAlpha(0).setVisible(true);
            scene.playSfx('sfx_door_creak', 0.6);
            await Promise.all([
                this.tween(front, { alpha: 0 }, 300),
                this.tween(back, { alpha: 0 }, 300),
                this.tween(open, { alpha: 1 }, 300),
            ]);
            if (!this.active) return;

            front.setVisible(false);
            back.setVisible(false);
            caged.setVisible(false);
            scene.placeKsyusha(stand);
            scene.setFacing('dr', 'r');
            scene.setKsyushaHidden(false);
            try {
                await scene.walkTo(points.cage_threshold);
                if (!this.active) return;
                await scene.walkTo(points.cage_exit);
            } catch (error) {
                if (this.active) throw error;
            }
        } else {
            scene.placeKsyusha(points.cage_exit);
            scene.setKsyushaHidden(false);
        }
        if (!this.active) return;
        scene.setFacing('ul', 'l');
        this.cleanup(true);
    }

    abort (): void { this.cleanup(false); }

    private cleanup (solved: boolean): void
    {
        this.scene.stopSpitzWalk();
        this.offBark?.();
        this.offBark = undefined;
        const done = this.done;
        this.done = null;
        bus.emit('spitz:mode', { on: false, canReset: false });
        done?.(solved);
    }
}
