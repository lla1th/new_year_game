import type { GameObjects, Scene } from 'phaser';
import type { LevelMap } from '../map/parseTiledMap';

// Координата опоры на исходном кадре. Прозрачный отступ у разных атласов отличается.
const BASELINES: Readonly<Record<string, number>> = {
    snowman: 368 / 384, snowman_cork: 368 / 384,
    pendulum: 365 / 384,
    sveta: 497 / 512,
    hmurych: 1, folga: 1, bar_guest: 1, balloon_boy: 1,
};

export function residentOriginY(name: string, fallback: number): number {
    return BASELINES[name] ?? fallback;
}

const SHADOW_KEY = '__character_contact_shadow';

export function characterLighting(map: LevelMap) {
    switch (map.background) {
        case 'bg_square':
            return { tint: 0xe2e4ff, shadow: 0x160e33, opacity: 0.84 };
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

// Пятно опоры задаётся только для предметов, которые стоят на поверхности.
// Для составного объекта достаточно одного пятна под задней частью.
const SUPPORT: Readonly<Record<string, readonly [width: number, height: number]>> = {
    prop_trash_bin: [1.13, 30], prop_clock_parts_sack: [1.28, 44], prop_clock_parts_empty: [1.28, 44],
    prop_home_sweets: [1.16, 20], prop_ksyusha_notebook: [1.12, 16], ITEM_TANGERINE: [1.22, 14],
    prop_bar_plush: [1.18, 32], prop_cabinet_loupe: [1.12, 12],
    prop_tower_cage_back: [1.15, 54], prop_golden_cage_open: [.88, 52],
    prop_nika_sleigh_back: [1.14, 54], prop_nika_sleigh_wreck: [1.14, 55],
    prop_stepladder: [1.15, 28], prop_box_s: [1.16, 26], prop_sleigh_streetlamp: [.58, 25],
    prop_shed_snowdrift: [1.04, 26], prop_fair_cocoa_counter: [1.08, 34], prop_fair_cocoa_counter_lit: [1.08, 34],
    train_bucket: [1.24, 36], train_feather: [1.24, 22], train_passenger_list: [1.24, 22], train_tea_order: [1.24, 22],
    train_napkin: [1.12, 10], train_dinner_ticket: [1.16, 10], train_cup: [1.08, 15], train_wrappers: [1.14, 13],
    train_watch_case: [1.16, 16], train_earplug_packet: [1.1, 13], train_slippers: [1.1, 23], express_stretcher: [1.05, 32],
};

export function groundProp(scene: Scene, background: string, key: string, sprite: GameObjects.Sprite, shadow: number) {
    if (background === 'bg_square') return;
    const support = SUPPORT[key];
    if (!support && key !== 'prop_nika_sleigh_front') return;
    if (key.startsWith('train_') || key === 'express_stretcher') {
        sprite.setTint(0xffeccd, 0xfff1dc, 0xe9c5ae, 0xe3c4b8);
        shadow = 0x270f25;
    } else if (background === 'bg_cave' || background === 'bg_station' || key.startsWith('prop_nika_sleigh')) {
        sprite.setTint(0xe4eaff, 0xffefda, 0xc1cdf0, 0xd4d8ec);
    } else if (key !== 'prop_shed_snowdrift' && !key.startsWith('prop_fair_cocoa')) {
        sprite.setTint(0xfff4e3, 0xffedd6, 0xe5ccbb, 0xf5dbbc);
    }
    if (!support) return;
    const [width, height] = support;
    const runners = key === 'prop_nika_sleigh_back';
    const contact = createContactShadow(scene, runners ? 0x24182c : shadow, sprite.displayWidth * width, Math.min(height, sprite.displayWidth * .32));
    // Полозья выше нижнего края прозрачного кадра и чуть наклонены к дороге.
    if (runners) contact.setOrigin(.53, .78).setAngle(2);
    return contact;
}

/** Мебель и пятно опоры перемещаются и скрываются вместе с актёром. */
export function groundWorkplace(scene: Scene, background: string, name: string, actor: GameObjects.Sprite) {
    const crate = background === 'bg_factory_hall' && name === 'marmeladych_chew';
    if (!crate) return;
    const group = scene.add.container(0, 0);
    const shadow = (y: number, w: number) => group.add(createContactShadow(scene, 0x240e26, w, w * 0.2)
        .setPosition(0, y).setVisible(true));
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
