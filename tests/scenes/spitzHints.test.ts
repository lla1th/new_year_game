import { afterEach, expect, test, vi } from 'vitest';
import { bus } from '../../src/events';
import { LevelScene } from '../../src/game/scenes/LevelScene';
import { HintSystem } from '../../src/game/systems/HintSystem';
import { gameState } from '../../src/state/gameState';
import { DialogQueue } from '../../src/ui/dialogQueue';

vi.mock('phaser', () => ({ Scene: class {} }));
vi.mock('../../src/game/scenes/OverlayScene', () => ({}));
vi.mock('../../src/game/debug', () => ({ isDebug: () => false }));

const cleanup: (() => void)[] = [];
afterEach(() => {
    for (const off of cleanup.splice(0)) off();
    gameState.reset();
});

function startScene () {
    const scene = new LevelScene();
    Object.assign(scene, { input: { on: () => {} }, events: { once: () => {} } });
    scene.init({});
    scene.create();
    cleanup.push(() => {
        for (const off of scene['offBus']) off();
    });
    gameState.setFlag('HOME_SPITZ_FREED');
    scene.hints = new HintSystem([{ flag: 'HOME_NOTEBOOK_GOT', hintKeys: ['hint.1', 'hint.2', 'hint.3'] }], () => false);
    const queue = new DialogQueue();
    cleanup.push(bus.on('say', request => queue.enqueue({
        lines: [{ speaker: request.speaker, key: request.textKey }],
        onDone: request.onDone,
    })));
    return { scene, queue };
}

test('one hint stays on screen per request, including repeated clicks while it is open', async () => {
    const { scene, queue } = startScene();
    bus.emit('hint:request');
    bus.emit('hint:request');
    expect(queue.line).toMatchObject({ speaker: 'spitz', key: 'hint.1' });
    expect(queue.jobs).toHaveLength(0);

    queue.advance();
    await vi.waitFor(() => expect(scene.isBusy).toBe(false));
    bus.emit('hint:request');
    expect(queue.line?.key).toBe('hint.2');
    queue.advance();
});

test('a queued Spitz line keeps input locked until that line is dismissed', async () => {
    const { scene, queue } = startScene();
    const first = scene.say('ksyusha', 'first');
    const second = scene.say('spitz', 'second');
    queue.advance();
    await first;

    expect(queue.line?.key).toBe('second');
    expect(scene.isBusy).toBe(true);
    bus.emit('hint:request');
    expect(queue.jobs).toHaveLength(0);
    queue.advance();
    await second;
    expect(scene.isBusy).toBe(false);
});

test('asking in the talk menu consumes one hint and keeps the script locked through its reply', async () => {
    const { scene, queue } = startScene();
    const conversation = scene.runScript([{ openTalk: 'spitz' }]);

    bus.emit('talk:close', { hint: true });
    bus.emit('talk:close', { hint: true });
    await vi.waitFor(() => expect(queue.line?.key).toBe('hint.1'));
    expect(queue.jobs).toHaveLength(0);
    expect(scene.isBusy).toBe(true);

    queue.advance();
    await conversation;
    expect(scene.isBusy).toBe(false);
    bus.emit('hint:request');
    expect(queue.line?.key).toBe('hint.2');
    queue.advance();
});
