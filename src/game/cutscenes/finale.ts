import { bus } from '../../events';
import { playVisualOnce } from '../assets/anims';
import { registerAnim } from '../scenes/registry';

/** Ксюша берёт Василису на руки — слёзы размораживают её (кадры vasilisa_in_arms, `docs/CASE_FILE.md` §7). */
registerAnim('vasilisa_thaw', async scene => {
    const sprite = scene.getSprite('vasilisa');
    if (!sprite?.visible || !scene.anims.exists('vasilisa_in_arms_once')) return;
    const scale = sprite.scale;
    sprite.setScale(scale * (256 / 384));   // кадры «на руках» крупнее обычных (384 против 256)
    try {
        await playVisualOnce(sprite, 'vasilisa_in_arms_once', 'vasilisa_idle_loop');
    } finally {
        if (sprite.active) sprite.setScale(scale);
    }
});

/** Финал: карточка с поздравлением автора, затем титры и возврат в меню. */
registerAnim('finale_ending', async () => {
    const off = bus.on('ending:post', () => { off(); bus.emit('ending:done'); });
    bus.emit('ending:card');
});
