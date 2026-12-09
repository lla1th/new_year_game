import { describe, expect, test } from 'vitest';
import { cloneDef, dragHandle, fieldPath, listHandles, scaleEdit, setPath, type Has } from '../../src/editor/model';
import { defineScreen, sceneObject } from '../../src/game/scene/define';
import { compileScreen } from '../../src/game/scene/compile';

const mk = () => defineScreen({
  id: 'demo', district: 'SQUARE', background: 'bg', footsteps: 'snow', music: 'm',
  walkable: [[[0, 0], [100, 0], [100, 100], [0, 100]]], blockers: [[[1, 1], [5, 1], [5, 5]]],
  points: { spawn: [30, 40] }, arrivals: { street: { ksyusha: [1, 2], spitz: [3, 4] } },
  objects: {
    snowman: sceneObject({
      at: [716, 867], scale: 1.02, sprite: { texture: 'b' },
      states: [{ when: 'FAIR_SNOWMAN_NOSE', at: [724, 866], flip: true, name: 'cork' }],
      click: { size: [220, 240], offset: [14, 13] }, approach: { at: [-181, 83], face: 'ur' },
    }),
    door: sceneObject({ at: [100, 200], click: { shape: [[0, -10], [10, -10], [10, 0]] }, approach: { at: [0, 5], face: 'ur' },
      blocker: { size: [20, 10] } }),
    wall: sceneObject({ at: [0, 0], click: { shape: [[20, 30], [40, 30], [40, 60]], absolute: true }, approach: { at: [0, 1], face: 'ur' } }),
  },
});
const none: Has = () => false;
const edit = (def: ReturnType<typeof mk>, id: string, x: number, y: number, has = none) => {
  const h = listHandles(def, has).find(x2 => x2.id === id)!;
  expect(h, id).toBeDefined();
  return dragHandle(def, h, x, y, has);
};

describe('редактор: хэндлы и правки', () => {
  test('подошвы объекта: правка пишется в базу, пока состояние не активно', () => {
    expect(edit(mk(), 'obj:snowman:at', 720.4, 870.6)).toEqual([{ path: ['objects', 'snowman', 'at'], value: [720, 871] }]);
  });

  test('при активном состоянии с `at` правка идёт в состояние, а хэндл стоит там, где подошвы состояния', () => {
    const d = mk();
    const has = (f: string) => f === 'FAIR_SNOWMAN_NOSE';
    expect(fieldPath(d, 'snowman', 'at', has)).toEqual(['objects', 'snowman', 'states', 0, 'at']);
    expect(fieldPath(d, 'snowman', 'scale', has)).toEqual(['objects', 'snowman', 'scale']);
    const h = listHandles(d, has).find(x => x.id === 'obj:snowman:at')!;
    expect([h.x, h.y]).toEqual([724, 866]);
    expect(edit(d, 'obj:snowman:at', 730, 870, has)).toEqual([{ path: ['objects', 'snowman', 'states', 0, 'at'], value: [730, 870] }]);
  });

  test('коробка клика: углы меняют size и offset, противоположный угол неподвижен', () => {
    const d = mk();
    // исходная коробка: (620,640)–(840,880)
    expect(edit(d, 'obj:snowman:click:tl', 600, 620)).toEqual([
      { path: ['objects', 'snowman', 'click', 'size'], value: [240, 260] },
      { path: ['objects', 'snowman', 'click', 'offset'], value: [4, 13] },
    ]);
    expect(edit(d, 'obj:snowman:click:br', 860, 900)).toEqual([
      { path: ['objects', 'snowman', 'click', 'size'], value: [240, 260] },
      { path: ['objects', 'snowman', 'click', 'offset'], value: [24, 33] },
    ]);
  });

  test('после применения правок углы коробки остаются там, куда их поставили (через compileScreen)', () => {
    const d = mk();
    for (const e of edit(d, 'obj:snowman:click:tl', 600, 620)) setPath(d, e.path, e.value);
    const shape = compileScreen(d).map.hotspots.find(h => h.id === 'snowman')!.shape;
    expect(shape[0]).toEqual({ x: 600, y: 620 });
    expect(shape[2]).toEqual({ x: 840, y: 880 });
  });

  test('минимальный размер коробки', () => {
    const e = edit(mk(), 'obj:snowman:click:tl', 839, 879);
    expect(e[0].value).toEqual([4, 4]);
  });

  test('подход: смещение от подошв', () => {
    expect(edit(mk(), 'obj:snowman:approach', 540, 950)).toEqual([{ path: ['objects', 'snowman', 'approach', 'at'], value: [-176, 83] }]);
  });

  test('многоугольник клика: относительный и absolute', () => {
    expect(edit(mk(), 'obj:door:click:v:2', 112, 203)).toEqual([{ path: ['objects', 'door', 'click', 'shape'], value: [[0, -10], [10, -10], [12, 3]] }]);
    expect(edit(mk(), 'obj:wall:click:v:0', 25, 35)).toEqual([{ path: ['objects', 'wall', 'click', 'shape'], value: [[25, 35], [40, 30], [40, 60]] }]);
  });

  test('основание объекта', () => {
    const e = edit(mk(), 'obj:door:blocker:tl', 85, 190);
    expect(e.map(x => x.path.join('.'))).toEqual(['objects.door.blocker.size', 'objects.door.blocker.offset']);
  });

  test('вершины walkable и blockers, точки и прибытия', () => {
    const d = mk();
    expect(edit(d, 'walk:0:1', 120, 5)).toEqual([{ path: ['walkable', 0], value: [[0, 0], [120, 5], [100, 100], [0, 100]] }]);
    expect(edit(d, 'blk:0:2', 9, 9)).toEqual([{ path: ['blockers', 0], value: [[1, 1], [5, 1], [9, 9]] }]);
    expect(edit(d, 'pt:spawn', 31.2, 40.7)).toEqual([{ path: ['points', 'spawn'], value: [31, 41] }]);
    expect(edit(d, 'arr:street:spitz', 7, 8)).toEqual([{ path: ['arrivals', 'street', 'spitz'], value: [7, 8] }]);
  });

  test('колесо: масштаб до двух знаков, из эффективного значения', () => {
    expect(scaleEdit(mk(), 'snowman', 1.05, none)).toEqual({ path: ['objects', 'snowman', 'scale'], value: 1.07 });
    expect(scaleEdit(mk(), 'door', 1.1, none)).toEqual({ path: ['objects', 'door', 'scale'], value: 1.1 });
  });

  test('cloneDef копирует данные и оставляет функции', () => {
    const fn = async () => {};
    const d = defineScreen({ ...mk(), onEnter: fn });
    const c = cloneDef(d);
    c.objects.snowman.at[0] = 1;
    expect(d.objects.snowman.at[0]).toBe(716);
    expect(c.onEnter).toBe(fn);
  });

  test('setPath ставит значение по пути, создавая поле на конце', () => {
    const d = mk();
    setPath(d, ['objects', 'door', 'scale'], 0.5);
    setPath(d, ['objects', 'door', 'click', 'shape'], [[1, 1]]);
    expect(d.objects.door.scale).toBe(0.5);
    expect(d.objects.door.click).toEqual({ shape: [[1, 1]] });
  });
});
