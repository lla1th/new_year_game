import { Math as PhaserMath, type GameObjects, type Scene, type Types } from 'phaser';
import { UI_CREAM, UI_INK } from '../../ui/canvasTheme';
import { isTouchDevice } from '../../ui/fullscreen';
import { puzzleLabel } from './puzzleStyle';

/** Помощники загадок на весь экран. Раскладка задана в процентах сцены и снята с готовых картинок `pz_*_bg`. */
export interface Zone { x: number; y: number; w: number; h: number; cx: number; cy: number }

export function zone(left: number, right: number, top: number, bottom: number): Zone {
    const x = left * 19.2, y = top * 10.8, w = (right - left) * 19.2, h = (bottom - top) * 10.8;
    return { x, y, w, h, cx: x + w / 2, cy: y + h / 2 };
}

/** Чернила на бумаге — без обводки. */
export const INK: Types.GameObjects.Text.TextStyle = { color: UI_INK, strokeThickness: 0 };

/** Поле со своими координатами (середина в cx, cy) вписывается в место на картинке. */
export function fitBoard(root: GameObjects.Container, z: Zone, width: number, height = width, cx = 0, cy = 0): GameObjects.Container {
    const scale = Math.min(z.w / width, z.h / height);
    const board = root.scene.add.container(z.cx - cx * scale, z.cy - cy * scale).setScale(scale);
    root.add(board);
    return board;
}

/** Текст в отведённом месте: длинный ужимается шрифтом, пока не поместится по высоте. */
export function boxText(root: GameObjects.Container, z: Zone, size: number, style: Types.GameObjects.Text.TextStyle = INK, name = '') {
    const text = puzzleLabel(root.scene, z.cx, z.cy, '', size, { wordWrap: { width: z.w }, lineSpacing: 3, ...style }).setName(name);
    root.add(text);
    return {
        text,
        set(value: string) {
            text.setFontSize(size).setText(value);
            for (let s = size - 1; s >= 20 && text.height > z.h; s--) text.setFontSize(s);
        },
    };
}

/** Строка состояния на тёмной плашке: читается на любом фоне, плашка подстраивается под текст. */
export function statusPill(root: GameObjects.Container, x: number, y: number, width: number, size: number, name = '') {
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
            plate.fillStyle(0x1b1526, .86).fillRoundedRect(x - w / 2, y - h / 2, w, h, Math.min(28, h / 2));
            plate.lineStyle(2, 0xf3cf89, .55).strokeRoundedRect(x - w / 2, y - h / 2, w, h, Math.min(28, h / 2));
        },
    };
}

/**
 * Вещь на картинке вместо кнопки (печь, формочка, инструмент): нажимается всё место `z`, подпись — бумажный ярлычок
 * по нижнему краю. Возвращает то же, что `puzzleButton`.
 */
export function thing(root: GameObjects.Container, z: Zone, value: string, size: number, name: string, press: () => void) {
    const { scene } = root;
    const glow = scene.add.graphics();
    const tag = scene.add.graphics();
    const caption = puzzleLabel(scene, z.cx, z.y + z.h, value, isTouchDevice() ? Math.max(size, 32) : size, { ...INK, fontStyle: 'bold' });
    const hit = scene.add.rectangle(z.cx, z.cy + 14, z.w, z.h + 28).setName(name);
    root.add([glow, tag, caption, hit]);
    let enabled = true, lit = false, hovered = false;
    const paint = () => {
        const on = enabled && (lit || hovered);
        const w = caption.width + 44, h = caption.height + 14;
        glow.clear();
        if (on) for (const [grow, alpha] of [[14, .1], [0, .1]] as const) glow.fillStyle(0xffdf7a, alpha).fillRoundedRect(z.x - grow, z.y - grow, z.w + 2 * grow, z.h + 2 * grow, 44);
        if (enabled && lit) glow.lineStyle(6, 0xffd466).strokeRoundedRect(z.x, z.y, z.w, z.h, 40);
        tag.clear().fillStyle(0x3a2119, .35).fillRoundedRect(z.cx - w / 2 + 4, z.y + z.h - h / 2 + 6, w, h, 12);
        tag.fillStyle(on ? 0xffdc80 : 0xfff3d6).lineStyle(4, 0x5a3b27);
        tag.fillRoundedRect(z.cx - w / 2, z.y + z.h - h / 2, w, h, 12).strokeRoundedRect(z.cx - w / 2, z.y + z.h - h / 2, w, h, 12);
        for (const part of [tag, caption]) part.setAlpha(enabled ? 1 : .55);
    };
    const setText = caption.setText.bind(caption);
    caption.setText = (text: string | string[]) => { setText(text); paint(); return caption; };
    hit.on('pointerover', () => { hovered = true; paint(); });
    hit.on('pointerout', () => { hovered = false; paint(); });
    hit.on('pointerdown', press);
    const setState = (active = true, selected = false) => {
        enabled = active;
        lit = selected;
        if (enabled) hit.setInteractive({ cursor: 'var(--cursor-action)' });
        else { hit.disableInteractive(); hovered = false; }
        paint();
    };
    setState();
    return { caption, setState };
}

/** Кадр листа, вписанный в w×h. */
export function sprite(scene: Scene, key: string, frame: number, w: number, h = w): GameObjects.Image {
    const image = scene.add.image(0, 0, key, frame);
    return image.setScale(Math.min(w / image.width, h / image.height));
}

/** Точки для `fillPoints` / `strokePoints`. */
export const outline = (points: readonly (readonly [number, number])[], scaleX = 1, scaleY = scaleX): PhaserMath.Vector2[] =>
    points.map(([x, y]) => new PhaserMath.Vector2(x * scaleX, y * scaleY));

/** Одинаковая при каждом открытии «случайность» для рисованных мелочей. */
export function seeded(seed: number): () => number {
    return () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
}
