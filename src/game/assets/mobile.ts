/**
 * Лёгкие копии картинок и роликов для телефона (`public/assets/m/`, список — `public/data/assets-mobile.json`,
 * делает `tools/assets/make_mobile.py`).
 *
 * В видеопамяти картинка лежит распакованной: фоны района и листы Ксюши вместе — сотни мегабайт, и iPhone
 * закрывает страницу (игра «сама перезапускается»). На телефоне грузится копия в 2/3 размера, а текстуре
 * возвращается прежний размер: Phaser считает UV кадра от `source.width/height`, а сама картинка в WebGL
 * заливается со своими пикселями (`texImage2D` с картинкой размер не берёт). Поэтому координаты сцен, кадры
 * листов и атласов не меняются — меняется только чёткость.
 */
import { isTouchDevice } from '../../ui/fullscreen';

/** Копия одной картинки. width/height — размер, который увидит движок (исходный). */
export interface MobilePicture {
    path: string;
    width: number;
    height: number;
    /** spritesheet: размер кадра в копии (кадры уменьшены по одному и лежат в той же сетке). */
    frameWidth?: number;
    frameHeight?: number;
}

export interface MobileAssets {
    /** Путь исходника (как в assets.json) → копия. */
    pictures: Record<string, MobilePicture>;
    /** id ролика (`public/assets/video/<id>.mp4`) → есть копия `assets/m/video/<id>.mp4`. */
    videos: Set<string>;
}

const isInt = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v > 0;

/** Разбирает assets-mobile.json; что не так — выбрасывается (игра тогда просто грузит исходники). */
export function parseMobileAssets(json: unknown): MobileAssets {
    const root = json as { pictures?: unknown; videos?: unknown } | null;
    const pictures: Record<string, MobilePicture> = {};
    if (root && typeof root.pictures === 'object' && root.pictures !== null) {
        for (const [src, raw] of Object.entries(root.pictures as Record<string, unknown>)) {
            const p = raw as Partial<MobilePicture> | null;
            if (!p || typeof p.path !== 'string' || !isInt(p.width) || !isInt(p.height)) continue;
            if ((p.frameWidth !== undefined || p.frameHeight !== undefined) && !(isInt(p.frameWidth) && isInt(p.frameHeight))) continue;
            pictures[src] = { path: p.path, width: p.width, height: p.height, frameWidth: p.frameWidth, frameHeight: p.frameHeight };
        }
    }
    const videos = new Set(root && typeof root.videos === 'object' && root.videos !== null ? Object.keys(root.videos) : []);
    return { pictures, videos };
}

/**
 * Грузить ли копии: телефон или планшет (палец — основной указатель). Для проверки на компьютере —
 * `?mobile=1`, отключить на телефоне — `?mobile=0`.
 */
export function wantsMobileAssets(search = typeof location !== 'undefined' ? location.search : '', touch = isTouchDevice()): boolean {
    const forced = new URLSearchParams(search).get('mobile');
    if (forced === '1') return true;
    if (forced === '0') return false;
    return touch;
}

let current: MobileAssets | null = null;

/** Включает копии (null — выключает). Вызывается один раз при загрузке данных. */
export function setMobileAssets(m: MobileAssets | null): void {
    current = m;
}

export function mobileAssets(): MobileAssets | null {
    return current;
}

/* eslint-disable @typescript-eslint/no-explicit-any */
/** Часть текстуры Phaser, которую трогает fitTexture (чтобы проверять без Phaser). */
export interface TextureLike {
    source: { width: number; height: number; image?: { width: number; height: number } | null; updateSize?(w: number, h: number): void }[];
    frames: Record<string, FrameLike>;
}
export interface FrameLike {
    cutX: number;
    cutY: number;
    setSize(width: number, height: number, x?: number, y?: number): unknown;
    updateUVs(): unknown;
}

/**
 * Возвращает загруженной копии исходный размер. image — кадр `__BASE` во весь исходник;
 * spritesheet — кадры той же сетки в исходном размере; atlas — кадры из JSON уже в исходных координатах,
 * им только пересчитать UV.
 */
