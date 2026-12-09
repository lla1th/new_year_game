import type { HighlightMode } from './types';

/** Стиль подсветки по умолчанию (прежний вид игры). */
export const DEFAULT_HIGHLIGHT_STYLE = { color: '#ffe6a3', outline: '#39263a', width: 5 } as const;

/**
 * Умолчания подсветки — один явный файл (спека §6):
 * объект со спрайтом — свечение; без спрайта — контур зоны клика; выход — стрелка (`'exit'`: направление
 * выбирает LevelScene по положению Ксюши, пока выход ведёт на другой экран). Объект переопределяет любое поле.
 */
export function defaultMode(o: { hasSprite: boolean; hasExit: boolean }): HighlightMode | 'exit' {
    if (o.hasExit) return 'exit';
    return o.hasSprite ? 'glow' : { contour: 'click' };
}
