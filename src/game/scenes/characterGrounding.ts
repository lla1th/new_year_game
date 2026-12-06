import type { Scene } from 'phaser';
import type { LevelMap } from '../map/parseTiledMap';

const SHADOW_KEY = '__character_contact_shadow';

export function characterLighting(map: LevelMap) {
    switch (map.background) {
        case 'bg_cave':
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
