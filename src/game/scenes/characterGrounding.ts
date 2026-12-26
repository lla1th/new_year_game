import type { GameObjects, Scene } from 'phaser';
import type { LevelMap } from '../map/parseTiledMap';

const SHADOW_KEY = '__character_contact_shadow';

// Доли ширины спрайта от середины нижнего края. Отдельные пятна под опорами
// сохраняют просвет под тележкой и между ногами приезжих.
type Footprint = [x: number, y: number, width: number, height: number, alpha: number];
const squareProps: Partial<Record<string, { light: number; shade: number; shadows: Footprint[] }>> = {
    square_cocoa_cart: {
        light: 0xffefda, shade: 0xc3cef6,
        shadows: [[0.05, -0.02, 1.16, 0.23, 0.67], [-0.15, -0.01, 0.34, 0.075, 1], [0.28, -0.01, 0.34, 0.075, 1]],
    },
    square_gift_sled: {
        light: 0xffe6c6, shade: 0xe7d5e6,
        shadows: [[0, -0.07, 1.23, 0.29, 0.8], [0.025, -0.06, 0.98, 0.086, 1], [-0.36, -0.01, 0.31, 0.05, 0.85]],
    },
    square_travellers: {
        light: 0xe6e8ff, shade: 0xc5ccef,
        shadows: [[-0.18, -0.016, 0.62, 0.17, 1], [0.28, -0.014, 0.41, 0.12, 1]],
    },
    square_crowd_back: {
        light: 0xffefdc, shade: 0xb5c4ee,
        shadows: [[0, -0.01, 1.34, 0.15, 0.76],
            ...[-0.41, -0.285, -0.165, -0.01, 0.15, 0.275, 0.405].map((x): Footprint => [x, -0.007, 0.21, 0.048, 1])],
    },
};

export function groundSquareProp(scene: Scene, sprite: GameObjects.Sprite, texture: string) {
    const spec = squareProps[texture];
    if (!spec) return;
    sprite.setTint(spec.light, spec.light, spec.shade, spec.shade);
    const w = sprite.displayWidth;
    const group = scene.add.container(0, 0).setVisible(false);
    if (texture === 'square_cocoa_cart') {
        // Отсвет подвесного фонаря на булыжниках справа от колеса.
        group.add(createContactShadow(scene, 0xff982e, w * 1.25, w * 0.41)
            .setPosition(w * 0.35, -w * 0.09).setBlendMode('ADD').setAlpha(0.55).setVisible(true));
    }
    for (const [x, y, width, height, alpha] of spec.shadows) {
        group.add(createContactShadow(scene, 0x190f32, width * w, height * w)
            .setPosition(x * w, y * w).setAlpha(alpha).setVisible(true));
    }
    return group;
}

export function characterLighting(map: LevelMap) {
    switch (map.background) {
        case 'bg_sorting':
        case 'bg_press':
            return { tint: 0xffedd7, shadow: 0x502331, opacity: 0.56 };
        case 'bg_pond':
            return { tint: 0xe7eeff, shadow: 0x3c477f, opacity: 0.43 };
        case 'bg_cave':
            return { tint: 0xeee0df, shadow: 0x20172e, opacity: 0.65 };
        case 'bg_factory_hall':
        case 'bg_factory_storage':
            return { tint: 0xcddbe3, shadow: 0x202c40, opacity: 0.58 };
        case 'bg_station':
            return { tint: 0xd4e0fa, shadow: 0x243650, opacity: 0.52 };
        default:
            return map.footsteps === 'snow'
                ? { tint: 0xd4e0fa, shadow: 0x344c70, opacity: 0.54 }
                : { tint: 0xf2e5d7, shadow: 0x39263a, opacity: 0.62 };
    }
}

/** Мебель и пятно опоры перемещаются и скрываются вместе с актёром. */
export function groundWorkplace(scene: Scene, background: string, name: string, actor: GameObjects.Sprite) {
    const desk = background === 'bg_sorting' && name === 'penguin';
    const proof = background === 'bg_press' && name === 'crow';
    const crate = background === 'bg_factory_hall' && name === 'marmeladych_chew';
    if (!desk && !proof && !crate) return;
    const group = scene.add.container(0, 0);
    const shadow = (y: number, w: number) => group.add(createContactShadow(scene, 0x240e26, w, w * 0.2)
        .setPosition(0, y).setVisible(true));
    if (desk) {
        shadow(-24, 152);
        actor.setTint(0xeeedff, 0xffeed9, 0xffdcb3, 0xffd8ad);
    } else if (proof) {
        shadow(20, 162);
        const pages = scene.add.graphics();
        for (let i = 0; i < 4; i++) {
            const x = -58 + [0, -6, 4, -2][i], y = 12 - i * 7;
            pages.fillStyle(0x592c28).fillRoundedRect(x, y, 117, 10, 3);
            pages.fillStyle(0xffda99).fillRoundedRect(x + 2, y + 1, 113, 6, 2);
            pages.fillStyle(0xbe8855).fillRect(x + 5, y + 4, 76, 1);
        }
        group.add(pages);
        shadow(-7, 85);
        actor.setTint(0xffedd0, 0xe4eaff, 0xffd396, 0xeec193);
    } else {
        shadow(4, 235);
        const box = scene.add.graphics();
        box.fillStyle(0x3c1a21).fillRoundedRect(-76, -85, 152, 90, 6);
        for (let j = 0; j < 3; j++) {
            const y = -80 + j * 27;
            box.fillStyle(0x974524).fillRect(-72, y, 144, 24);
            box.fillStyle(0xde8338).fillRect(-72, y, 144, 4);
            box.fillStyle(0x59221b).fillRect(-60, y + 15, 54 + j * 11, 2);
        }
        for (const x of [-65, 65]) {
            box.fillStyle(0x632820).fillRect(x - 9, -81, 18, 83);
            box.fillStyle(0xc97330).fillRect(x - 7, -81, 14, 81);
            for (const y of [-70, -9]) box.fillStyle(0x43222a).fillCircle(x, y, 3);
        }
        box.fillStyle(0xf4a94b).fillRoundedRect(-77, -84, 154, 7, 3);
        group.add(box);
        shadow(-78, 162);
        actor.setTint(0xffe6bc, 0xf6e2cd, 0xe8c5a6, 0xd1c4cb);
    }
    return group;
}

export function createContactShadow(scene: Scene, color: number, width = 128, height = width) {
    if (!scene.textures.exists(SHADOW_KEY)) {
        const texture = scene.textures.createCanvas(SHADOW_KEY, 128, 128);
        if (!texture) throw new Error('Unable to create the character shadow texture');
        const gradient = texture.context.createRadialGradient(64, 64, 0, 64, 64, 64);
        gradient.addColorStop(0, 'rgba(255,255,255,0.96)');
        gradient.addColorStop(0.35, 'rgba(255,255,255,0.65)');
        gradient.addColorStop(0.72, 'rgba(255,255,255,0.17)');
        gradient.addColorStop(1, 'rgba(255,255,255,0)');
        texture.context.fillStyle = gradient;
        texture.context.fillRect(0, 0, 128, 128);
        texture.refresh();
    }
    return scene.add.image(0, 0, SHADOW_KEY)
        .setDisplaySize(width, height)
        .setTint(color)
        .setVisible(false);
}
