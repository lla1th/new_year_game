import { BlendModes, TintModes, type GameObjects, type Scene } from 'phaser';

/** Холодный цвет контура Призрака М. — чтобы вспышка у шпица читалась как «это был он». */
const ICE = 0xbfe6ff;
const ICE_DEEP = 0x6fb8ff;
const AURA_MS = 1800;
const AURA_PULSES = 3;
const SPARKS = 12;

/** Копия кадра героя, залитая цветом: держится на нём, пока идёт эффект. */
function silhouetteOf (scene: Scene, hero: GameObjects.Sprite, color: number): GameObjects.Sprite
{
    return scene.add.sprite(hero.x, hero.y, hero.texture.key, hero.frame.name)
        .setOrigin(hero.originX, hero.originY).setScale(hero.scaleX, hero.scaleY).setFlipX(hero.flipX)
        .setTint(color).setTintMode(TintModes.FILL).setBlendMode(BlendModes.ADD).setAlpha(0);
}

function follow (copy: GameObjects.Sprite, hero: GameObjects.Sprite, grow: number, rise = 0): void
{
    if (!hero.active) return;
    if (copy.frame.name !== hero.frame.name) copy.setFrame(hero.frame.name);
    copy.setPosition(hero.x, hero.y - rise).setFlipX(hero.flipX)
        .setScale(hero.scaleX * grow, hero.scaleY * grow);
}

/** Четырёхлучевая искорка-снежинка вокруг (0, 0). */
function spark (scene: Scene, size: number, depth: number): GameObjects.Graphics
{
    const g = scene.add.graphics().setDepth(depth).setBlendMode(BlendModes.ADD);
    const r = size, w = size * 0.28;
    const points: [number, number][] = [[0, -r], [w, -w], [r, 0], [w, w], [0, r], [-w, w], [-r, 0], [-w, -w]];
    g.fillStyle(0xffffff, 1).beginPath();
    points.forEach(([x, y], i) => i === 0 ? g.moveTo(x, y) : g.lineTo(x, y));
    g.closePath().fillPath();
    g.fillStyle(ICE, 0.55).fillCircle(0, 0, size * 0.55);
    return g;
}

/**
 * Пойман Призрак М.: герой (обычно шпиц) на миг «ловит» его холод —
 * ледяная аура пульсирует по контуру, из него вверх уходит прозрачный двойник,
 * у лап расходятся кольца инея, вокруг головы вспыхивают искры.
 */
export function ghostCaughtFlair (scene: Scene, hero: GameObjects.Sprite, headY: number, topDepth: number): void
{
    const depth = hero.depth;
    const feet = { x: hero.x, y: hero.y };
    const size = Math.abs(hero.displayHeight);

    // Аура по контуру: три ледяных вдоха.
    const aura = silhouetteOf(scene, hero, ICE).setDepth(depth + 0.2);
    let t = 0;
    scene.tweens.addCounter({
        from: 0, to: 1, duration: AURA_MS, ease: 'Linear',
        onUpdate: tw => {
            t = tw.getValue() ?? 0;
            const pulse = Math.sin(t * Math.PI * AURA_PULSES) ** 2;
            follow(aura, hero, 1 + 0.05 * pulse);
            aura.setAlpha(0.6 * pulse * (1 - t * 0.5));
        },
        onComplete: () => aura.destroy(),
    });

    // Двойник-«дух» выходит из героя вверх и тает.
    const echo = silhouetteOf(scene, hero, ICE_DEEP).setDepth(depth + 0.3);
    scene.tweens.addCounter({
        from: 0, to: 1, duration: 1100, delay: 120, ease: 'Sine.easeOut',
        onUpdate: tw => {
            const k = tw.getValue() ?? 0;
            follow(echo, hero, 1 + 0.3 * k, size * 0.35 * k);
            echo.setAlpha(0.55 * (1 - k));
        },
        onComplete: () => echo.destroy(),
    });

    // Кольца инея у лап (на полу, поверх тени).
    for (let i = 0; i < 3; i++) {
        const ring = scene.add.graphics().setPosition(feet.x, feet.y).setDepth(depth - 0.4)
            .setBlendMode(BlendModes.ADD).setAlpha(0).setScale(0.25);
        const rx = Math.max(60, size * 0.45);
        ring.lineStyle(5, ICE, 1).strokeEllipse(0, 0, rx * 2, rx * 0.56);
        ring.lineStyle(2, 0xffffff, 0.9).strokeEllipse(0, 0, rx * 1.7, rx * 0.46);
        scene.tweens.add({
            targets: ring, scale: 1.5, delay: i * 220, duration: 900, ease: 'Cubic.easeOut',
            onStart: () => ring.setAlpha(0.9),
            onUpdate: tw => ring.setAlpha(0.9 * (1 - tw.progress)),
            onComplete: () => ring.destroy(),
        });
    }

    // Искры-снежинки разлетаются от головы и оседают.
    const head = { x: hero.x, y: headY + size * 0.12 };
    for (let i = 0; i < SPARKS; i++) {
        const angle = (i / SPARKS) * Math.PI * 2 + Math.random() * 0.4;
        const dist = size * (0.35 + Math.random() * 0.35);
        const s = spark(scene, 7 + Math.random() * 7, topDepth).setPosition(head.x, head.y).setScale(0.2).setAlpha(0);
        scene.tweens.add({
            targets: s,
            x: head.x + Math.cos(angle) * dist,
            y: head.y + Math.sin(angle) * dist * 0.7,
            scale: 1, alpha: 1, angle: 90 + Math.random() * 90,
            delay: 60 + Math.random() * 160, duration: 420, ease: 'Back.easeOut',
            onComplete: () => scene.tweens.add({
                targets: s, y: s.y + 40, alpha: 0, scale: 0.4, angle: s.angle + 90,
                delay: 250 + Math.random() * 300, duration: 600, ease: 'Sine.easeIn',
                onComplete: () => s.destroy(),
            }),
        });
    }
}
