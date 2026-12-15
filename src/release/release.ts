// Таймер выхода игры: до момента VITE_RELEASE_AT вместо игры показывается обратный отсчёт.
// Значение задаётся при сборке (Vite вшивает VITE_* в код), см. docs/DEPLOY.md → «Таймер выхода».

/** Разбирает момент выхода. Пусто или не дата → null (игра открыта сразу). */
export function parseReleaseAt (raw: string | undefined): Date | null {
    const value = raw?.trim();
    if (!value) return null;
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) {
        console.warn(`VITE_RELEASE_AT="${value}" — не дата, таймер выключен. Пример: 2026-12-31T23:00:00+03:00`);
        return null;
    }
    return date;
}

export interface TimeLeft { total: number; days: number; hours: number; minutes: number; seconds: number }

/** Сколько осталось до выхода (не меньше нуля). */
export function timeLeft (target: Date, now: number = Date.now()): TimeLeft {
    const total = Math.max(0, target.getTime() - now);
    const sec = Math.ceil(total / 1000);
    return {
        total,
        days: Math.floor(sec / 86400),
        hours: Math.floor(sec % 86400 / 3600),
        minutes: Math.floor(sec % 3600 / 60),
        seconds: sec % 60,
    };
}

/** «1 день», «2 дня», «5 дней». */
export function plural (n: number, one: string, few: string, many: string): string {
    const mod10 = n % 10, mod100 = n % 100;
    if (mod10 === 1 && mod100 !== 11) return one;
    if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return few;
    return many;
}

export const PREVIEW_STORAGE_KEY = 'onye-release-preview';

export interface GateInput {
    releaseAt: Date | null;
    now: number;
    dev: boolean;
    search: string;
    previewKey: string | undefined;
    storedPreview: string | null;
}

export type GateDecision = { locked: false; rememberPreview?: string } | { locked: true; releaseAt: Date };

/**
 * Решает, закрыта ли игра таймером.
 * - нет даты или дата прошла → открыта;
 * - dev-сервер → открыта (`?countdown=1` показывает отсчёт для проверки вида);
 * - `?preview=<VITE_RELEASE_PREVIEW_KEY>` открывает игру до срока и запоминается в браузере.
 */
export function releaseGate (input: GateInput): GateDecision {
    const params = new URLSearchParams(input.search);
    const { releaseAt } = input;
    if (input.dev && params.get('countdown') === '1') {
        return { locked: true, releaseAt: releaseAt && releaseAt.getTime() > input.now ? releaseAt : new Date(input.now + 90_000) };
    }
    if (!releaseAt || releaseAt.getTime() <= input.now || input.dev) return { locked: false };
    const key = input.previewKey?.trim();
    if (key) {
        if (params.get('preview') === key) return { locked: false, rememberPreview: key };
        if (input.storedPreview === key) return { locked: false };
    }
    return { locked: true, releaseAt };
}
