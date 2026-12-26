import { resolve } from 'node:path';
import { describe, expect, test } from 'vitest';
import { applyEdits, EditError, resolveScreenFile } from '../../tools/editor/applyEdits';

const SRC = `import { defineScreen, sceneObject } from '../../game/scene';

// Экран-фикстура: комментарии и висячие запятые должны пережить правку.
export default defineScreen({
  id: 'demo', // идентификатор
  objects: {
    snowman: sceneObject({
      at: [716, 867],   // подошвы
      scale: 1.02,
      states: [
        { when: 'F', at: [724, 866], flip: true },
      ],
      click: { size: [220, 240], },
    }),
    door: sceneObject({ at: [143, 805], name: "dver" }),
    tricky: sceneObject({ at: [BASE_X + 1, 2], shape: rect(1, 2, 3, 4) }),
  },
});
`;

const diffOnly = (before: string, after: string, oldPart: string, newPart: string) =>
  expect(after).toBe(before.replace(oldPart, newPart));

describe('applyEdits', () => {
  test('правка массива меняет только его текст', () => {
    const out = applyEdits(SRC, [{ path: ['objects', 'snowman', 'at'], value: [724, 866] }]);
    diffOnly(SRC, out, 'at: [716, 867],   // подошвы', 'at: [724, 866],   // подошвы');
  });

  test('правка через состояние и по индексу элемента', () => {
    const out = applyEdits(SRC, [
      { path: ['objects', 'snowman', 'states', 0, 'at'], value: [730, 870] },
      { path: ['objects', 'snowman', 'click', 'size', 0], value: 300 },
    ]);
    expect(out).toContain("{ when: 'F', at: [730, 870], flip: true }");
    expect(out).toContain('click: { size: [300, 240], }');
  });

  test('булево и строка; кавычки строки сохраняются', () => {
    const out = applyEdits(SRC, [
      { path: ['objects', 'snowman', 'states', 0, 'flip'], value: false },
      { path: ['objects', 'door', 'name'], value: 'dveri' },
    ]);
    expect(out).toContain("flip: false }");
    expect(out).toContain('name: "dveri"');
  });

  test('числа: целые пиксели, scale — до двух знаков', () => {
    const out = applyEdits(SRC, [
      { path: ['objects', 'snowman', 'scale'], value: 1.0349 },
      { path: ['objects', 'snowman', 'at'], value: [716.6, 867.4] },
    ]);
    expect(out).toContain('scale: 1.03,');
    expect(out).toContain('at: [717, 867],');
  });

  test('отсутствующее поле добавляется в конец объекта, остальное не меняется', () => {
    const out = applyEdits(SRC, [{ path: ['objects', 'door', 'scale'], value: 0.5 }]);
    diffOnly(SRC, out, 'sceneObject({ at: [143, 805], name: "dver" })', 'sceneObject({ at: [143, 805], name: "dver", scale: 0.5 })');
  });

  test('поле добавляется в многострочный объект с отступом соседей', () => {
    const out = applyEdits(SRC, [{ path: ['objects', 'snowman', 'flip'], value: true }]);
    expect(out).toContain("      click: { size: [220, 240], },\n      flip: true");
  });

  test('CRLF сохраняется', () => {
    const crlf = SRC.replace(/\n/g, '\r\n');
    const out = applyEdits(crlf, [
      { path: ['objects', 'snowman', 'at'], value: [1, 2] },
      { path: ['objects', 'snowman', 'flip'], value: true },
    ]);
    expect(out.replace(/\r\n/g, '\n').includes('\r')).toBe(false);
    expect(out).toContain('at: [1, 2],   // подошвы\r\n');
    expect(out).toContain('click: { size: [220, 240], },\r\n      flip: true');
  });

  test('не-литерал отклоняется понятной ошибкой, исходник не меняется', () => {
    for (const path of [['objects', 'tricky', 'at'], ['objects', 'tricky', 'shape']]) {
      try {
        applyEdits(SRC, [{ path, value: [1, 2] }]);
        throw new Error('должно было упасть');
      } catch (e) {
        expect(e).toBeInstanceOf(EditError);
        expect((e as EditError).code).toBe('NOT_LITERAL');
        expect((e as EditError).message).toMatch(/objects\.tricky/);
      }
    }
  });

  test('устаревший путь — NOT_FOUND', () => {
    for (const path of [['objects', 'ghost', 'at'], ['objects', 'snowman', 'states', 5, 'at'], ['objects', 'snowman', 'nope', 'x']]) {
      expect(() => applyEdits(SRC, [{ path, value: 1 }])).toThrowError(expect.objectContaining({ code: 'NOT_FOUND' }));
    }
  });

  test('нет defineScreen — NOT_FOUND; битый файл — SYNTAX', () => {
    expect(() => applyEdits('export const x = 1;', [{ path: ['a'], value: 1 }])).toThrowError(expect.objectContaining({ code: 'NOT_FOUND' }));
    expect(() => applyEdits('export default defineScreen({ a: [1, 2 })', [{ path: ['a'], value: [1] }]))
      .toThrowError(expect.objectContaining({ code: 'SYNTAX' }));
  });

  test('значение не-число в числовом слоте и бесконечность отклоняются', () => {
    expect(() => applyEdits(SRC, [{ path: ['objects', 'snowman', 'at'], value: [Infinity, 1] }])).toThrowError(expect.objectContaining({ code: 'BAD_VALUE' }));
  });

  test('массив массивов (вершины многоугольника)', () => {
    const src = 'export default defineScreen({ walkable: [[[0, 0], [10, 0], [10, 10]]] });';
    const out = applyEdits(src, [{ path: ['walkable', 0], value: [[1, 1], [20, 1], [20, 20]] }]);
    expect(out).toBe('export default defineScreen({ walkable: [[[1, 1], [20, 1], [20, 20]]] });');
  });
});

