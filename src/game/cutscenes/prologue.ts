import { GAME_HEIGHT, GAME_WIDTH } from '../data/types';
import { registerAnim, registerCutscene } from '../scenes/registry';
import { depthScaleAt } from '../systems/depthScale';
import { playVideo } from './video';

/**
 * Пролог: вступительный ролик «живой комикс» (`docs/cutscenes/INTRO.md`, файл `public/assets/video/intro.mp4`,
 * собирается `tools/cutscenes/render_intro.py`). Ролик кончается тем, что время встало и шпиц под диваном.
 */
registerCutscene('prologue_clock', async (scene, skipped) => {
    await playVideo('intro', skipped);
    scene.cameras.main.flash(300, 191, 227, 242);   // мир «замерзает» — вспышка цвета инея
}, { video: true });

/**
 * Выход на улицу: ролик «Бегом к Часовне» (`docs/cutscenes/CUTSCENES.md` §1, `public/assets/video/street.mp4`,
 * собирается `tools/cutscenes/render_street.py`): замерший город, шпиц тащит Ксюшу к Часовне.
 */
registerCutscene('prologue_street', async (_scene, skipped) => {
    await playVideo('street', skipped);
}, { video: true });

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
    } else {
        sp.setAlpha(0);
        await new Promise<void>(r => scene.tweens.add({ targets: sp, alpha: 1, duration: 400, onComplete: () => r() }));
    }
    // На знакомство шпиц встаёт перед Ксюшей, а не у неё под ногами; следовать начнёт с её первого шага.
    const stance = scene.map.points.spitz_intro;
    if (stance && sp.active) await scene.parkSpitz(stance);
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
