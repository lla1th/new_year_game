import { playVisualOnce } from '../assets/anims';
import { registerAnim } from '../scenes/registry';

const IDLE = 'sveta_idle_loop';
const PLACE_STAR = 'sveta_star_once';
const STAR_POSE_ORIGIN_Y = 506 / 512;

registerAnim('sveta_star', async scene => {
    const sveta = scene.getSprite('sveta');
    if (!sveta?.visible || !scene.anims.exists(IDLE) || !scene.anims.exists(PLACE_STAR)) return;
    const origin = sveta.originY;
    const treeStar = scene.getSprite('tree_star');
    const revealAtRelease = (_animation: unknown, frame: { index: number }) => {
        if (frame.index >= 5) treeStar?.setVisible(true);
    };
    sveta.setOrigin(0.5, STAR_POSE_ORIGIN_Y);
    sveta.on('animationupdate', revealAtRelease);
    try {
        await playVisualOnce(sveta, PLACE_STAR, IDLE);
    } finally {
        if (sveta.active) {
            sveta.off('animationupdate', revealAtRelease);
            sveta.setOrigin(0.5, origin);
        }
    }
});
