import { bus } from '../../events';
import { gameState } from '../../state/gameState';
import { CAGE_START, cageAct, type CageAction, type CageLine } from '../../puzzles/logic/cage';
import { playVisualOnce } from '../assets/anims';
import { depthScaleAt } from '../systems/depthScale';
import { hitTestHotspots } from '../systems/hotspots';
import type { HotspotDef } from '../map/parseTiledMap';
import type { Vec2 } from '../nav/geometry';
import type { LevelScene } from './LevelScene';

const ACTIONS: Readonly<Partial<Record<string, CageAction>>> = {
    cage_latch: 'sniff',
    box_step: 'moveBox',
    box_climb: 'climb',
    twins: 'bark',
    stopper: 'pull',
};

const SPEAKERS: Partial<Record<CageLine, 'spitz' | 'tik'>> = {
    'chapel.cage.too_high': 'spitz',
    'chapel.cage.pull_floor': 'spitz',
    'chapel.cage.bark_floor': 'tik',
    'chapel.cage.pull_denied': 'tik',
};

const CAGE_ASSEMBLY = ['cage_back', 'cage_front', 'tik_cage', 'tak_cage', 'stopper'];

function cageAssembly (scene: LevelScene)
{
    const rest = scene.map.points.cage_settled;
    return scene.map.sprites.flatMap(({ name, pos }) => {
        const sprite = CAGE_ASSEMBLY.includes(name) && scene.getSprite(name);
        return sprite ? [{ sprite, dx: pos.x - rest.x, dy: pos.y - rest.y }] : [];
    });
}

function placeAssembly (pieces: ReturnType<typeof cageAssembly>, base: Vec2): void
{
    for (const { sprite, dx, dy } of pieces) sprite.setPosition(base.x + dx, base.y + dy);
}

/** У шпица те же подходы, клики и ходьба, что у Ксюши. Меняются доступные действия. */
export class SpitzEpisode {
    private state = CAGE_START;
    private busy = false;
    private done: ((solved: boolean) => void) | null = null;
    private offSkip?: () => void;

    constructor (private readonly scene: LevelScene) {}

    get isInputBusy (): boolean { return this.busy || !this.done; }
    private get active (): boolean { return this.done !== null; }

    static stageIntro (scene: LevelScene): void
    {
        if (!gameState.hasFlag('CHAPEL_CAGED') || gameState.hasFlag('CAGE_DONE') ||
            gameState.hasFlag('CHAPEL_CAGE_INTRO_SEEN')) return;
        // Первый кадр виден уже на проявлении экрана башни.
        scene.setKsyushaHidden(true);
        scene.getSprite('cage_hung')?.setVisible(false);
        scene.getSprite('ksyusha_caged')?.setVisible(false);
        scene.getSprite('cage_reaction')?.setOrigin(0.5, 376 / 384).setVisible(true);
        const pieces = cageAssembly(scene);
        placeAssembly(pieces, scene.map.points.cage_suspended);
        for (const { sprite } of pieces) sprite.setVisible(true);
    }

    async run (): Promise<boolean>
    {
        const completion = new Promise<boolean>(resolve => { this.done = resolve; });
        this.scene.setKsyushaHidden(true);
        this.scene.showSpitz(this.scene.map.points.spitz_spawn);
        this.busy = true;
        try {
            if (!gameState.hasFlag('CHAPEL_CAGE_INTRO_SEEN')) {
                await this.playTrap();
                if (!this.active) return completion;
                await this.scene.dialog('chapel_cage_trap');
                if (!this.active) return completion;
                gameState.setFlag('CHAPEL_CAGE_INTRO_SEEN');
                this.scene.checkpoint();
            }
        } finally {
            this.busy = false;
        }
        this.offSkip = bus.on('spitz:skip', () => {
            if (!this.isInputBusy) void this.release();
        });
        bus.emit('spitz:mode', { on: true, canReset: false });
        return completion;
    }

