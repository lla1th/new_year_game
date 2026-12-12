import { GALLERY_COURSE_IDS } from '../puzzles/logic/gallery';
import { ALL_CLUE_IDS, ALL_ITEM_IDS, ALL_NOTE_IDS, DISTRICT_ORDER, FLAG_IDS } from '../game/data/types';
import type { SaveData } from './GameStateModel';

export const SAVE_KEY = 'onye-save-v1';
export const SETTINGS_KEY = 'onye-settings-v1';
/** Открытые ачивки живут отдельно от сохранения: новая игра не закрывает Альбом. */
export const ACHIEVEMENTS_KEY = 'onye-achievements-v1';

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
