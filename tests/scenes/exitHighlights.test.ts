import { afterEach, expect, test, vi } from 'vitest';
import type { HotspotDef } from '../../src/game/map/parseTiledMap';
import { LevelScene } from '../../src/game/scenes/LevelScene';
import { ScriptRunner } from '../../src/game/script/ScriptRunner';
import type { Step } from '../../src/game/script/types';
import { gameState } from '../../src/state/gameState';

vi.mock('phaser', () => ({ Scene: class {} }));
vi.mock('../../src/game/scenes/OverlayScene', () => ({}));
vi.mock('../../src/game/debug', () => ({ isDebug: () => false }));

afterEach(() => gameState.reset());

const door: HotspotDef = {
    id: 'to_station', cursor: 'exit', facing: 'dr', approach: { x: 700, y: 460 },
    shape: [{ x: 660, y: 360 }, { x: 740, y: 360 }, { x: 740, y: 440 }, { x: 660, y: 440 }],
};

function setup(onUse: Step[], playerX: number) {
    const scene = new LevelScene();
    const points: { x: number; y: number }[] = [];
    const addPoint = (x: number, y: number) => points.push({ x, y });
    const graphics = {
        clear: vi.fn(), beginPath: vi.fn(), closePath: vi.fn(), lineStyle: vi.fn(),
        fillStyle: vi.fn(), fillPath: vi.fn(), strokePath: vi.fn(), moveTo: addPoint, lineTo: addPoint,
    };
    Object.assign(scene, {
        pos: { x: playerX, y: 460 },
        time: { now: 0 },
        highlightUntil: 100,
        outlineGfx: graphics,
        bgImage: { texture: { key: 'bg_factory_hall' } },
        map: { hotspots: [door], points: { marker_to_station: { x: 700, y: 400 } }, widthPx: 1920 },
        screen: { hotspots: [{ hotspot: door.id, onUse }] },
        runner: new ScriptRunner(scene['makeContext']()),
    });
    return { scene, graphics, points };
}

test.each([
    { playerX: 500, cursor: 'exit', side: -1 },
    { playerX: 900, cursor: 'exit-left', side: 1 },
])('an available exit shows a hand aimed from the same side as $cursor', ({ playerX, cursor, side }) => {
    const { scene, graphics, points } = setup([{ goto: { level: 'STATION' } }], playerX);

    expect(scene['cursorFor'](door)).toBe(cursor);
    scene['drawOutlines']();
    expect(graphics.fillPath).toHaveBeenCalledTimes(1);
    expect(points[0]).toEqual({ x: 700, y: 400 });
    expect(points.some(point => (point.x - 700) * side > 25)).toBe(true);
});

test('a locked exit keeps the inspect cursor and the existing contour until it opens', () => {
    const { scene, graphics } = setup([
        { ifFlag: 'FACTORY_DONE', then: [{ goto: { level: 'STATION' } }] },
    ], 500);

    expect(scene['cursorFor'](door)).toBe('eye');
    scene['drawOutlines']();
    expect(graphics.fillPath).not.toHaveBeenCalled();
    expect(graphics.strokePath).toHaveBeenCalledTimes(2);

    gameState.setFlag('FACTORY_DONE');
    expect(scene['cursorFor'](door)).toBe('exit');
    scene['drawOutlines']();
    expect(graphics.fillPath).toHaveBeenCalledTimes(1);
});

test('a location without an artwork contour uses a hand with its tip on the marker', () => {
    const { scene, graphics, points } = setup([], 500);
    Object.assign(scene, { bgImage: null });

    scene['drawOutlines']();
    expect(graphics.fillPath).toHaveBeenCalledTimes(1);
    expect(points[0]).toEqual({ x: 700, y: 400 });
    expect(Math.max(...points.map(point => point.y))).toBe(400);
});
