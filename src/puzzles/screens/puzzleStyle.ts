import { WEBGL, type GameObjects, type Scene, type Types } from 'phaser';
import { isPlaceholder } from '../../game/assets/placeholder';
import { UI_CREAM, UI_FONT, UI_GOLD, UI_INK } from '../../ui/canvasTheme';
import { isTouchDevice } from '../../ui/fullscreen';

/** Button art is a strip of this size: the ends keep their shape, the flat middle stretches (docs/UI_BUTTONS_CHATGPT.md). */
const PLATE_H = 118, PLATE_END = 48;
const RED = 'ui_btn_red', GOLD = 'ui_btn_gold';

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
    // Nine-slice needs WebGL; on a plain canvas and without the pictures the button is drawn below.
    const drawn = [RED, GOLD].every(key => scene.textures.exists(key) && !isPlaceholder(key)) && scene.sys.renderer.type === WEBGL;
    const plate = drawn ? scene.add.nineslice(x, y, RED, undefined, width * PLATE_H / height, PLATE_H, PLATE_END, PLATE_END).setScale(height / PLATE_H) : null;
    const touch = isTouchDevice();
    const caption = puzzleLabel(scene, x, y, value, touch ? Math.max(size, 30) : size);
    // Подпись не должна заходить на торцы кнопки: длинную ужимаем по ширине (и при каждом setText).
    // Подпись высокой кнопки ложится в две строки.
    const wrap = touch || height >= 90;
    let room = width - Math.max(40, plate ? height * .7 : 0);
    const fit = (): void => {
        // Wrap longer captions instead of shrinking them to a tiny single line.
        if (wrap) caption.setWordWrapWidth(Math.max(1, room));
        caption.setScale(Math.min(1, room / Math.max(1, caption.width), wrap ? (height - 24) / Math.max(1, caption.height) : 1));
    };
    const setText = caption.setText.bind(caption);
    caption.setText = (text: string | string[]) => { setText(text); fit(); return caption; };
    fit();
    layer.add([hit, face]);
    if (plate) layer.add(plate);
    layer.add(caption);

    let enabled = false;
    let highlighted = false;
    let hovered = false;
    function paint(): void {
        const lit = enabled && (hovered || highlighted);
        face.clear();
        if (plate) {
            plate.setTexture(lit ? GOLD : RED).setAlpha(enabled ? 1 : 0.62);
        } else {
            face.fillStyle(0x26171b).fillRoundedRect(-width / 2, -height / 2 + 3, width, height, 10);
            face.fillStyle(lit ? 0x89454a : 0x642836).fillRoundedRect(-width / 2, -height / 2, width, height, 10);
            face.lineStyle(2, lit ? 0xffd692 : 0xc89852).strokeRoundedRect(-width / 2 + 1, -height / 2 + 1, width - 2, height - 2, 9);
            face.setAlpha(enabled ? 1 : 0.53);
        }
        caption.setColor(lit && plate ? UI_INK : lit ? UI_GOLD : UI_CREAM).setStroke(lit && plate ? '#ffe9b8' : '#28151b', 2).setAlpha(enabled ? 1 : 0.69);
    }

    hit.on('pointerover', () => { hovered = true; paint(); });
    hit.on('pointerout', () => { hovered = false; paint(); });
    hit.on(event, press);
    const setState = (active = true, selected = false) => {
        if (enabled === active && highlighted === selected) return;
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