export function fitTexture(texture: TextureLike, kind: 'image' | 'spritesheet' | 'atlas' | 'aseprite', copy: MobilePicture, full: { frameWidth?: number; frameHeight?: number }): void {
    const src = texture.source[0];
    if (!src) return;
    if (src.updateSize) src.updateSize(copy.width, copy.height);
    else { src.width = copy.width; src.height = copy.height; }
    for (const [name, frame] of Object.entries(texture.frames)) {
        if (name === '__BASE') frame.setSize(copy.width, copy.height, 0, 0);
        else if (kind === 'spritesheet' && copy.frameWidth && copy.frameHeight && full.frameWidth && full.frameHeight) {
            const col = Math.round(frame.cutX / copy.frameWidth);
            const row = Math.round(frame.cutY / copy.frameHeight);
            frame.setSize(full.frameWidth, full.frameHeight, col * full.frameWidth, row * full.frameHeight);
        } else frame.updateUVs();
    }
}

/** Во сколько раз картинка в памяти меньше текстуры (1 — исходник, 2/3 — копия для телефона). */
export function pixelScale(source: { width: number; height: number; image?: unknown }): { x: number; y: number } {
    const img = source.image as { width?: number; height?: number; naturalWidth?: number; naturalHeight?: number } | null | undefined;
    const w = img?.naturalWidth || img?.width || source.width;
    const h = img?.naturalHeight || img?.height || source.height;
    return { x: source.width ? w / source.width : 1, y: source.height ? h / source.height : 1 };
}

/** Загрузчик Phaser в той мере, в какой он нужен queueImage. */
export interface ImageLoaderLike {
    load: {
        image(key: string, url: string): unknown;
        spritesheet(key: string, url: string, frame: { frameWidth: number; frameHeight: number }): unknown;
        once(ev: string, fn: () => void): unknown;
    };
    textures: { get(key: string): unknown };
}

/**
 * Ставит в очередь загрузчика одну картинку из assets.json — копию для телефона, если она есть
 * (для kind image и spritesheet; остальные листы грузятся картинкой-исходником).
 */
export function queueImage(scene: ImageLoaderLike, entry: { key: string; path: string; kind: string; frameWidth?: number; frameHeight?: number }, base: string): void {
    const kind = entry.kind === 'spritesheet' ? 'spritesheet' : 'image';
    const copy = entry.kind === kind ? current?.pictures[entry.path] : undefined;
    // filecomplete приходит после того, как текстура уже в менеджере (LoaderPlugin.fileProcessComplete).
    if (copy) scene.load.once(`filecomplete-${kind}-${entry.key}`, () => fitTexture(scene.textures.get(entry.key) as TextureLike, kind, copy, entry));
    const url = `${base}assets/${copy?.path ?? entry.path}`;
    if (kind === 'image') scene.load.image(entry.key, url);
    else scene.load.spritesheet(entry.key, url, { frameWidth: copy?.frameWidth ?? entry.frameWidth!, frameHeight: copy?.frameHeight ?? entry.frameHeight! });
}

let probe: CanvasRenderingContext2D | null = null;

/**
 * Альфа пикселя кадра в координатах исходника — как TextureManager.getPixelAlpha, но и для копий:
 * пиксель берётся из уменьшенной картинки в той же доле кадра.
 */
export function pixelAlpha(
    textures: { getFrame(key: string, frame?: string | number): any; getPixelAlpha(x: number, y: number, key: string, frame?: string | number): number | null },
    x: number, y: number, key: string, frameName?: string | number,
): number | null {
    const frame = textures.getFrame(key, frameName);
    if (!frame) return null;
    const s = pixelScale(frame.source);
    if (s.x === 1 && s.y === 1) return textures.getPixelAlpha(x, y, key, frameName);
    const cut = frame.data.cut as { x: number; y: number; r: number; b: number };
    const px = x - frame.x + cut.x;
    const py = y - frame.y + cut.y;
    if (px < cut.x || px >= cut.r || py < cut.y || py >= cut.b) return null;
    probe ??= document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    if (!probe) return null;
    probe.clearRect(0, 0, 1, 1);
    probe.drawImage(frame.source.image as CanvasImageSource, Math.floor(px * s.x), Math.floor(py * s.y), 1, 1, 0, 0, 1, 1);
    return probe.getImageData(0, 0, 1, 1).data[3];
}
