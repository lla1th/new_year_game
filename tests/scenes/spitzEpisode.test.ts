import { afterEach, expect, test, vi } from 'vitest';
import { SpitzEpisode } from '../../src/game/scenes/SpitzEpisode';
import type { LevelScene } from '../../src/game/scenes/LevelScene';
import { gameState } from '../../src/state/gameState';
import { CAGE_START } from '../../src/puzzles/logic/cage';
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
        setDepth: () => line, clear: () => line, lineStyle: () => line,
        lineBetween: () => line, destroy: () => {},
    };
    const scene = {
        map: tower.spec,
        getSprite: (name: string) => sprites.get(name),
        add: { graphics: () => line },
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
    };
    const level = scene as unknown as LevelScene;
    SpitzEpisode.stageIntro(level);
    return { episode: new SpitzEpisode(level), scene, frames, moves, sprites };
}

test('вступление начинается с клетки уже на полу: падение показал ролик', async () => {
    gameState.setFlag('CHAPEL_CAGED');
    const { episode, scene, frames, sprites } = makeEpisode();
    const settled = tower.spec.points.cage_settled;
    expect(sprites.get('cage_front')).toMatchObject({ y: settled.y });
    expect(sprites.get('cage_back')).toMatchObject({ y: settled.y });
    expect(sprites.get('ksyusha_caged')!.visible).toBe(true);
    expect(sprites.get('cage_reaction')!.visible).toBe(false);
    const completion = episode.run();
    try {
        await vi.waitFor(() => expect(scene.checkpoint).toHaveBeenCalledOnce());
        expect(frames).toEqual([]);
        expect(scene.playSfx).not.toHaveBeenCalled();
        expect(scene.dialog.mock.calls).toEqual([['chapel_cage_trap']]);
        expect(gameState.hasFlag('CHAPEL_CAGE_INTRO_SEEN')).toBe(true);
    } finally {
        episode.abort();
        await completion;
    }

    gameState.loadFrom(scene.checkpoint.mock.results[0].value);
    const reloaded = makeEpisode();
    const resumed = reloaded.episode.run();
    try {
        expect(reloaded.episode.isInputBusy).toBe(false);
        expect(reloaded.frames).toEqual([]);
        expect(reloaded.scene.dialog).not.toHaveBeenCalled();
        expect(reloaded.scene.showSpitz).toHaveBeenCalledWith(tower.spec.points.spitz_spawn);
        expect(reloaded.episode['state']).toEqual(CAGE_START);
    } finally {
        reloaded.episode.abort();
        await resumed;
    }
});

test('после лая стопор остаётся в петле, а Так уходит раньше Тика', async () => {
    gameState.setFlag('CHAPEL_CAGED');
    gameState.setFlag('CHAPEL_CAGE_INTRO_SEEN');
    const { episode, moves, sprites } = makeEpisode();
    const completion = episode.run();
    try {
        episode['state'] = { ...CAGE_START, sniffed: true, boxMoved: true, onTop: true };
        await episode.onClick({ x: 650, y: 596 });
        expect(moves.map(move => move.name)).toEqual(['stopper', 'tak_cage', 'tak_cage', 'tik_cage', 'tik_cage']);
        expect(moves[1]).toMatchObject({ tikVisible: true, ...tower.spec.points.cage_twins_run });
        expect(moves[3]).toMatchObject({ takVisible: false, ...tower.spec.points.cage_twins_run });
        expect(sprites.get('stopper')).toMatchObject({ visible: true, ...tower.spec.points.cage_stopper_released });
        expect(episode.supportsHotspot('stopper')).toBe(true);
        expect(episode.supportsHotspot('twins')).toBe(false);
    } finally {
        episode.abort();
        await completion;
    }
});
