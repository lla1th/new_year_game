import { afterEach, expect, test, vi } from 'vitest';
import { bus } from '../../src/events';
import { LevelScene } from '../../src/game/scenes/LevelScene';
import { registerCutscene } from '../../src/game/scenes/registry';
import type { LevelScript, Step } from '../../src/game/script/types';
import { gameState } from '../../src/state/gameState';

vi.mock('phaser', () => ({ Scene: class {} }));
vi.mock('../../src/game/scenes/OverlayScene', () => ({}));
vi.mock('../../src/game/debug', () => ({ isDebug: () => false }));

/*
 * Ролик при входе на экран идёт, пока шторка ещё закрыта: игрок не должен увидеть новую локацию до катсцены.
 */

const order: string[] = [];
registerCutscene('test_video', async () => { order.push('video'); }, { video: true });
registerCutscene('test_engine', async () => { order.push('engine'); });

registerCutscene('test_film', async () => { order.push('fade'); bus.emit('video:play', { id: 'x' }); order.push('film'); }, { video: true });

const resolveLevel = LevelScene.resolveLevel;
afterEach(() => {
    order.length = 0;
    LevelScene.resolveLevel = resolveLevel;
    gameState.reset();
});

function level (id: string, onEnter: Step[]): LevelScript {
    return { levelId: id, firstScreen: 'main', screens: { main: { map: 'inline:x', hotspots: [], onEnter } } } as unknown as LevelScript;
}

function startScene (levels: Record<string, LevelScript>) {
    LevelScene.resolveLevel = (id => levels[id]) as typeof LevelScene.resolveLevel;
    const scene = new LevelScene();
    Object.assign(scene, {
        input: { on: () => {} },
        events: { once: (event: string, fn: () => void) => { if (event === 'render') fn(); }, on: () => {}, off: () => {} },
        cameras: { main: { zoom: 1, resetFX: () => order.push('resetFX') } },
        time: { delayedCall: (_ms: number, fn: () => void) => fn() },
    });
    scene.init({});
    scene.create();
    let loaded = 0;
    Object.assign(scene, {
        curtain: async (_side: string, close: boolean) => { order.push(close ? 'close' : 'open'); },
        fade: async () => {},
        refreshVisuals: () => {},
        add: { text: () => { const t = { setOrigin: () => t, setDepth: () => t, setScrollFactor: () => t, setScale: () => t, setPosition: () => t, once: () => t, destroy: () => {} }; return t; } },
        loadLevel: async (script: LevelScript) => { order.push(`load:${script.levelId}`); scene['levelGeneration'] = ++loaded; },
    });
    return scene;
}

test('после ролика с переходом прежняя локация не мелькает', async () => {
    const scene = startScene({ HOME: level('HOME', []) });
    let render!: () => void;
    scene.events.once = vi.fn((event, fn) => {
        if (event === 'render') render = () => fn();
        return scene.events;
    });
    const off = bus.on('video:cover', ({ active }) => order.push(active ? 'hide' : 'show'));
    try {
        await scene.runScript([{ cutscene: 'test_film' }, { goto: { level: 'HOME' } }]);
        expect(order).not.toContain('show');
        render();
        expect(order).toEqual(['hide', 'fade', 'film', 'load:HOME', 'open', 'resetFX', 'show']);
    } finally { off(); }
});

test('после ролика без перехода игра открывается перед видимым действием и в конце скрипта', async () => {
    const scene = startScene({});
    const off = bus.on('video:cover', ({ active }) => order.push(active ? 'hide' : 'show'));
    try {
        await scene.runScript([{ cutscene: 'test_video' }, { cutscene: 'test_engine' }, { cutscene: 'test_video' }]);
        expect(order).toEqual(['hide', 'video', 'show', 'engine', 'hide', 'video', 'show']);
    } finally { off(); }
});

test('ролик при входе играет до того, как откроется шторка', async () => {
    const scene = startScene({ HOME: level('HOME', [{ cutscene: 'test_video' }, { wait: 1 }]) });
    await scene.runScript([{ goto: { level: 'HOME' } }]);
    expect(order).toEqual(['close', 'load:HOME', 'video', 'open', 'resetFX']);
});

test('ролик при входе и сразу переход дальше: промежуточный экран не открывается вовсе', async () => {
    const scene = startScene({
        HOME: level('HOME', [{ cutscene: 'test_video' }, { goto: { level: 'CHAPEL' } }]),
        CHAPEL: level('CHAPEL', []),
    });
    await scene.runScript([{ goto: { level: 'HOME' } }]);
    expect(order).toEqual(['close', 'load:HOME', 'video', 'load:CHAPEL', 'open', 'resetFX']);
});

test('катсцена на движке играет на открытом экране', async () => {
    const scene = startScene({ HOME: level('HOME', [{ cutscene: 'test_engine' }]) });
    await scene.runScript([{ goto: { level: 'HOME' } }]);
    expect(order).toEqual(['close', 'load:HOME', 'open', 'resetFX', 'engine']);
});

test('экран без катсцены открывается как раньше', async () => {
    const scene = startScene({ HOME: level('HOME', [{ setFlag: 'HOME_LEFT' }]) });
    await scene.runScript([{ goto: { level: 'HOME' } }]);
    expect(order).toEqual(['close', 'load:HOME', 'open', 'resetFX']);
});

test('музыка нового экрана не начинается перед роликом: ждёт, пока он пойдёт, или открытия шторки', async () => {
    const run = async (onEnter: Step[]) => {
        order.length = 0;
        const scene = startScene({ HOME: level('HOME', onEnter) });
        const update = () => { if (!scene['musicHeld']) order.push('music'); };
        const load = scene['loadLevel'] as unknown as (s: LevelScript) => Promise<void>;
        Object.assign(scene, { updateMusic: update, loadLevel: async (s: LevelScript) => { await load(s); update(); } });
        await scene.runScript([{ goto: { level: 'HOME' } }]);
        return order.filter(x => x !== 'resetFX');
    };
    expect(await run([{ cutscene: 'test_film' }])).toEqual(['close', 'load:HOME', 'fade', 'music', 'film', 'open']);
    expect(await run([{ wait: 1 }])).toEqual(['close', 'load:HOME', 'music', 'open']);
    expect(await run([])).toEqual(['close', 'load:HOME', 'music', 'open']);
});
