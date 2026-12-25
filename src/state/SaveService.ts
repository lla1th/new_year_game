import { GALLERY_COURSE_IDS } from '../puzzles/logic/gallery';
import { AURORA, HORIZONTAL, SIDE, STAGES, TOOLS, type FrostGoal, type wave } from '../puzzles/logic/frost';
import { ALL_CLUE_IDS, ALL_ITEM_IDS, ALL_NOTE_IDS, DISTRICT_ORDER, FLAG_IDS } from '../game/data/types';
import type { SaveData } from './GameStateModel';

export const SAVE_KEY = 'onye-save-v1';
export const SETTINGS_KEY = 'onye-settings-v1';
/** Открытые ачивки живут отдельно от сохранения: новая игра не закрывает Альбом. */
export const ACHIEVEMENTS_KEY = 'onye-achievements-v1';
export const FROST_PROGRESS_KEY = 'onye-frost-progress-v1';
const ARCADE_GALLERY_KEY = 'onye-arcade-gallery-v1';
export const ARCADE_PROGRESS_KEY = 'onye-arcade-v1';

export interface FrostProgress {
    stage: number;
    kind: number;
    moveLimit: number;
    moves: number;
    initialGoal: FrostGoal;
    goal: FrostGoal;
    tiles: number[];
    stock: number[];
    refillSeed: number;
    pending?: ReturnType<typeof wave>;
}

export interface Settings { musicVolume: number; sfxVolume: number; textSpeed: 'slow' | 'normal' | 'fast'; fullscreen: boolean }
export const DEFAULT_SETTINGS: Settings = { musicVolume: 70, sfxVolume: 80, textSpeed: 'normal', fullscreen: false };

const PART_IDS = ['PART_SPRING', 'PART_GEAR', 'PART_HANDS'];

function defaultStorage(): Storage | undefined {
    try {
        return typeof localStorage !== 'undefined' ? localStorage : undefined;
    } catch {
        return undefined;   // access to localStorage itself can throw (blocked cookies)
    }
}

function read(storage: Storage | undefined, key: string): unknown {
    if (!storage) return null;
    try {
        const raw = storage.getItem(key);
        return raw === null ? null : JSON.parse(raw);
    } catch {
        return null;
    }
}

function write(storage: Storage | undefined, key: string, value: unknown): void {
    if (!storage) return;
    try {
        storage.setItem(key, JSON.stringify(value));
    } catch (e) {
        console.warn(`[SaveService] cannot write "${key}"`, e);
    }
}

function isRecord(v: unknown): v is Record<string, unknown> {
    return typeof v === 'object' && v !== null && !Array.isArray(v);
}

function intIn(v: unknown, min: number, max: number): v is number {
    return typeof v === 'number' && Number.isSafeInteger(v) && v >= min && v <= max;
}

function isFrostGoal(v: unknown): v is FrostGoal {
    return isRecord(v)
        && Array.isArray(v.ice) && v.ice.length === SIDE ** 2 && v.ice.every(n => intIn(n, 0, 2))
        && intIn(v.stars, 0, SIDE ** 2) && intIn(v.gifts, 0, SIDE ** 2)
        && Array.isArray(v.keys) && v.keys.length <= SIDE && v.keys.every(n => intIn(n, 0, SIDE * (SIDE - 1) - 1));
}

export function loadFrostProgress(storage: Storage | undefined = defaultStorage()): FrostProgress | null {
    const v = read(storage, FROST_PROGRESS_KEY);
    if (!isRecord(v) || !intIn(v.stage, 0, Number.MAX_SAFE_INTEGER - 1) || !intIn(v.kind, 0, STAGES.length - 1)
        || !intIn(v.moveLimit, 1, SIDE ** 2) || !intIn(v.moves, 0, v.moveLimit)
        || !intIn(v.refillSeed, 0, 0xffffffff) || !isFrostGoal(v.goal) || !isFrostGoal(v.initialGoal)
        || !Array.isArray(v.tiles) || v.tiles.length !== SIDE ** 2 || !v.tiles.every(n => intIn(n, 0, AURORA))
        || !Array.isArray(v.stock) || v.stock.length !== TOOLS.length) return null;
    const stockLimit = STAGES[v.kind].stock;
    if (!v.stock.every((n, i) => intIn(n, 0, stockLimit[i]))) return null;

    let pending: FrostProgress['pending'];
    if (v.pending !== undefined) {
        const p = v.pending;
        if (!isRecord(p) || typeof p.message !== 'string'
            || !Array.isArray(p.hits) || !p.hits.every(n => intIn(n, 0, SIDE ** 2 - 1))) return null;
        const hits = new Set<number>(p.hits);
        if (!Array.isArray(p.rewards) || !p.rewards.every(pair => Array.isArray(pair) && pair.length === 2
            && hits.has(pair[0]) && intIn(pair[1], HORIZONTAL, AURORA))) return null;
        pending = { hits, rewards: new Map(p.rewards), message: p.message };
    }
    return {
        stage: v.stage, kind: v.kind, moveLimit: v.moveLimit, moves: v.moves, refillSeed: v.refillSeed,
        goal: v.goal, initialGoal: v.initialGoal, tiles: v.tiles, stock: v.stock, pending,
    };
}

