/** Browser Fullscreen API (MDN): available only where the browser supports it. */
export function fullscreenSupported (): boolean {
    return typeof document !== 'undefined' && document.fullscreenEnabled === true;
}

export function isFullscreen (): boolean {
    return typeof document !== 'undefined' && document.fullscreenElement !== null;
}

/** Must be called from a user gesture (click). Errors (denied) are only logged. */
export async function setFullscreen (on: boolean): Promise<void> {
    if (!fullscreenSupported()) return;
    try {
        if (on && !isFullscreen()) await document.documentElement.requestFullscreen();
        if (!on && isFullscreen()) await document.exitFullscreen();
    } catch (e) {
        console.warn('[fullscreen] request failed', e);
    }
}

/** Телефон или планшет: основной указатель — палец. */
export function isTouchDevice (): boolean {
    return typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches === true;
}

/**
 * Телефон: при входе в игру из меню (жест игрока) — на весь экран и закрепить горизонталь: панели браузера
 * съедают до трети высоты. Где браузер не умеет (iPhone Safari), ничего не происходит — там спасает
 * «На экран Домой» (manifest.webmanifest, display: fullscreen).
 */
export async function enterMobileFullscreen (): Promise<void> {
    if (!isTouchDevice() || isFullscreen()) return;
    await setFullscreen(true);
    const orientation = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
    try { await orientation?.lock?.('landscape'); } catch { /* не везде можно: блокировка только в полноэкранном режиме */ }
}