describe('resolveScreenFile', () => {
  const root = '/proj';
  test('разрешает только .ts внутри src/scenes', () => {
    expect(resolveScreenFile('src/scenes/square/square.ts', root)).toBe(resolve(root, 'src/scenes/square/square.ts'));
    for (const bad of ['../package.json', 'src/game/x.ts', 'src/scenes/../game/x.ts', '/etc/passwd', 'src/scenes/a.json', 'src/scenes']) {
      expect(() => resolveScreenFile(bad, root), bad).toThrowError(expect.objectContaining({ code: 'FORBIDDEN_PATH' }));
    }
  });
});

describe('реальный файл площади', () => {
  test('правка подошв Снеговика и состояния меняет только числа', async () => {
    const { readFileSync } = await import('node:fs');
    const src = readFileSync(new URL('../../src/scenes/square/square.ts', import.meta.url), 'utf8');
    const out = applyEdits(src, [
      { path: ['objects', 'snowman', 'at'], value: [720, 870] },
      { path: ['objects', 'snowman', 'states', 0, 'at'], value: [730, 871] },
      { path: ['objects', 'snowman', 'click', 'offset'], value: [15, 13] },
    ]);
    const a = src.split('\n'), b = out.split('\n');
    expect(b.length).toBe(a.length);
    const changed = a.map((l, i) => [l, b[i]]).filter(([x, y]) => x !== y);
    expect(changed).toHaveLength(3);
    expect(changed.map(([, y]) => y.trim())).toEqual([
      'at: [720, 870], scale: 1.02,',
      "when: 'FAIR_SNOWMAN_NOSE', at: [730, 871], flip: true, name: 'snowman_cork',",
      'click: { size: [220, 310], offset: [15, 13] }, approach: { at: [236, 68], face: \'ur\' }, cursor: \'talk\',',
    ]);
  });

  test('выражения в файле площади отклоняются, а не портятся', () => {
    const src = `export default defineScreen({ blockers: [rect(1, 2, 3, 4)], objects: {} });`;
    expect(() => applyEdits(src, [{ path: ['blockers', 0], value: [[0, 0]] }])).toThrowError(expect.objectContaining({ code: 'NOT_LITERAL' }));
  });
});