export function saveFrostProgress(progress: FrostProgress, storage: Storage | undefined = defaultStorage()): void {
    const { pending } = progress;
    write(storage, FROST_PROGRESS_KEY, {
        ...progress,
        pending: pending && { hits: [...pending.hits], rewards: [...pending.rewards], message: pending.message },
    });
}

export function loadArcadeGalleryScores(storage: Storage | undefined = defaultStorage()): NonNullable<SaveData['galleryScores']> {
    const stored = read(storage, ARCADE_GALLERY_KEY);
    if (!isRecord(stored)) return {};
    return Object.fromEntries(GALLERY_COURSE_IDS.flatMap(id => intIn(stored[id], 0, Number.MAX_SAFE_INTEGER)
        ? [[id, stored[id]]] : []));
}

export function saveArcadeGalleryScores(scores: NonNullable<SaveData['galleryScores']>, storage: Storage | undefined = defaultStorage()): void {
    const best = loadArcadeGalleryScores(storage);
    for (const id of GALLERY_COURSE_IDS) {
        const score = scores[id] ?? 0;
        if (score > (best[id] ?? 0)) best[id] = score;
    }
    write(storage, ARCADE_GALLERY_KEY, best);
}

/**
 * Мини-игры после прохождения: сколько заказов испечено, панелей собрано, раундов пряток пройдено
 * и лучший результат пятнашек (меньше ходов — лучше) и пряток (миллисекунды). Хранится отдельно от сохранения игры.
 */
export interface ArcadeProgress { bake: number; wires: number; hide: number; hideBest: number | null; fifteenBest: number | null }

export function loadArcadeProgress(storage: Storage | undefined = defaultStorage()): ArcadeProgress {
    const v = read(storage, ARCADE_PROGRESS_KEY);
    const count = (n: unknown) => (intIn(n, 0, Number.MAX_SAFE_INTEGER) ? n : 0);
    if (!isRecord(v)) return { bake: 0, wires: 0, hide: 0, hideBest: null, fifteenBest: null };
    return {
        bake: count(v.bake), wires: count(v.wires), hide: count(v.hide),
        hideBest: intIn(v.hideBest, 1, Number.MAX_SAFE_INTEGER) ? v.hideBest : null,
        fifteenBest: intIn(v.fifteenBest, 1, Number.MAX_SAFE_INTEGER) ? v.fifteenBest : null,
    };
}

/** Меняет одно поле, остальные берёт из хранилища (несколько игр не затирают друг друга). */
export function saveArcadeProgress(patch: Partial<ArcadeProgress>, storage: Storage | undefined = defaultStorage()): ArcadeProgress {
    const next = { ...loadArcadeProgress(storage), ...patch };
    write(storage, ARCADE_PROGRESS_KEY, next);
    return next;
}

function isSaveData(v: unknown): v is SaveData {
    if (!isRecord(v) || v.version !== 3) return false;
    if (typeof v.levelId !== 'string' || !(DISTRICT_ORDER as readonly string[]).includes(v.levelId)) return false;
    if (v.screenId !== null && typeof v.screenId !== 'string') return false;
    if (!isRecord(v.flags) || !Object.entries(v.flags).every(([k, b]) => (FLAG_IDS as readonly string[]).includes(k) && typeof b === 'boolean')) return false;
    if (!Array.isArray(v.inventory) || !v.inventory.every(i => (ALL_ITEM_IDS as readonly unknown[]).includes(i))) return false;
    if (!Array.isArray(v.parts) || !v.parts.every(p => PART_IDS.includes(p as string))) return false;
    if (!Array.isArray(v.clues) || !v.clues.every(c => (ALL_CLUE_IDS as readonly unknown[]).includes(c))) return false;
    if (!Array.isArray(v.notes) || !v.notes.every(n => (ALL_NOTE_IDS as readonly unknown[]).includes(n))) return false;
    if (v.spitzName !== null && v.spitzName !== 1 && v.spitzName !== 2) return false;
    if (!Array.isArray(v.talksSeen) || !v.talksSeen.every(k => typeof k === 'string')) return false;
    if (v.galleryScores !== undefined && (!isRecord(v.galleryScores) || !Object.entries(v.galleryScores).every(
        ([course, score]) => (GALLERY_COURSE_IDS as readonly string[]).includes(course)
            && typeof score === 'number' && Number.isSafeInteger(score) && score >= 0,
    ))) return false;
    return typeof v.completed === 'boolean' && typeof v.savedAt === 'string';
}

