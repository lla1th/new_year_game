import { afterEach, expect, test, vi } from 'vitest';
import { SpitzEpisode } from '../../src/game/scenes/SpitzEpisode';
import type { LevelScene } from '../../src/game/scenes/LevelScene';
import { gameState } from '../../src/state/gameState';
import { bus } from '../../src/events';
import tower from '../../tools/maps/tower_mechanism';

afterEach(() => gameState.reset());

function makeEpisode () {
    const sprites = new Map(tower.spec.sprites?.map(def => {
        const sprite = {
            ...def.pos, depth: def.depthY ?? def.pos.y, tintTopLeft: 0xffffff,
            visible: def.hideIf !== 'CHAPEL_CAGED' && def.name !== 'cage_open',
            setPosition(x: number, y: number) { Object.assign(this, { x, y }); return this; },
            setVisible(visible: boolean) { this.visible = visible; return this; },
            setOrigin() { return this; },
        };
        return [def.name, sprite] as const;
    }));
    const moves: { name: string; tikVisible: boolean; takVisible: boolean; x?: number; y?: number }[] = [];
    const frames: { front: number; back: number; seated: boolean }[] = [];
    const frame = () => frames.push({
        front: sprites.get('cage_front')!.y,
        back: sprites.get('cage_back')!.y,
        seated: sprites.get('ksyusha_caged')!.visible,
    });
    const line = {
        setStrokeStyle: () => line, setDepth: () => line, clear: () => line, lineStyle: () => line,
        lineBetween: () => line, destroy: () => {},
    };
    const scene = {
        map: tower.spec,
        getSprite: (name: string) => sprites.get(name),
        add: { graphics: () => line, circle: vi.fn(() => line) },
        time: { delayedCall: (_ms: number, callback: () => void) => { frame(); callback(); } },
        tweens: {
            add: ({ targets, x, y, angle, alpha, onUpdate, onComplete }: {
                targets: object; x?: number; y?: number; angle?: number; alpha?: number;
                onUpdate?: () => void; onComplete: () => void;
            }) => {
                const name = [...sprites].find(([, sprite]) => sprite === targets)?.[0];
                if (name) moves.push({
                    name, x, y, tikVisible: sprites.get('tik_cage')!.visible, takVisible: sprites.get('tak_cage')!.visible,
                });
                const props = { x, y, angle, alpha };
                for (const [key, value] of Object.entries(props)) {
                    if (value !== undefined) Object.assign(targets, { [key]: value });
                }
                onUpdate?.();
                frame();
                onComplete();
            },
        },
        setKsyushaHidden: vi.fn(),
        spitz: {},
        showSpitz: vi.fn(),
        stopSpitzWalk: vi.fn(),
        playSfx: vi.fn((_key: string) => frame()),
        playSpitzAction: vi.fn(async () => {}),
        say: vi.fn(async () => {}),
        dialog: vi.fn(async (_key: string) => {}),
        checkpoint: vi.fn(() => gameState.toSaveData()),
        walkSpitzTo: vi.fn(async () => {}),
        episodeAcceptsInput: true,
        openPuzzle: vi.fn(async (_id: string) => false),
    };
    const level = scene as unknown as LevelScene;
    SpitzEpisode.stageIntro(level);
    return { episode: new SpitzEpisode(level), scene, frames, moves, sprites };
}

