import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import type { Plugin } from 'vite';
import { applyEdits, EditError, resolveScreenFile, type Edit, type EditValue } from './applyEdits.ts';

export interface SaveResult { status: number; json: { ok: true } | { ok: false; code: string; message: string } }

const bad = (status: number, code: string, message: string): SaveResult => ({ status, json: { ok: false, code, message } });

const isValue = (v: unknown): v is EditValue =>
    typeof v === 'number' || typeof v === 'string' || typeof v === 'boolean'
    || (Array.isArray(v) && v.every(x => typeof x === 'number' || (Array.isArray(x) && x.every(y => typeof y === 'number'))));

function parseBody (body: unknown): { file: string; edits: Edit[] } | null {
    if (typeof body !== 'object' || body === null) return null;
    const { file, edits } = body as { file?: unknown; edits?: unknown };
    if (typeof file !== 'string' || !Array.isArray(edits)) return null;
    for (const e of edits) {
        if (typeof e !== 'object' || e === null) return null;
        const { path, value } = e as { path?: unknown; value?: unknown };
        if (!Array.isArray(path) || path.length === 0 || !path.every(p => typeof p === 'string' || typeof p === 'number') || !isValue(value)) return null;
    }
    return { file, edits: edits as Edit[] };
}

/** Сохранение правок редактора: все правки применяются к файлу экрана целиком или не применяются вовсе. */
export function handleSave (body: unknown, root: string): SaveResult {
    const req = parseBody(body);
    if (!req) return bad(400, 'BAD_REQUEST', 'ожидалось { file, edits: [{ path, value }] }');
    try {
        const abs = resolveScreenFile(req.file, root);
        if (!existsSync(abs)) return bad(404, 'NOT_FOUND', `файла «${req.file}» нет`);
        const next = applyEdits(readFileSync(abs, 'utf8'), req.edits);
        writeFileSync(abs, next);
        return { status: 200, json: { ok: true } };
    } catch (e) {
        if (e instanceof EditError) return bad(e.code === 'FORBIDDEN_PATH' ? 403 : 422, e.code, e.message);
        throw e;
    }
}

/** Dev-плагин: `POST /__editor/save` для редактора `?edit=1`. Только `vite serve`. */
export function editorPlugin (): Plugin {
    return {
        name: 'scene-editor',
        apply: 'serve',
        configureServer (server) {
            server.middlewares.use(`${server.config.base}__editor/save`, (req, res) => {   // плагин стоит перед снятием base
                const reply = (r: SaveResult) => {
                    res.statusCode = r.status;
                    res.setHeader('Content-Type', 'application/json; charset=utf-8');
                    res.end(JSON.stringify(r.json));
                };
                if (req.method !== 'POST') return reply(bad(405, 'METHOD', 'только POST'));
                let raw = '';
                req.on('data', (c: Buffer) => { raw += c; if (raw.length > 2_000_000) req.destroy(); });
                req.on('end', () => {
                    try {
                        reply(handleSave(JSON.parse(raw), server.config.root));
                    } catch (e) {
                        reply(bad(400, 'BAD_JSON', e instanceof Error ? e.message : String(e)));
                    }
                });
            });
        },
    };
}