    private async playTrap (): Promise<void>
    {
        const scene = this.scene;
        const points = scene.map.points;
        const base = { ...points.cage_suspended };
        const rest = points.cage_settled;
        const pieces = cageAssembly(scene);
        const reaction = scene.getSprite('cage_reaction');
        const seated = scene.getSprite('ksyusha_caged');
        const stopper = scene.getSprite('stopper');
        const hook = points.cage_hook;
        const tether = scene.add.graphics().setDepth(499);
        const pose = () => placeAssembly(pieces, base);
        const hang = () => {
            pose();
            const crownY = base.y - (points.cage_suspended.y - hook.y) + 10;
            tether.clear().lineStyle(6, 0x5c361b).lineBetween(hook.x, hook.y, base.x, crownY)
                .lineStyle(2, 0xd7a354).lineBetween(hook.x, hook.y, base.x, crownY);
        };
        const move = (to: Vec2, ms: number, render: () => void, ease = 'Sine.easeInOut') =>
            this.tween(base, to, ms, ease, render);
        const hold = (ms: number) => new Promise<void>(resolve => scene.time.delayedCall(ms, resolve));

        hang();
        try {
            await hold(280);
            if (!this.active) return;
            await move(points.cage_lowered, 510, hang);
            if (!this.active) return;
            await Promise.all([
                move(points.cage_jammed, 100, hang),
                stopper && this.tween(stopper, { angle: 12 }, 100),
            ]);
            if (!this.active) return;
            scene.playSfx('sfx_click');
            await hold(140);
            if (!this.active) return;
            tether.clear();
            await move(rest, 260, pose, 'Quad.easeIn');
            if (!this.active) return;
            reaction?.setVisible(false);
            seated?.setVisible(true);
            scene.playSfx('sfx_crate_hit', 0.6);
            await move(points.cage_rebound, 65, pose, 'Quad.easeOut');
            if (!this.active) return;
            await Promise.all([
                move(rest, 105, pose, 'Quad.easeIn'),
                stopper && this.tween(stopper, { angle: 0 }, 105),
            ]);
            if (this.active) await hold(160);
        } finally {
            tether.destroy();
        }
    }

    supportsHotspot (id: string): boolean
    {
        switch (id) {
            case 'box_step': return !this.state.boxMoved;
            case 'box_climb': return this.state.boxMoved;
            case 'twins': return !this.state.twinsGone;
            default: return id === 'cage_latch' || id === 'stopper';
        }
    }

    hotspotAt (point: Vec2): HotspotDef | null
    {
        const hotspots = this.scene.map.hotspots.filter(h => this.supportsHotspot(h.id));
        return hitTestHotspots(hotspots, point, flag => gameState.hasFlag(flag));
    }

    async onClick (point: Vec2): Promise<void>
    {
        if (this.isInputBusy) return;
        const hotspot = this.hotspotAt(point);
        const action = hotspot && ACTIONS[hotspot.id];
        if (hotspot && action) {
            await this.act(action, hotspot.approach);
            return;
        }
        if (this.state.onTop) await this.act('descend', this.scene.map.points.cage_box_foot);
        if (this.done) await this.scene.walkSpitzTo(point);
    }

    async onInspect (point: Vec2): Promise<void>
    {
        if (this.isInputBusy) return;
        const hotspot = this.hotspotAt(point);
        if (!hotspot) return;
        if (hotspot.id === 'cage_latch') {
            await this.act('sniff', hotspot.approach);
            return;
        }
        this.busy = true;
        try {
            if (!this.state.onTop) await this.scene.walkSpitzTo(hotspot.approach);
            if (this.active) await this.scene.say('ksyusha', `chapel.${hotspot.id}.inspect`);
        } finally {
            this.busy = false;
        }
    }