export function saveGame(d: SaveData, storage: Storage | undefined = defaultStorage()): void {
    write(storage, SAVE_KEY, d);
}

const CABIN_CLUES = {
    EXP_DOOR_PEACOCK: ['CLUE_PEACOCK_PROGRAM', 'CLUE_EARPLUGS'],
    EXP_DOOR_PLOMBIR: ['CLUE_SANDAL', 'CLUE_SLIPPERS', 'CLUE_SNAPSHOT'],
    EXP_DOOR_FIFA: ['CLUE_WATCH_HAT', 'CLUE_WATCH_CASE', 'CLUE_HATBOX'],
} as const;
const CABIN_SCREENS: Record<keyof typeof CABIN_CLUES, string> = {
    EXP_DOOR_PEACOCK: 'peacock', EXP_DOOR_PLOMBIR: 'plombir', EXP_DOOR_FIFA: 'fifa',
};

/** До запертых купе двери были открыты: где Ксюша уже побывала, там и остаётся открыто, а лишние предметы не предлагаются. */
function openVisitedCabins(flags: Record<string, unknown>, clues: readonly unknown[], levelId: unknown, screenId: unknown): void {
    for (const door of Object.keys(CABIN_CLUES) as (keyof typeof CABIN_CLUES)[]) {
        if (flags.EXPRESS_VERDICT || flags.EXPRESS_SOLVED || CABIN_CLUES[door].some(clue => clues.includes(clue))
            || (levelId === 'STATION' && screenId === CABIN_SCREENS[door])) flags[door] = true;
    }
    if (flags.EXP_DOOR_PEACOCK && flags.EXP_DOOR_PLOMBIR) {
        for (const flag of ['EXP_BUCKET_TAKEN', 'EXP_BUCKET_FILLED', 'EXP_PLOMBIR_COOLED']) flags[flag] = true;
    }
    if (flags.EXP_DOOR_PLOMBIR) flags.EXP_HEATER_GOT = true;
    if (flags.EXP_DOOR_FIFA) {
        for (const flag of ['EXP_FEATHER_TAKEN', 'EXP_ICICLE_TAKEN', 'EXP_KEY_SHAPE', 'EXP_CANE_TAKEN', 'EXP_CANDY_KEY']) flags[flag] = true;
    }
}

/**
 * Миграция сохранений внутри версии 3: убранные предметы и флаги отбрасываются (иначе вся запись признана битой),
 * руль от саней превращается в ключ от саней.
 */
