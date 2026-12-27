import type { GameObjects, Scene } from 'phaser';

// Привязка к нарисованной позе, а не времени с момента входа на экран.
const gestures = [
    { name: 'penguin', loop: 'penguin_sort_idle_loop', frame: 4, x: 18, y: -92, duration: 540 },
    { name: 'walrus', loop: 'walrus_tickets_idle_loop', frame: 3, x: 16, y: -151, duration: 1000 },
    { name: 'guest1', loop: 'fair_guest_1_cocoa_idle_loop', frame: 16, x: 45, y: -219, duration: 1350 },
    { name: 'marmeladych_chew', loop: 'marmeladych_chew_idle_loop', frame: 3, x: 46, y: -190, duration: 580 },
    { name: 'hmurych', loop: 'hmurych_idle_loop', frame: 3, x: 74, y: -287, duration: 910 },
];

export function buildResidentMotion(scene: Scene, sprites: Map<string, GameObjects.Sprite>) {
    const updates = gestures.flatMap(cue => {
        const actor = sprites.get(cue.name);
        if (!actor) return [];
        const ink = scene.add.graphics().setDepth(actor.depth + 0.1);
        let age = Infinity, held = false;
        return [(delta: number, quiet: boolean) => {
            const idle = actor.visible && actor.anims.currentAnim?.key === cue.loop;
            const pose = idle && Number(actor.anims.currentFrame?.textureFrame) === cue.frame;
            if (Number.isFinite(age)) ink.clear();
            if (!idle || quiet) age = Infinity;
            else if (pose && !held) {
                age = 0;
                ink.setPosition(actor.x + cue.x * actor.scaleX * (actor.flipX ? -1 : 1), actor.y + cue.y * actor.scaleY);
            }
            held = pose;
            if (age === Infinity) return;
            age += delta;
            if (age >= cue.duration) { age = Infinity; return; }
            const t = age / cue.duration;
            const fade = Math.sin(Math.PI * t);
            if (cue.name === 'walrus') {
                // Бумажный кружок вылетает из компостера и кувыркается.
                const x = -24 * t + 10 * Math.sin(12 * t), y = 176 * t * t - 45 * t;
                ink.fillStyle(0xffe7a5, fade).fillEllipse(x, y, 10, 2 + 7 * Math.abs(Math.cos(t * 14)));
            } else if (cue.name === 'marmeladych_chew') {
                for (let i = 0; i < 4; i++) {
                    ink.fillStyle(i % 2 ? 0xffdf83 : 0xb9dc48, fade)
                        .fillCircle((i * 17 - 8) * t, 106 * t * t - (i % 3 + 1) * 13 * t, 2 + i % 2);
                }
            } else if (cue.name === 'guest1') {
                // Выдох после глотка какао.
                for (let i = 0; i < 5; i++) {
                    ink.fillStyle(0xfff1dc, 0.14 * fade)
                        .fillCircle(t * (36 + 9 * i), -t * (45 + 13 * Math.sin(i)), 4 + 11 * t);
                }
            } else if (cue.name === 'hmurych') {
                // Сонный выдох над стойкой.
                ink.lineStyle(3, 0xffedb5, fade * 0.85);
                for (let i = 0; i < 2; i++) {
                    const x = 26 * t + i * 19, y = -42 * t - 22 * i, r = 9 + 4 * i;
                    ink.lineBetween(x, y, x + r, y).lineBetween(x + r, y, x, y + r).lineBetween(x, y + r, x + r, y + r);
                }
            } else {
                // Блик на письме, когда Сплетников прищуривается.
                const r = 9 * fade;
                ink.lineStyle(2, 0xfff9c4, fade).lineBetween(-r, 0, r, 0).lineBetween(0, -r, 0, r);
            }
        }];
    });
    if (!updates.length) return;
    const preference = typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)') : undefined;
    return (delta: number, busy: boolean) => {
        for (const update of updates) update(delta, busy || !!preference?.matches);
    };
}