test('вступление начинается с клетки на полу; близнецов прогоняет игрок, пропуска нет', async () => {
    gameState.setFlag('CHAPEL_CAGED');
    const { episode, scene, sprites, moves } = makeEpisode();
    const settled = tower.spec.points.cage_settled;
    expect(sprites.get('cage_front')).toMatchObject({ y: settled.y });
    expect(sprites.get('cage_back')).toMatchObject({ y: settled.y });
    expect(sprites.get('ksyusha_caged')!.visible).toBe(true);
    expect(sprites.get('cage_reaction')!.visible).toBe(false);
    const completion = episode.run();
    try {
        await vi.waitFor(() => expect(episode.isInputBusy).toBe(false));
        expect(scene.checkpoint).toHaveBeenCalledOnce();
        expect(scene.dialog.mock.calls).toEqual([['chapel_cage_trap']]);
        expect(gameState.hasFlag('CHAPEL_CAGE_INTRO_SEEN')).toBe(true);
        // Сам по себе шпиц не гавкает: близнецы на месте, пока игрок их не прогонит.
        expect(scene.playSfx).not.toHaveBeenCalled();
        expect(episode.supportsHotspot('twins')).toBe(true);

        // Замок, пока близнецы висят на стопоре, не открывается.
        await episode.onClick({ x: 620, y: 800 });
        expect(scene.say).toHaveBeenCalledWith('ksyusha', 'chapel.cage.twins_first');
        expect(scene.openPuzzle).not.toHaveBeenCalled();

        bus.emit('spitz:bark');
        await vi.waitFor(() => expect(episode['state'].twinsGone).toBe(true));
        await vi.waitFor(() => expect(episode.isInputBusy).toBe(false));
        const twins = tower.spec.hotspots.find(h => h.id === 'twins')!;
        expect(scene.walkSpitzTo).toHaveBeenCalledWith(twins.approach);
        expect(scene.playSfx.mock.calls.filter(([key]) => key === 'sfx_spitz_bark')).toHaveLength(2);
        expect(scene.say).toHaveBeenCalledWith('tik', 'chapel.cage.tictac_taunt');
        expect(scene.say).toHaveBeenCalledWith('tak', 'chapel.cage.tictac_flee');
        expect(scene.add.circle).toHaveBeenCalledWith(sprites.get('stopper')!.x, sprites.get('stopper')!.y - 20, 42);
        expect(scene.dialog).toHaveBeenLastCalledWith('chapel_cage_lock');
        // Стопор от лая не сдвигается — его держит замок.
        expect(moves.map(move => move.name)).toEqual(['tak_cage', 'tak_cage', 'tik_cage', 'tik_cage']);
        expect(moves[2]).toMatchObject({ takVisible: false, ...tower.spec.points.cage_twins_run });
        expect(sprites.get('tik_cage')!.visible).toBe(false);
        expect(episode.supportsHotspot('twins')).toBe(false);
    } finally {
        episode.abort();
        await completion;
    }

    gameState.loadFrom(scene.checkpoint.mock.results[0].value);
    const reloaded = makeEpisode();
    const resumed = reloaded.episode.run();
    try {
        await vi.waitFor(() => expect(reloaded.episode.isInputBusy).toBe(false));
        expect(reloaded.scene.dialog).not.toHaveBeenCalled();
        expect(reloaded.episode['state'].twinsGone).toBe(false);   // после загрузки близнецов прогоняют заново
        expect(reloaded.scene.showSpitz).toHaveBeenCalledWith(tower.spec.points.spitz_spawn);
    } finally {
        reloaded.episode.abort();
        await resumed;
    }
});

test('прогнав близнецов, шпиц открывает пятнашки на замке внизу дверцы', async () => {
    gameState.setFlag('CHAPEL_CAGED');
    gameState.setFlag('CHAPEL_CAGE_INTRO_SEEN');
    const { episode, scene } = makeEpisode();
    const completion = episode.run();
    try {
        await vi.waitFor(() => expect(episode.isInputBusy).toBe(false));
        bus.emit('spitz:bark');
        await vi.waitFor(() => expect(episode['state'].twinsGone).toBe(true));
        await vi.waitFor(() => expect(episode.isInputBusy).toBe(false));
        expect(episode.supportsHotspot('cage_latch')).toBe(true);
        for (const id of ['twins', 'stopper']) expect(episode.supportsHotspot(id)).toBe(false);
        const latch = tower.spec.hotspots.find(h => h.id === 'cage_latch')!;
        await episode.onClick({ x: 620, y: 800 });   // внутри rect(490, 643, 267, 290)
        expect(scene.walkSpitzTo).toHaveBeenCalledWith(latch.approach);
        expect(scene.openPuzzle).toHaveBeenCalledWith('P-LOCK15');
        expect(episode['state'].free).toBe(false);   // замок закрыли несобранным — Ксюша ещё в клетке
    } finally {
        episode.abort();
        await completion;
    }
});
