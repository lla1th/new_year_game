/**
 * iPhone не даёт сайту убрать панели Safari: на весь экран игра открывается только со значка «Домой».
 * Подсказка об этом показывается в меню один раз — до закрытия.
 */
export const HOME_HINT_KEY = 'onye-home-hint-v1';

export function wantsHomeScreenHint (userAgent: string, standalone: boolean, seen: boolean): boolean {
    return /iPhone|iPod/.test(userAgent) && !standalone && !seen;
}

export function homeScreenHintNeeded (): boolean {
    const standalone = (navigator as Navigator & { standalone?: boolean }).standalone === true
        || matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
    try {
        return wantsHomeScreenHint(navigator.userAgent, standalone, localStorage.getItem(HOME_HINT_KEY) !== null);
    } catch {
        return false;   // хранилище закрыто: подсказка всплывала бы каждый раз
    }
}

export function dismissHomeScreenHint (): void {
    try { localStorage.setItem(HOME_HINT_KEY, '1'); } catch { /* приватный режим */ }
}
