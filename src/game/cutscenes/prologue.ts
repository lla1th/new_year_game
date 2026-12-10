import { GAME_HEIGHT, GAME_WIDTH } from '../data/types';
import { getGameData } from '../data/gameData';
import type { LevelScene } from '../scenes/LevelScene';
import { registerAnim, registerCutscene } from '../scenes/registry';
import { depthScaleAt } from '../systems/depthScale';
import { canvasLabel } from '../../ui/canvasTheme';
import { playVideo } from './video';

const CAPTION_DEPTH = 950_000;

/** Крупная подпись по центру: появляется, держится, исчезает; пропуск обрывает ожидание. */
async function caption (scene: LevelScene, text: string, holdMs: number, skipped: Promise<void>): Promise<void>
{
    const t = scene.add.text(GAME_WIDTH / 2, GAME_HEIGHT * 0.35, text, {
        ...canvasLabel, fontSize: '72px', stroke: '#241523', strokeThickness: 8,
    }).setOrigin(0.5).setDepth(CAPTION_DEPTH).setAlpha(0);
    scene.tweens.add({ targets: t, alpha: 1, duration: 400 });
    await Promise.race([new Promise<void>(r => scene.time.delayedCall(holdMs, r)), skipped]);
    t.destroy();
}

/**
 * Пролог: вступительный ролик «живой комикс» (`docs/cutscenes/INTRO.md`, файл `public/assets/video/intro.mp4`,
 * собирается `tools/cutscenes/render_intro.py`). Ролик кончается тем, что время встало и шпиц под диваном.
 */
registerCutscene('prologue_clock', async (scene, skipped) => {
    await playVideo('intro', skipped);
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
    const { sofa_spitz_hidden, sofa_spitz_edge, sofa_spitz_rug, spitz_spawn } = scene.map.points;
    const landing = spitz_spawn ?? { x: GAME_WIDTH / 2, y: GAME_HEIGHT * 0.7 };
    const sp = scene.showSpitz(landing);
    if (sofa_spitz_hidden && sofa_spitz_edge && sofa_spitz_rug && scene.hasSpitzAction('crawlOut')) {
        // The first two poses are under the sofa lip, the last two are in front of it.
        const supports = [sofa_spitz_hidden, sofa_spitz_edge, sofa_spitz_rug, landing];
        const setSupport = (p: typeof landing) => {
            sp.setPosition(p.x, p.y).setDepth(p.y).setScale(depthScaleAt(scene.map.depthScale, p));
        };
        const onFrame = (_anim: unknown, frame: { index: number }) => {
            const support = supports[frame.index - 1];
            if (support) setSupport(support);
        };
        setSupport(sofa_spitz_hidden);
        sp.on('animationupdate', onFrame);
        await scene.playSpitzAction(sp, 'crawlOut');
        sp.off('animationupdate', onFrame);
        if (sp.active) setSupport(landing);
        return;
    }
    sp.setAlpha(0);
    await new Promise<void>(r => scene.tweens.add({ targets: sp, alpha: 1, duration: 400, onComplete: () => r() }));
});

registerAnim('spitz_sneeze', async scene => {
    const p = scene.map.points.sofa_spitz_hidden;
    if (!p || !scene.hasSpitzAction('sneeze')) {
        scene.playSfx('sfx_spitz_sneeze');
        return;
    }
    const glimpse = scene.createSpitzSprite(p).setDepth(p.y);
    const sneezeOnClosedEyes = (_anim: unknown, frame: { index: number }) => {
        if (frame.index !== 3) return;
        glimpse.off('animationupdate', sneezeOnClosedEyes);
        scene.playSfx('sfx_spitz_sneeze');
    };
    glimpse.on('animationupdate', sneezeOnClosedEyes);
    await scene.playSpitzAction(glimpse, 'sneeze');
    if (glimpse.active) glimpse.destroy();
});

registerAnim('spitz_bark', async scene => {
    scene.playSfx('sfx_spitz_bark');
    if (scene.spitz?.visible) await scene.playSpitzAction(scene.spitz, 'bark');
});
