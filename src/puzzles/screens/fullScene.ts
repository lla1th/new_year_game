import { Math as PhaserMath, type GameObjects, type Scene } from 'phaser';
import { isPlaceholder } from '../../game/assets/placeholder';
import { UI_CREAM } from '../../ui/canvasTheme';
import { puzzleLabel } from './puzzleStyle';

/** Помощники загадок на весь экран. Раскладка задана в процентах сцены — `docs/PUZZLES_CHATGPT.md`. */
export interface Zone { x: number; y: number; w: number; h: number; cx: number; cy: number }

export function zone(left: number, right: number, top: number, bottom: number): Zone {
    const x = left * 19.2, y = top * 10.8, w = (right - left) * 19.2, h = (bottom - top) * 10.8;
    return { x, y, w, h, cx: x + w / 2, cy: y + h / 2 };
}

export const hasArt = (scene: Scene, key: string): boolean => scene.textures.exists(key) && !isPlaceholder(key);

/** Строка состояния на тёмной плашке: читается на любом фоне, плашка подстраивается под текст. */
export function statusPill(root: GameObjects.Container, x: number, y: number, width: number, size: number, name: string) {
    const { scene } = root;
    const plate = scene.add.graphics();
    const text = puzzleLabel(scene, x, y, '', size, { color: UI_CREAM, strokeThickness: 0, wordWrap: { width: width - 60 } }).setName(name);
    root.add([plate, text]);
    return {
        text,
        set(value: string) {
            text.setText(value);
            plate.clear();
            if (!value) return;
            const w = Math.min(width, text.width + 60), h = text.height + 26;
            plate.fillStyle(0x1b1526, .82).fillRoundedRect(x - w / 2, y - h / 2, w, h, Math.min(28, h / 2));
            plate.lineStyle(2, 0xf3cf89, .55).strokeRoundedRect(x - w / 2, y - h / 2, w, h, Math.min(28, h / 2));
        },
    };
}

/** Точки для `fillPoints` / `strokePoints`. */
export const outline = (points: readonly (readonly [number, number])[], scaleX = 1, scaleY = scaleX): PhaserMath.Vector2[] =>
    points.map(([x, y]) => new PhaserMath.Vector2(x * scaleX, y * scaleY));

/** Одинаковая при каждом открытии «случайность» для рисованных мелочей. */
export function seeded(seed: number): () => number {
    return () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
}
