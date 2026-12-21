import type { GameObjects, Scene, Types } from 'phaser';
import { isPlaceholder } from '../../game/assets/placeholder';
import { UI_CREAM, UI_FONT, UI_GOLD } from '../../ui/canvasTheme';
import { isTouchDevice } from '../../ui/fullscreen';

const BUTTON_ART = 'ui_gallery_button';

export function puzzleLabel(scene: Scene, x: number, y: number, value: string, size: number, style: Types.GameObjects.Text.TextStyle = {}) {
    return scene.add.text(x, y, value, {
        fontFamily: UI_FONT, fontSize: size, color: UI_CREAM, align: 'center',
        stroke: '#28151b', strokeThickness: 2, ...style,
    }).setOrigin(0.5);
}

export function puzzleButton(layer: GameObjects.Container, x: number, y: number, width: number, height: number,
    value: string, size: number, name: string, press: () => void, event: 'pointerdown' | 'pointerup' = 'pointerdown') {
    const scene = layer.scene;
    const hit = scene.add.rectangle(x, y, width, height).setName(name);
    const face = scene.add.graphics({ x, y });
    const art = scene.textures.exists(BUTTON_ART) && !isPlaceholder(BUTTON_ART)
        ? scene.add.image(x, y, BUTTON_ART).setDisplaySize(width, height)
        : null;
    const touch = isTouchDevice();
    const caption = puzzleLabel(scene, x, y, value, touch ? Math.max(size, 30) : size);
    // Подпись не должна заходить на торцы кнопки: длинную ужимаем по ширине (и при каждом setText).
    let room = width - 40;
    const fit = (): void => {
        // Wrap longer mobile button captions instead of shrinking them to a tiny single line.
        if (touch) caption.setWordWrapWidth(Math.max(1, room));
        caption.setScale(Math.min(1, room / Math.max(1, caption.width), touch ? (height - 10) / Math.max(1, caption.height) : 1));
    };
    const setText = caption.setText.bind(caption);
    caption.setText = (text: string | string[]) => { setText(text); fit(); return caption; };
    fit();
    layer.add([hit, face]);
    if (art) layer.add(art);
    layer.add(caption);

    let enabled = false;
    let highlighted = false;
    let hovered = false;
    function paint(): void {
        const lit = enabled && (hovered || highlighted);
        face.clear();
        if (art) {
            if (lit) face.fillStyle(0xdca560, 0.52).fillRoundedRect(-width / 2 - 3, -height / 2 - 2, width + 6, height + 4, 8);
            art.setAlpha(enabled ? 1 : 0.53);
        } else {
            face.fillStyle(0x26171b).fillRoundedRect(-width / 2, -height / 2 + 3, width, height, 10);
            face.fillStyle(lit ? 0x89454a : 0x642836).fillRoundedRect(-width / 2, -height / 2, width, height, 10);
            face.lineStyle(2, lit ? 0xffd692 : 0xc89852).strokeRoundedRect(-width / 2 + 1, -height / 2 + 1, width - 2, height - 2, 9);
            face.setAlpha(enabled ? 1 : 0.53);
        }
        caption.setColor(lit ? UI_GOLD : UI_CREAM).setAlpha(enabled ? 1 : 0.69);
    }

    hit.on('pointerover', () => { hovered = true; paint(); });
    hit.on('pointerout', () => { hovered = false; paint(); });
    hit.on(event, press);
    const setState = (active = true, selected = false) => {
        enabled = active;
        highlighted = selected;
        if (enabled) hit.setInteractive({ cursor: 'var(--cursor-action)' });
        else { hit.disableInteractive(); hovered = false; }
        paint();
    };
    setState();
    /** Сузить место под подпись (например, если слева на кнопке иконка). */
    const fitTo = (width: number): void => { room = width; fit(); };
    return { caption, setState, fitTo };
}
