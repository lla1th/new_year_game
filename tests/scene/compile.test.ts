import { describe, expect, test } from 'vitest';
import { compileScreen } from '../../src/game/scene/compile';
import { defineScreen, sceneObject, rect } from '../../src/game/scene/define';

const base = {
  id: 'demo', district: 'SQUARE' as const, background: 'bg_demo', footsteps: 'snow' as const, music: 'mus_town',
  walkable: [rect(0, 0, 1920, 1080)], points: { spawn: [300, 900] as [number, number] },
};

function snowman() {
  return sceneObject({
    at: [716, 867], scale: 1.02,
    sprite: { texture: 'snowman_body', anim: 'snowman_sweep', ambient: 'ambient.snowman_sweep', canTurn: true },
    states: [{ when: 'FAIR_SNOWMAN_NOSE', at: [724, 866], flip: true, name: 'snowman_cork',
      sprite: { anim: 'snowman_cork_admire', speaker: 'snowman' } }],
    click: { size: [220, 240], offset: [14, 13] },
    approach: { at: [-181, 83], face: 'ur' },
    cursor: 'talk',
  });
}

describe('compileScreen', () => {
  test.each([0, -1, NaN, Infinity])('отклоняет некорректный масштаб %s вместо показа спрайта в полный размер', scale => {
    expect(() => compileScreen(defineScreen({
      ...base, objects: { crate: sceneObject({ at: [100, 800], sprite: { texture: 'box' }, scale }) },
    }))).toThrow(/crate.*масштаб/);
  });

  test('основания, действующие до флага (closedBlockers), переносятся в карту', () => {
    const { map } = compileScreen(defineScreen({
      ...base, blockersUntil: 'GATES_OPEN', closedBlockers: [rect(10, 20, 30, 40)], objects: {},
    }));
    expect(map.blockersUntil).toBe('GATES_OPEN');
    expect(map.closedBlockers).toEqual([[{ x: 10, y: 20 }, { x: 40, y: 20 }, { x: 40, y: 60 }, { x: 10, y: 60 }]]);
  });

  test('зона клика строится от подошв: size + offset', () => {
    const { map } = compileScreen(defineScreen({ ...base, objects: { snowman: snowman() } }));
    const h = map.hotspots.find(x => x.id === 'snowman')!;
    expect(h.shape).toEqual([{ x: 620, y: 640 }, { x: 840, y: 640 }, { x: 840, y: 880 }, { x: 620, y: 880 }]);
    expect(h.approach).toEqual({ x: 535, y: 950 });
    expect(h.facing).toBe('ur');
    expect(h.cursor).toBe('talk');
  });

  test('курсор по умолчанию: eye, у выхода — exit', () => {
    const { map } = compileScreen(defineScreen({ ...base, objects: {
      tree: sceneObject({ at: [100, 200], click: { size: [10, 10] }, approach: { at: [0, 5], face: 'ur' } }),
      door: sceneObject({ at: [300, 400], click: { size: [10, 10] }, approach: { at: [0, 5], face: 'ul' },
        exit: { to: { district: 'CHAPEL' }, side: 'left' } }),
    } }));
    expect(map.hotspots.map(h => [h.id, h.cursor])).toEqual([['tree', 'eye'], ['door', 'exit']]);
  });

  test('состояние с другим спрайтом даёт два SpriteDef: база скрывается флагом', () => {
    const { map } = compileScreen(defineScreen({ ...base, objects: { snowman: snowman() } }));
    expect(map.sprites).toHaveLength(2);
    const [a, b] = map.sprites;
    expect(a).toMatchObject({ name: 'snowman', texture: 'snowman_body', pos: { x: 716, y: 867 }, depthY: 867, scale: 1.02,
      anim: 'snowman_sweep', canTurn: true, hideIf: 'FAIR_SNOWMAN_NOSE' });
    expect(b).toMatchObject({ name: 'snowman_cork', texture: 'snowman_body', pos: { x: 724, y: 866 }, depthY: 866,
      scale: 1.02, flip: true, anim: 'snowman_cork_admire', speaker: 'snowman', canTurn: true, showIf: 'FAIR_SNOWMAN_NOSE' });
  });

  test('visible:false: флаг → hideIf, предмет → hideIfItem, not → showIf', () => {
    const { map } = compileScreen(defineScreen({ ...base, objects: {
      bench_cork: sceneObject({ at: [233, 746], sprite: { texture: 'prop_champagne_cork' }, scale: 0.3, states: [
        { when: 'FAIR_SNOWMAN_NOSE', visible: false }, { when: { hasItem: 'ITEM_CORK' }, visible: false }] }),
      tree_star: sceneObject({ at: [2017, 111], sprite: { texture: 'prop_tree_star_lit' }, states: [
        { when: { not: 'SQUARE_STAR_LIT' }, visible: false }, { when: 'MIDNIGHT', visible: false }] }),
    } }));
    expect(map.sprites[0]).toMatchObject({ name: 'bench_cork', hideIf: 'FAIR_SNOWMAN_NOSE', hideIfItem: 'ITEM_CORK' });
    expect(map.sprites[1]).toMatchObject({ name: 'tree_star', showIf: 'SQUARE_STAR_LIT', hideIf: 'MIDNIGHT' });
  });

  test('функция в when состояния спрайта — понятная ошибка с именем объекта', () => {
    const def = defineScreen({ ...base, objects: { crow: sceneObject({ at: [1, 2], sprite: { texture: 't' },
      states: [{ when: () => true, visible: false }] }) } });
    expect(() => compileScreen(def)).toThrow(/crow.*функци/s);
  });

  test('arrivals → spawn_from_* / spitz_from_*', () => {
    const { map } = compileScreen(defineScreen({ ...base,
      arrivals: { street: { ksyusha: [110, 895], spitz: [184, 916] } }, objects: {} }));
    expect(map.points.spawn).toEqual({ x: 300, y: 900 });
    expect(map.points.spawn_from_street).toEqual({ x: 110, y: 895 });
    expect(map.points.spitz_from_street).toEqual({ x: 184, y: 916 });
  });

  test('click.shape: относительно at, absolute — как есть', () => {
    const { map } = compileScreen(defineScreen({ ...base, objects: {
      a: sceneObject({ at: [100, 100], click: { shape: [[0, -10], [10, -10], [10, 0]] }, approach: { at: [0, 0], face: 'dr' } }),
      b: sceneObject({ at: [100, 100], click: { shape: [[20, 30], [40, 30], [40, 60]], absolute: true }, approach: { at: [0, 0], face: 'dr' } }),
    } }));
    expect(map.hotspots[0].shape).toEqual([{ x: 100, y: 90 }, { x: 110, y: 90 }, { x: 110, y: 100 }]);
    expect(map.hotspots[1].shape).toEqual([{ x: 20, y: 30 }, { x: 40, y: 30 }, { x: 40, y: 60 }]);
  });

  test('depthY по умолчанию — at.y; frozen, route, depthScale, backgroundIf, ширина', () => {
    const { map } = compileScreen(defineScreen({ ...base, width: 3840, backgroundIf: { flag: 'MIDNIGHT', key: 'bg_x' },
      depthScale: { stops: [[850, 0.93], [600, 0.44]] },
      objects: { sveta: sceneObject({ at: [5, 7], depthY: 9, sprite: { texture: 'sveta', route: ['a', 'b'] },
        frozen: { until: 'SVETA_THAWED', thawed: 'sveta_t' } }) } }));
    expect(map.widthPx).toBe(3840);
    expect(map.backgroundIf).toEqual({ flag: 'MIDNIGHT', key: 'bg_x' });
    expect(map.depthScale!.stops).toEqual([{ y: 600, scale: 0.44 }, { y: 850, scale: 0.93 }]);
    expect(map.sprites[0]).toMatchObject({ depthY: 9, route: ['a', 'b'], frozenUntil: 'SVETA_THAWED', thawedTexture: 'sveta_t' });
  });
});
