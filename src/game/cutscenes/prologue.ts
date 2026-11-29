import { GAME_HEIGHT, GAME_WIDTH } from '../data/types';
import { getGameData } from '../data/gameData';
import type { LevelScene } from '../scenes/LevelScene';
import { registerAnim, registerCutscene } from '../scenes/registry';

const CAPTION_DEPTH = 950_000;

/** Крупная подпись по центру: появляется, держится, исчезает; пропуск обрывает ожидание. */
async function caption (scene: LevelScene, text: string, holdMs: number, skipped: Promise<void>): Promise<void>
{
    const t = scene.add.text(GAME_WIDTH / 2, GAME_HEIGHT * 0.35, text, {
        fontFamily: 'Georgia, serif', fontSize: '72px', color: '#ffffff', stroke: '#1a1414', strokeThickness: 8,
    }).setOrigin(0.5).setDepth(CAPTION_DEPTH).setAlpha(0);
    scene.tweens.add({ targets: t, alpha: 1, duration: 400 });
    await Promise.race([new Promise<void>(r => scene.time.delayedCall(holdMs, r)), skipped]);
    t.destroy();
}

/** Пролог: часы замирают на 23:59 (`docs/MAIN_STORY.md` п. 1). Графика — по мере готовности ассетов. */
registerCutscene('prologue_clock', async (scene, skipped) => {
    scene.playSfx('sfx_clock_tick');
    await caption(scene, '31 декабря, 23:59', 2200, skipped);
    scene.cameras.main.flash(300, 191, 227, 242);   // мир «замерзает» — вспышка цвета инея
});

/** Выход на улицу: замерший город, шпиц тянет к Часовне (`docs/MAIN_STORY.md` п. 5). */
registerCutscene('prologue_street', async (scene, skipped) => {
    const t = (k: string) => getGameData()?.texts.t(k) ?? k;
    await caption(scene, t('home.street.cut.1'), 1600, skipped);
    await caption(scene, t('home.street.cut.2'), 1600, skipped);
});

/** Шпиц вылезает из-под дивана и становится напарником (точка spitz_spawn квартиры). */
registerAnim('spitz_out', async scene => {
    const p = scene.map.points.spitz_spawn ?? { x: GAME_WIDTH / 2, y: GAME_HEIGHT * 0.7 };
    const sp = scene.showSpitz(p).setAlpha(0);
    await new Promise<void>(r => scene.tweens.add({ targets: sp, alpha: 1, y: p.y, duration: 400, onComplete: () => r() }));
});
