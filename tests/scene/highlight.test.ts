import { describe, expect, test } from 'vitest';
import { ActiveHighlights, resolveHighlight } from '../../src/game/scene/highlight';
import { compileScreen } from '../../src/game/scene/compile';
import { defineScreen, sceneObject, rect } from '../../src/game/scene/define';
import { GameStateModel } from '../../src/state/GameStateModel';
import { backgroundContour } from '../../src/game/scenes/interactionContours';
import squareScreen from '../../src/scenes/square/square';
import type { ResolvedObject } from '../../src/game/scene/highlight';

const base = { name: 'x', at: { x: 10, y: 20 }, spriteNames: [] as string[], withNames: [] as string[], hasExit: false, clickShape: undefined };
const obj = (o: Partial<ResolvedObject>): ResolvedObject => ({ ...base, ...o });

describe('resolveHighlight', () => {
  const st = new GameStateModel();
  test('умолчания: со спрайтом — glow, без спрайта — контур по клику, выход — exit', () => {
    expect(resolveHighlight(obj({ spriteNames: ['s'] }), 'hover', st)).toBe('glow');
    expect(resolveHighlight(obj({}), 'hint', st)).toEqual({ contour: 'click' });
    expect(resolveHighlight(obj({ hasExit: true }), 'tap', st)).toBe('exit');
  });
  test('явный режим триггера и общий mode переопределяют умолчание', () => {
    const o = obj({ spriteNames: ['s'], highlight: { hint: { arrow: [0, -10], dir: 'down' }, mode: 'none' } });
    expect(resolveHighlight(o, 'hint', st)).toEqual({ arrow: [0, -10], dir: 'down' });
    expect(resolveHighlight(o, 'hover', st)).toBe('none');
  });
  test('when ложно — подсветки нет вовсе; явное none отключает', () => {
    const o = obj({ spriteNames: ['s'], highlight: { when: 'MIDNIGHT' } });
    expect(resolveHighlight(o, 'hover', st)).toBe('none');
    st.setFlag('MIDNIGHT');
    expect(resolveHighlight(o, 'hover', st)).toBe('glow');
    expect(resolveHighlight(obj({ highlight: { hover: 'none' } }), 'hover', st)).toBe('none');
  });
});

describe('ActiveHighlights', () => {
  test('держит подсветку, пока не снята или не появился флаг until', () => {
    const a = new ActiveHighlights();
    const flags = new Set<string>();
    const has = (f: string) => flags.has(f);
    a.add('bench_cork', 'glow', 'FAIR_SNOWMAN_NOSE');
    a.add('door', { contour: 'click' });
    expect(a.active(has).map(([n]) => n)).toEqual(['bench_cork', 'door']);
    flags.add('FAIR_SNOWMAN_NOSE');
    expect(a.active(has).map(([n]) => n)).toEqual(['door']);
    a.remove('door');
    expect(a.active(has)).toEqual([]);
    a.add('x', 'glow'); a.clear();
    expect(a.active(has)).toEqual([]);
  });
});

describe('compileScreen: объекты для подсветки', () => {
  const { script } = compileScreen(defineScreen({
    id: 'demo', district: 'SQUARE', background: 'bg', footsteps: 'snow', music: 'm',
    walkable: [rect(0, 0, 1920, 1080)], points: { spawn: [300, 900] },
    objects: {
      cage_back: sceneObject({ at: [1, 1], sprite: { texture: 'cb' } }),
      cage_front: sceneObject({ at: [1, 1], sprite: { texture: 'cf' } }),
      cage: sceneObject({ at: [5, 6], click: { size: [10, 10] }, approach: { at: [0, 1], face: 'ur' },
        highlight: { with: ['cage_back', 'cage_front'] } }),
      snowman: sceneObject({ at: [100, 200], sprite: { texture: 'b' }, states: [{ when: 'MIDNIGHT', name: 'snowman_cork', flip: true }],
        click: { size: [20, 40] }, approach: { at: [0, 1], face: 'ur' } }),
      door: sceneObject({ at: [300, 400], click: { size: [10, 10] }, approach: { at: [0, 1], face: 'ur' },
        exit: { to: { district: 'CHAPEL' }, side: 'left' } }),
    },
  }));
  test('имена спрайтов (с вариантами состояний) и with', () => {
    expect(script.objects!.snowman.spriteNames).toEqual(['snowman', 'snowman_cork']);
    expect(script.objects!.cage.withNames).toEqual(['cage_back', 'cage_front']);
    expect(script.objects!.door.hasExit).toBe(true);
  });
  test('подошвы и многоугольник клика', () => {
    expect(script.objects!.snowman.at).toEqual({ x: 100, y: 200 });
    expect(script.objects!.snowman.clickShape).toEqual([{ x: 90, y: 160 }, { x: 110, y: 160 }, { x: 110, y: 200 }, { x: 90, y: 200 }]);
    expect(script.objects!.cage_back.clickShape).toBeUndefined();
  });
});

describe('площадь: контуры переехали в объекты', () => {
  test.each(['tree', 'bench', 'to_chapel', 'to_factory'])('контур %s совпадает с interactionContours', name => {
    const { script } = compileScreen(squareScreen);
    const want = backgroundContour('bg_square', name, 4320)!;
    expect(want).toBeDefined();
    const mode = script.objects![name].highlight?.mode;
    expect(mode).toEqual({ contour: want.map(p => [p.x, p.y]) });
  });
});