    private async act (action: CageAction, approach: Vec2): Promise<void>
    {
        this.busy = true;
        try {
            const before = this.state;
            if (!before.onTop) await this.scene.walkSpitzTo(approach);
            if (!this.active) return;
            const result = cageAct(before, action);
            await this.animate(before, result.state, action, result.line);
            if (!this.active) return;
            this.state = result.state;
            if (result.line && result.line !== 'chapel.cage.tictac_flee') {
                await this.scene.say(SPEAKERS[result.line] ?? 'ksyusha', result.line);
            }
            if (this.active && this.state.free) await this.release();
        } finally {
            this.busy = false;
        }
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

    private async animate (before: typeof CAGE_START, after: typeof CAGE_START, action: CageAction, line?: CageLine): Promise<void>
    {
        const scene = this.scene;
        const spitz = scene.spitz;
        if (!spitz) return;
        const points = scene.map.points;
        switch (action) {
            case 'sniff':
                await scene.playSpitzAction(spitz, 'sniff');
                break;
            case 'moveBox': {
                const box = scene.getSprite('box_l');
                if (!after.boxMoved || before.boxMoved || !box) break;
                const start = { x: box.x, y: box.y };
                const to = points.cage_box_target;
                spitz.setFlipX(true);
                scene.playSfx('sfx_crate_hit');
                await Promise.all([
                    playVisualOnce(spitz, 'spitz_push_once', 'spitz_idle_wag'),
                    this.tween(box, to, 480),
                    this.tween(spitz, { x: spitz.x + to.x - start.x, y: spitz.y + to.y - start.y }, 480),
                ]);
                if (this.active) {
                    box.setDepth(to.y);
                    spitz.setDepth(spitz.y).setScale(depthScaleAt(scene.map.depthScale, spitz));
                }
                break;
            }
            case 'climb':
            case 'descend': {
                if (before.onTop === after.onTop) break;
                const destination = points[after.onTop ? 'cage_box_top' : 'cage_box_foot'];
                spitz.setFlipX(after.onTop);
                if (after.onTop) spitz.setDepth(points.cage_box_foot.y + 1);
                await Promise.all([
                    playVisualOnce(spitz, 'spitz_climb_once', 'spitz_idle_wag'),
                    this.tween(spitz, destination, 460),
                ]);
                if (!after.onTop && this.active) spitz.setDepth(destination.y);
                break;
            }
            case 'bark': {
                scene.playSfx('sfx_spitz_bark');
                await scene.playSpitzAction(spitz, 'bark');
                if (!after.twinsGone || before.twinsGone || !this.active) break;
                const stopper = scene.getSprite('stopper');
                if (stopper) await this.tween(stopper, { ...points.cage_stopper_released, angle: -14 }, 125);
                if (!this.active) break;
                if (line) await scene.say('tak', line);
                if (!this.active) break;
                for (const name of ['tak', 'tik']) {
                    const twin = scene.getSprite(`${name}_cage`);
                    if (!twin) continue;
                    await Promise.all([
                        playVisualOnce(twin, `${name}_panic_once`),
                        this.tween(twin, points.cage_twins_run, 285, 'Quad.easeIn'),
                    ]);
                    if (!this.active) break;
                    await this.tween(twin, { ...points.cage_twins_exit, alpha: 0 }, 150, 'Linear');
                    if (!this.active) break;
                    twin.setVisible(false);
                }
                break;
            }
            case 'pull': {
                const stopper = scene.getSprite('stopper');
                if (!after.free || !stopper) break;
                spitz.setFlipX(true);
                await Promise.all([
                    playVisualOnce(spitz, 'spitz_pull_once', 'spitz_idle_wag'),
                    this.tween(stopper, { x: stopper.x + 98, y: stopper.y + 177, alpha: 0 }, 470),
                ]);
                break;
            }
        }
    }

    private async release (): Promise<void>
    {
        const scene = this.scene;
        const points = scene.map.points;
        this.busy = true;
        for (const name of ['stopper', 'tik_cage', 'tak_cage']) scene.getSprite(name)?.setVisible(false);
        scene.showSpitz(points.cage_box_foot);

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
        scene.getSprite('box_l')?.setVisible(false);
        scene.setFacing('ul', 'l');
        this.cleanup(true);
    }

    abort (): void { this.cleanup(false); }

    private cleanup (solved: boolean): void
    {
        this.scene.stopSpitzWalk();
        this.offSkip?.();
        this.offSkip = undefined;
        const done = this.done;
        this.done = null;
        bus.emit('spitz:mode', { on: false, canReset: false });
        done?.(solved);
    }
}
