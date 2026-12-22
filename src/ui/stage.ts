import { onMounted, onUnmounted, reactive } from 'vue';
import { GAME_HEIGHT, GAME_WIDTH } from '../game/data/types';

/**
 * Rectangle of the fitted 1920×1080 game inside the window (same rule as Phaser Scale.FIT + CENTER_BOTH).
 * The Vue UI layer uses it to scale together with the canvas.
 *
 * `frame*` — весь доступный экран (безопасная зона) в тех же единицах игры: на телефоне шире 16:9 и на мониторе
 * 16:10 он больше 1920×1080. HUD и инвентарь прижаты к краям рамки (уходят в пустые поля по бокам/сверху),
 * сцена и окна — в 1920×1080 по центру, со сдвигом `offsetX/offsetY` (единицы игры).
 */
export const stageRect = reactive({
    left: 0, top: 0, width: GAME_WIDTH, height: GAME_HEIGHT, scale: 1,
    frameLeft: 0, frameTop: 0, frameWidth: GAME_WIDTH, frameHeight: GAME_HEIGHT, offsetX: 0, offsetY: 0,
    rails: false,
    compactRails: false,
    /** Телефон без широких полей: инвентарь убран в кнопку-сумку, кнопки HUD — столбиком у края. */
    bag: false,
});

/** Минимальная зона касания, CSS px (UI_UX §6). */
export const MIN_TOUCH_CSS = 44;
/** Слот инвентаря не меньше этого в единицах игры (Inventory.vue `--slot`). */
const SLOT_MIN = 104;
/** Телефон боком: тот же признак, что у медиа-запросов в стилях. */
export const PHONE_QUERY = '(pointer: coarse) and (orientation: landscape) and (max-height: 600px)';

/**
 * «Рельсы»: поля по бокам сцены так широки (телефон 19,5:9, монитор 21:9), что инвентарь встаёт столбиком
 * в левое поле, а кнопки HUD — в правое, и сцена целиком свободна. Нужна и высота:
 * шесть слотов слева; пять кнопок справа.
 */
export function railsFit (scale: number, offsetX: number, frameHeight: number): boolean {
    const slot = Math.max(SLOT_MIN, Math.ceil(MIN_TOUCH_CSS / scale));
    const button = Math.max(80, Math.ceil(MIN_TOUCH_CSS / scale));
    const edge = Math.max(24, slot / 3);
    const inventory = 6 * slot + 5 * 12 + 104;   // Inventory.vue `.inventory.rails`: зазоры 12, поля рамки 52
    const hud = 5 * button + 4 * 16;   // Hud.vue: пять кнопок с зазором 16
    return offsetX >= Math.max(slot + 56, 200) && inventory + 2 * edge <= frameHeight && hud + 2 * edge <= frameHeight;
}

/** Short, very wide phone: two columns of three controls fit in each side margin. */
export function compactRailsFit (scale: number, offsetX: number, frameHeight: number): boolean {
    const slot = Math.max(SLOT_MIN, Math.ceil(MIN_TOUCH_CSS / scale));
    const edge = Math.max(32, slot / 3);
    const width = 2 * slot + 12 + 40;
    const height = 3 * slot + 2 * 12 + 40;
    return offsetX >= width + 2 * edge && frameHeight >= height + 2 * edge;
}

/** Размер рамки (в единицах игры) и сдвиг сцены 1920×1080 внутри неё. */
export function frameLayout (w: number, h: number) {
    const scale = Math.min(w / GAME_WIDTH, h / GAME_HEIGHT) || 1;
    const frameWidth = w / scale;
    const frameHeight = h / scale;
    return { scale, frameWidth, frameHeight, offsetX: (frameWidth - GAME_WIDTH) / 2, offsetY: (frameHeight - GAME_HEIGHT) / 2 };
}

export function useStageRect () {
    const rect = stageRect;
    const update = () => {
        // The game is fitted inside #game-container (= the safe area); without it, inside the window.
        const box = document.getElementById('game-container')?.getBoundingClientRect();
        const x = box?.left ?? 0;
        const y = box?.top ?? 0;
        const w = box?.width || window.innerWidth;
        const h = box?.height || window.innerHeight;
        const f = frameLayout(w, h);
        const scale = f.scale;
        rect.scale = scale;
        rect.frameLeft = x;
        rect.frameTop = y;
        rect.frameWidth = f.frameWidth;
        rect.frameHeight = f.frameHeight;
        rect.offsetX = f.offsetX;
        rect.offsetY = f.offsetY;
        const singleRail = railsFit(scale, f.offsetX, f.frameHeight);
        rect.compactRails = !singleRail && compactRailsFit(scale, f.offsetX, f.frameHeight);
        rect.rails = singleRail || rect.compactRails;
        rect.bag = !rect.rails && window.matchMedia?.(PHONE_QUERY).matches === true;
        rect.width = GAME_WIDTH * scale;
        rect.height = GAME_HEIGHT * scale;
        rect.left = x + (w - rect.width) / 2;
        rect.top = y + (h - rect.height) / 2;
    };
    const later = () => { update(); requestAnimationFrame(update); };
    // #game-container appears only after the loading screen (and is re-created with the game): watch for it
    // and follow its size, so the UI layer never stays fitted to the whole window instead of the safe area.
    let watched: Element | null = null;
    const resizeObs = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(later);
    const domObs = typeof MutationObserver === 'undefined' ? null : new MutationObserver(() => {
        const el = document.getElementById('game-container');
        if (el === watched) return;
        if (watched) resizeObs?.unobserve(watched);
        watched = el;
        if (el) resizeObs?.observe(el);
        later();
    });
    onMounted(() => {
        later();
        window.addEventListener('resize', later); window.addEventListener('orientationchange', later);
        window.visualViewport?.addEventListener('resize', later);
        domObs?.observe(document.body, { childList: true, subtree: true });
    });
    onUnmounted(() => {
        window.removeEventListener('resize', later); window.removeEventListener('orientationchange', later);
        window.visualViewport?.removeEventListener('resize', later);
        domObs?.disconnect(); resizeObs?.disconnect();
    });
    return rect;
}

/** Bounding rect of the game canvas (falls back to the computed stage rect). */
export function canvasRect (): DOMRect | null {
    const c = document.querySelector('#game-container canvas');
    return c ? c.getBoundingClientRect() : null;
}
