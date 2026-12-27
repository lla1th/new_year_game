/**
 * Докачка на компьютере: картинки, звук и ролики скачиваются до главного меню, чтобы дальше
 * в игре не было пауз на сеть. Картинки и звук просто прокачиваются через fetch — браузер кладёт их
 * в HTTP-кэш (Caddy: `Cache-Control: max-age=3600` на /assets/*), и загрузчик Phaser потом берёт их оттуда.
 * В видеопамять заранее ничего не грузится: декодирование по-прежнему по районам (иначе телефон не вытянет).
 * Ролики держатся в памяти как Blob: тег <video> читает файл кусками (Range), и HTTP-кэш для этого
 * ненадёжен (особенно в Safari) — поэтому `videoSrc` отдаёт blob:-ссылку на скачанный файл.
 */
import { mobileAssets, type MobileAssets } from './mobile';

export interface PreloadFile { path: string; size: number }

export type AudioFormat = 'ogg' | 'm4a' | null;

/** Формат звука, который выберет Phaser (та же проверка, что в Phaser.Device.Audio: ogg/vorbis, потом m4a). */
export function audioFormat (canPlayType: (type: string) => string): AudioFormat {
    const can = (t: string) => canPlayType(t).replace(/^no$/, '') !== '';
    if (can('audio/ogg; codecs="vorbis"')) return 'ogg';
    if (can('audio/x-m4a')) return 'm4a';
    return null;
}

/** Папка копий для телефона в `public/assets/` (tools/assets/make_mobile.py). */
const MOBILE_PREFIX = 'assets/m/';

/**
 * Что качать: звук — только в том формате, который браузер будет играть; на телефоне (`mobile` — список
 * копий) вместо картинки или ролика, у которых есть лёгкая копия, качается копия; на компьютере копии не качаются.
 */
export function selectFiles (files: readonly PreloadFile[], format: AudioFormat, mobile: MobileAssets | null = null): PreloadFile[] {
    const replaced = new Set<string>();
    if (mobile) {
        for (const src of Object.keys(mobile.pictures)) replaced.add(`assets/${src}`);
        for (const id of mobile.videos) replaced.add(`assets/video/${id}.mp4`);
    }
    return files.filter(f => {
        if (f.path.startsWith(MOBILE_PREFIX)) return mobile !== null;
        if (replaced.has(f.path)) return false;
        const ext = f.path.slice(f.path.lastIndexOf('.') + 1).toLowerCase();
        if (ext === 'ogg' || ext === 'm4a') return ext === format;
        return true;
    });
}

const isVideo = (path: string) => path.toLowerCase().endsWith('.mp4');
const videoId = (path: string) => path.slice(path.lastIndexOf('/') + 1, -'.mp4'.length);

/** id ролика → blob:-ссылка на скачанный файл. */
const videoBlobs = new Map<string, string>();

/** Остановить загрузку и освободить буферы даже при пропуске ролика. */
export const vReleaseVideo = {
    beforeUnmount(video: HTMLVideoElement) {
        video.removeAttribute('src');
        video.load();
    },
};

/** Адрес ролика `public/assets/video/<id>.mp4`: из памяти, если уже скачан, иначе из сети (на телефоне — копия 720p). */
export function videoSrc (id: string): string {
    const dir = mobileAssets()?.videos.has(id) ? 'm/video' : 'video';
    return videoBlobs.get(id) ?? `${import.meta.env.BASE_URL}assets/${dir}/${id}.mp4`;
}

export interface PreloadOptions {
    base?: string;
    concurrency?: number;
    fetchFn?: typeof fetch;
    /** Сколько байт скачано из скольких (вызывается часто, по мере прихода данных). */
    onProgress?: (loaded: number, total: number) => void;
}

/**
 * Скачивает файлы, по `concurrency` одновременно. Ошибка одного файла игру не держит: он засчитывается
 * как скачанный (прогресс доходит до 100 %), а в игре загрузится по старой схеме при входе в район.
 */
export async function preloadFiles (files: readonly PreloadFile[], opts: PreloadOptions = {}): Promise<{ failed: string[] }> {
    const base = opts.base ?? import.meta.env.BASE_URL;
    const fetchFn = opts.fetchFn ?? fetch.bind(globalThis);
    const total = files.reduce((s, f) => s + f.size, 0);
    let loaded = 0;
    const failed: string[] = [];
    const report = () => opts.onProgress?.(Math.min(loaded, total), total);
    report();

    const one = async (f: PreloadFile) => {
        let got = 0;
        const add = (n: number) => { got += n; loaded += n; report(); };
        try {
            const res = await fetchFn(base + f.path);
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const keep = isVideo(f.path);
            const chunks: BlobPart[] = [];
            if (res.body) {
                const reader = res.body.getReader();
                for (;;) {
                    const { done, value } = await reader.read();
                    if (done) break;
                    if (keep) chunks.push(value);
                    add(value.byteLength);
                }
            } else {
                const buf = await res.arrayBuffer();
                if (keep) chunks.push(buf);
                add(buf.byteLength);
            }
            if (keep) videoBlobs.set(videoId(f.path), URL.createObjectURL(new Blob(chunks, { type: 'video/mp4' })));
        } catch (e) {
            failed.push(f.path);
            console.warn(`[preload] не скачался ${f.path}`, e);
        } finally {
            if (got !== f.size) { loaded += f.size - got; report(); }   // размер в списке и в ответе могут разойтись
        }
    };

    // Ролики — в конце: самые тяжёлые, а картинки и звук нужны раньше.
    const queue = [...files].sort((a, b) => Number(isVideo(a.path)) - Number(isVideo(b.path)));
    const workers = Array.from({ length: Math.max(1, opts.concurrency ?? 6) }, async () => {
        for (let f = queue.shift(); f; f = queue.shift()) await one(f);
    });
    await Promise.all(workers);
    return { failed };
}
