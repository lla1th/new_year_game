import { afterEach, beforeEach, expect, test } from 'vitest';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { handleSave } from '../../tools/editor/vitePlugin';

const SRC = `export default defineScreen({\n  objects: {\n    a: sceneObject({ at: [1, 2], b: rect(1, 2, 3, 4) }),\n  },\n});\n`;
let root: string;
const file = 'src/scenes/demo/demo.ts';
beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'editor-'));
  mkdirSync(join(root, 'src/scenes/demo'), { recursive: true });
  writeFileSync(join(root, file), SRC);
  writeFileSync(join(root, 'package.json'), '{}');
});
afterEach(() => rmSync(root, { recursive: true, force: true }));

test('правка записывается в файл экрана', () => {
  const r = handleSave({ file, edits: [{ path: ['objects', 'a', 'at'], value: [10, 20] }] }, root);
  expect(r).toEqual({ status: 200, json: { ok: true } });
  expect(readFileSync(join(root, file), 'utf8')).toBe(SRC.replace('at: [1, 2]', 'at: [10, 20]'));
});

test('не-литерал: 422 с кодом и понятным текстом, файл не изменён', () => {
  const r = handleSave({ file, edits: [{ path: ['objects', 'a', 'b'], value: [1, 2] }] }, root);
  expect(r.status).toBe(422);
  expect(r.json).toMatchObject({ ok: false, code: 'NOT_LITERAL' });
  expect(readFileSync(join(root, file), 'utf8')).toBe(SRC);
});

test('при ошибке второй правки первая тоже не записывается', () => {
  const r = handleSave({ file, edits: [
    { path: ['objects', 'a', 'at'], value: [10, 20] }, { path: ['objects', 'ghost', 'at'], value: [1, 1] }] }, root);
  expect(r.status).toBe(422);
  expect(readFileSync(join(root, file), 'utf8')).toBe(SRC);
});

test('путь вне src/scenes отклоняется, чужие файлы не трогаются', () => {
  for (const bad of ['package.json', '../package.json', 'src/game/levels/SQUARE.ts']) {
    const r = handleSave({ file: bad, edits: [{ path: ['a'], value: 1 }] }, root);
    expect(r.status, bad).toBe(403);
  }
  expect(readFileSync(join(root, 'package.json'), 'utf8')).toBe('{}');
});

test('кривое тело запроса — 400', () => {
  for (const body of [null, {}, { file }, { file, edits: 'x' }, { file, edits: [{ path: 'x', value: 1 }] }, { file, edits: [{ path: [{}], value: 1 }] }]) {
    expect(handleSave(body, root).status, JSON.stringify(body)).toBe(400);
  }
});

test('несуществующий файл — 404', () => {
  expect(handleSave({ file: 'src/scenes/demo/none.ts', edits: [{ path: ['a'], value: 1 }] }, root).status).toBe(404);
});

test('маршрут плагина учитывает base dev-сервера (иначе POST получает 404)', async () => {
  const { editorPlugin } = await import('../../tools/editor/vitePlugin');
  const used: string[] = [];
  const plugin = editorPlugin();
  (plugin.configureServer as (s: unknown) => void)({
    config: { base: '/new_year_game/', root },
    middlewares: { use: (path: string) => { used.push(path); } },
  });
  expect(used).toEqual(['/new_year_game/__editor/save']);
  expect(plugin.apply).toBe('serve');
});
