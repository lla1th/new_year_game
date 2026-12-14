import { afterEach, expect, test, vi } from 'vitest';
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
        input: { on: () => {} }, events: { once: () => {} },
        cameras: { main: { resetFX: () => order.push('resetFX') } },
        time: { delayedCall: (_ms: number, fn: () => void) => fn() },
    });
    scene.init({});
    scene.create();
    let loaded = 0;
    Object.assign(scene, {
        curtain: async (_side: string, close: boolean) => { order.push(close ? 'close' : 'open'); },
        fade: async () => {},
        refreshVisuals: () => {},
        add: { text: () => { const t = { setOrigin: () => t, setDepth: () => t, setScrollFactor: () => t, destroy: () => {} }; return t; } },
        loadLevel: async (script: LevelScript) => { order.push(`load:${script.levelId}`); scene['levelGeneration'] = ++loaded; },
    });
    return scene;
}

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
