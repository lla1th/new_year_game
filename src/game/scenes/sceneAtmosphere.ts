import type { Scene } from 'phaser';
import type { LevelMap } from '../map/parseTiledMap';
import { FROST_TINT } from '../systems/frozen';
import { createContactShadow } from './characterGrounding';

// Координаты источников света на игровых фонах. Блики лежат позади игровых объектов.
const lights: Record<string, [number, number, number][]> = {
    bg_apartment: [[448, 394, 410], [588, 670, 290]],
    bg_street_home: [[264, 396, 300], [675, 562, 370], [1560, 352, 185]],
    bg_tower_mechanism: [[250, 254, 380], [1196, 336, 860], [1700, 298, 340]],
    bg_train_dining: [[762, 161, 360], [1255, 161, 360], [1842, 161, 360], [2500, 161, 360]],
    bg_train_corridor: [[478, 194, 340], [970, 194, 340], [1424, 194, 340]],
};

function streetFigures(scene: Scene) {
    const group = scene.add.container(0, 0).setDepth(710);
    // Те же три области s02_statues, что в render_street, в половинном разрешении.
    const texture = scene.textures.get('street_statues');
    const figures = [
        ['sweeper', 20, 45, 220, 425, 728, 832, 0.65],
        ['sled', 257, 150, 198, 230, 1070, 770, 0.55],
        ['gift', 475, 55, 275, 420, 1306, 715, 0.4],
    ] as const;
    for (const [id, left, top, w, h, x, y, scale] of figures) {
        if (!texture.has(id)) texture.add(id, 0, left, top, w, h);
        const shadow = createContactShadow(scene, 0x241938, 240 * scale, 48 * scale);
        group.add(shadow.setPosition(x, y - 6).setVisible(true).setAlpha(0.72));
        group.add(scene.add.image(x, y, texture, id).setOrigin(0.5, 1).setScale(scale).setTint(FROST_TINT));
    }
    group.add(scene.add.image(1070, 246, 'street_crow').setScale(0.64).setTint(FROST_TINT));
    return group;
}

export function buildAtmosphere(scene: Scene, map: LevelMap) {
    for (const [x, y, diameter] of lights[map.background] ?? []) {
        createContactShadow(scene, 0xffa13d, diameter, diameter).setPosition(x, y)
            .setDepth(0).setBlendMode('ADD').setAlpha(0.22).setVisible(true);
    }
    if (map.footsteps !== 'snow') return;
    const street = map.background === 'bg_street_home' && scene.textures.exists('street_statues')
        && scene.textures.exists('street_crow') ? streetFigures(scene) : undefined;
    // Снег остановлен вместе с часами. Один слой на всю карту, без обновления на каждом кадре.
    const snow = scene.add.graphics().setDepth(720);
    for (let i = 1; i < map.widthPx / 22; i++) {
        const x = (i * 733) % map.widthPx;
        const y = (i * i * 31 + i * 197) % 894;
        const r = 1 + i % 4;
        snow.fillStyle(0xc0eaff, 0.14).fillCircle(x, y, r * 2);
        snow.fillStyle(0xecfaff, 0.72).fillCircle(x, y, r * 0.72);
        if (i % 9 === 0) {
            snow.lineStyle(1.6, 0xd7f6ff, 0.85);
            for (let j = 0; j < 3; j++) {
                const dx = Math.cos(j * Math.PI / 3) * 8, dy = Math.sin(j * Math.PI / 3) * 8;
                snow.lineBetween(x - dx, y - dy, x + dx, y + dy);
            }
        }
    }
    return (midnight: boolean, fairLit: boolean) => {
        street?.setVisible(!midnight);
        snow.setVisible(!midnight && !(fairLit && map.background.startsWith('bg_fair_')));
    };
}