function migrate(v: unknown): unknown {
    if (!isRecord(v) || v.version !== 3) return v;
    const out: Record<string, unknown> = { ...v };
    if (Array.isArray(v.inventory)) {
        const inv: unknown[] = [];
        for (const i of v.inventory) {
            const item = i === 'ITEM_WHEEL' ? 'ITEM_SLEIGH_KEY' : i;
            if (!(ALL_ITEM_IDS as readonly unknown[]).includes(item)) continue;
            if (i === 'ITEM_WHEEL' && inv.includes(item)) continue;   // ключ уже есть
            inv.push(item);
        }
        out.inventory = inv;
    }
    if (isRecord(v.flags)) {
        out.flags = Object.fromEntries(Object.entries(v.flags).filter(([k]) => (FLAG_IDS as readonly string[]).includes(k)));
        const flags = out.flags as Record<string, boolean>;
        // Раньше оба украшения выдавал Кондитер после заказов.
        if (Array.isArray(out.inventory)) {
            if (flags.FACTORY_RECONCILED || out.inventory.includes('ITEM_GIFT_STAR')) flags.FAIR_GIFT_STAR_GONE = true;
            if (flags.FACTORY_RECONCILED || out.inventory.includes('ITEM_GIFT_BELL')) flags.SQUARE_GIFT_BELL_GONE = true;
            if (flags.FACTORY_RECONCILED || out.inventory.includes('ITEM_GIFT_WHEEL')) flags.FACTORY_GIFT_WHEEL_GONE = true;
            if (flags.FACTORY_RECONCILED || out.inventory.includes('ITEM_GIFT_HAT')) flags.FAIR_GIFT_HAT_GONE = true;
        }
        // Старое отдельное купе суфлёра теперь общее с маркизом.
        if (v.levelId === 'STATION' && v.screenId === 'gromov') out.screenId = 'peacock';
        if (flags.EXP_GROMOV_OPEN || flags.EXP_GROMOV_BOOK) flags.EXP_DOOR_PEACOCK = true;
        openVisitedCabins(flags, Array.isArray(v.clues) ? v.clues : [], v.levelId, out.screenId);
        // В старом сохранении неудачная выдача могла скрыть ещё не использованный предмет.
        if (Array.isArray(out.inventory) && !flags.EXPRESS_VERDICT && !flags.EXPRESS_SOLVED) {
            for (const [taken, item, used] of [
                ['EXP_GROMOV_LIST', 'ITEM_PASSENGER_LIST', 'EXP_GROMOV_NAME'],
                ['EXP_GROMOV_FOIL', 'ITEM_FOIL', 'EXP_GROMOV_LIPSTICK'],
                ['EXP_ICICLE_TAKEN', 'ITEM_ICICLE', 'EXP_CANE_TAKEN'],
                ['EXP_FEATHER_TAKEN', 'ITEM_FEATHER', 'EXP_KEY_SHAPE'],
                ['EXP_BUCKET_TAKEN', 'ITEM_BUCKET', 'EXP_BUCKET_FILLED'],
            ]) {
                if (flags[taken] && !flags[used] && !out.inventory.includes(item)) delete flags[taken];
            }
        }
        if (flags.FACTORY_PRYANYA_RODE) flags.FACTORY_SLEIGH_DEPARTED = true;
        const hasMidnightNote = Array.isArray(out.notes) && out.notes.includes('NOTE_M5');
        if (flags.MIDNIGHT) {
            // В старом финале первое сохранение с М5 было уже после сцены с коробкой.
            if (v.completed === true || flags.GAME_COMPLETED || (hasMidnightNote && !flags.MIDNIGHT_SQUARE_INTRO_SEEN)) {
                flags.MIDNIGHT_SQUARE = true;
            } else if (!hasMidnightNote) {
                delete flags.MIDNIGHT_SQUARE;
            }
        }
        if (flags.HOME_LEFT || flags.CHAPEL_BRIEFED || flags.SQUARE_REACHED || v.flags.NOTEBOOK_GOT === true) {
            flags.HOME_NOTEBOOK_GOT = true;
        }
        if (flags.CHAPEL_BRIEFED && Array.isArray(out.clues) && !out.clues.includes('CLUE_CAT_HAT')) {
            out.clues = [...out.clues, 'CLUE_CAT_HAT'];
        }
        if (v.flags.NOTEBOOK_GOT === true || (flags.CHAPEL_BRIEFED && flags.SQUARE_REACHED && !flags.TOWER_CABINET_OPEN)) {
            flags.TOWER_CABINET_OPEN = true;
        }
        if (flags.TOWER_CABINET_OPEN || (Array.isArray(v.inventory) && v.inventory.includes('ITEM_LOUPE'))) {
            flags.TOWER_LOUPE_GOT = true;
        }
    }
    return out;
}

/** null: no save, corrupted, or version !== 3 (сохранения v1 отбрасываются: игра пересобрана в районы). */
export function loadGame(storage: Storage | undefined = defaultStorage()): SaveData | null {
    const v = read(storage, SAVE_KEY);
    const m = migrate(v);
    return isSaveData(m) ? m : null;
}

export function clearSave(storage: Storage | undefined = defaultStorage()): void {
    if (!storage) return;
    try {
        storage.removeItem(SAVE_KEY);
    } catch {
        // ignore
    }
}

/** Missing or invalid fields fall back to DEFAULT_SETTINGS. */
export function loadSettings(storage: Storage | undefined = defaultStorage()): Settings {
    const v = read(storage, SETTINGS_KEY);
    const s: Settings = { ...DEFAULT_SETTINGS };
    if (!isRecord(v)) return s;
    const vol = (x: unknown): number | undefined =>
        typeof x === 'number' && Number.isFinite(x) ? Math.min(100, Math.max(0, x)) : undefined;
    s.musicVolume = vol(v.musicVolume) ?? s.musicVolume;
    s.sfxVolume = vol(v.sfxVolume) ?? s.sfxVolume;
    if (v.textSpeed === 'slow' || v.textSpeed === 'normal' || v.textSpeed === 'fast') s.textSpeed = v.textSpeed;
    if (typeof v.fullscreen === 'boolean') s.fullscreen = v.fullscreen;
    return s;
}

export function saveSettings(s: Settings, storage: Storage | undefined = defaultStorage()): void {
    write(storage, SETTINGS_KEY, s);
}

/** Id открытых ачивок; мусор и незнакомые значения отбрасываются. */
export function loadAchievements(known: readonly string[], storage: Storage | undefined = defaultStorage()): string[] {
    const v = read(storage, ACHIEVEMENTS_KEY);
    return Array.isArray(v) ? known.filter(id => v.includes(id)) : [];
}

export function saveAchievements(ids: readonly string[], storage: Storage | undefined = defaultStorage()): void {
    write(storage, ACHIEVEMENTS_KEY, [...ids]);
}
