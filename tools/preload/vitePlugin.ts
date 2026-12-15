import { readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import type { Plugin } from 'vite';

/** Файл для докачки при запуске: путь от `public/` и размер в байтах (для честных процентов). */
export interface PreloadFile { path: string; size: number }

/**
 * Папки `public/`, которые игра докачивает целиком: картинки, звук (оба формата — выбор в браузере), ролики
 * и их лёгкие копии для телефона (`assets/m`; что брать на каком устройстве — `selectFiles` в браузере).
 */
export const PRELOAD_DIRS = ['assets/img', 'assets/audio', 'assets/video', 'assets/m'];
const EXTENSIONS = /\.(png|webp|jpe?g|svg|json|ogg|m4a|mp4)$/i;

export function listPreloadFiles (publicDir: string): PreloadFile[] {
    const out: PreloadFile[] = [];
    const walk = (dir: string) => {
        let names: string[];
        try { names = readdirSync(dir); } catch { return; }
        for (const name of names.sort()) {
            const abs = join(dir, name);
            const st = statSync(abs);
            if (st.isDirectory()) walk(abs);
            else if (EXTENSIONS.test(name)) out.push({ path: relative(publicDir, abs).split(sep).join('/'), size: st.size });
        }
    };
    for (const d of PRELOAD_DIRS) walk(join(publicDir, d));
    return out;
}

const ID = 'virtual:preload-files';
const RESOLVED = '\0' + ID;

/** Виртуальный модуль `virtual:preload-files`: список файлов `public/` для докачки при запуске игры. */
export function preloadPlugin (): Plugin {
    let publicDir = 'public';
    return {
        name: 'preload-files',
        configResolved (config) { publicDir = config.publicDir; },
        resolveId (id) { return id === ID ? RESOLVED : undefined; },
        load (id) {
            if (id !== RESOLVED) return undefined;
            return `export default ${JSON.stringify(listPreloadFiles(publicDir))};`;
        },
    };
}
