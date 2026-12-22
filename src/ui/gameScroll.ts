import type { ObjectDirective } from 'vue';

/** Бегунок не короче этого, чтобы на нём помещалась снежинка и его было видно. */
const MIN_THUMB = 56;

/** Размер и сдвиг бегунка в желобке; `null` — список помещается целиком, прокрутка не нужна. */
export function scrollThumb (client: number, content: number, top: number, track: number): { size: number; offset: number } | null {
    const room = content - client;
    if (room <= 1 || track <= 0) return null;
    const size = Math.min(track, Math.max(MIN_THUMB, track * client / content));
    return { size, offset: (track - size) * Math.min(1, Math.max(0, top / room)) };
}

/** Обратная задача: где должен оказаться список, если бегунок сдвинули на `offset`. */
export function scrollTopFor (offset: number, client: number, content: number, track: number): number {
    const thumb = scrollThumb(client, content, 0, track);
    if (!thumb || track <= thumb.size) return 0;
    return Math.min(1, Math.max(0, offset / (track - thumb.size))) * (content - client);
}

const SNOWFLAKE = '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M5 .5v9M1.1 2.75l7.8 4.5M8.9 2.75l-7.8 4.5" stroke="#6b3a1c" stroke-width="1.4" stroke-linecap="round"/></svg>';
const cleanups = new WeakMap<HTMLElement, { update: () => void; stop: () => void }>();

/**
 * Прокрутка в стиле игры: латунный бегунок со снежинкой вместо системной полосы (Safari на iPhone стилизовать её не даёт).
 * Сам список прокручивается как обычно — пальцем, колесом, клавишами; желобок стоит рядом с ним и только показывает
 * место и даёт потянуть бегунок. `v-game-scroll.outside` ставит желобок справа от списка, иначе он внутри края.
 */
export const vGameScroll: ObjectDirective<HTMLElement> = {
    mounted (el, { modifiers }) {
        const rail = document.createElement('div');
        rail.className = 'game-scroll';
        rail.setAttribute('aria-hidden', 'true');
        rail.innerHTML = `<i>${SNOWFLAKE}</i>`;
        const thumb = rail.firstElementChild as HTMLElement;
        el.classList.add('game-scroller');
        el.parentElement?.append(rail);

        const update = () => {
            const track = el.offsetHeight - 16;
            const state = el.offsetParent ? scrollThumb(el.clientHeight, el.scrollHeight, el.scrollTop, track) : null;
            rail.style.display = state ? '' : 'none';
            if (!state) return;
            const right = el.offsetLeft + el.offsetWidth;
            rail.style.left = `${modifiers.outside ? right + 2 : right - rail.offsetWidth}px`;
            rail.style.top = `${el.offsetTop + 8}px`;
            rail.style.height = `${track}px`;
            thumb.style.height = `${state.size}px`;
            thumb.style.transform = `translateY(${state.offset}px)`;
        };
        let raf = 0;
        const later = () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; update(); }); };

        let grab: number | null = null;   // на каком расстоянии от верха бегунка его взяли
        const at = (e: PointerEvent) => {
            const box = rail.getBoundingClientRect();   // слой интерфейса масштабирован: считаем долями
            return (e.clientY - box.top) / box.height * rail.offsetHeight;
        };
        const move = (e: PointerEvent) => {
            if (grab !== null) el.scrollTop = scrollTopFor(at(e) - grab, el.clientHeight, el.scrollHeight, rail.offsetHeight);
        };
        rail.addEventListener('pointerdown', e => {
            const state = scrollThumb(el.clientHeight, el.scrollHeight, el.scrollTop, rail.offsetHeight);
            if (!state) return;
            const y = at(e);
            grab = y >= state.offset && y <= state.offset + state.size ? y - state.offset : state.size / 2;
            rail.setPointerCapture(e.pointerId);
            move(e);
        });
        rail.addEventListener('pointermove', move);
        for (const type of ['pointerup', 'pointercancel'] as const) rail.addEventListener(type, () => { grab = null; });
        // Щелчок по желобку не должен закрывать окно под ним.
        rail.addEventListener('click', e => e.stopPropagation());

        el.addEventListener('scroll', update, { passive: true });
        el.addEventListener('load', later, true);   // догрузившаяся картинка меняет высоту списка
        const size = new ResizeObserver(later);
        size.observe(el);
        const content = new MutationObserver(later);
        content.observe(el, { childList: true, subtree: true, characterData: true });
        cleanups.set(el, {
            update: later,
            stop: () => { size.disconnect(); content.disconnect(); cancelAnimationFrame(raf); rail.remove(); },
        });
        later();
    },
    updated: el => cleanups.get(el)?.update(),
    unmounted: el => { cleanups.get(el)?.stop(); cleanups.delete(el); },
};
