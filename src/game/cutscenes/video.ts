import { bus } from '../../events';
import { getAudio } from '../audio/AudioManager';

/**
 * Показать ролик-катсцену (`public/assets/video/<id>.mp4`) поверх сцены и дождаться конца.
 * Ролик рисует Vue (`ui/VideoOverlay.vue`); игра ждёт `video:done`: досмотрели, пропустили или файл не загрузился.
 * У ролика свой звук: музыка и фон уровня сначала плавно гаснут, потом начинается ролик, после него они нарастают.
 */
export async function playVideo (id: string, skipped?: Promise<void>): Promise<void>
{
    const audio = getAudio();
    audio?.setMuted(true);
    try {
        const wait = audio?.untilSilent() ?? 0;
        if (wait > 0) {
            const cut = await Promise.race([
                new Promise<false>(resolve => { setTimeout(() => resolve(false), wait); }),
                ...(skipped ? [skipped.then(() => true)] : []),
            ]);
            if (cut) return;
        }
        audio?.finishFilmFade();
        await new Promise<void>(resolve => {
            let finished = false;
            const finish = () => {
                if (finished) return;
                finished = true;
                off();
                resolve();
            };
            const off = bus.on('video:done', finish);
            void skipped?.then(() => {
                if (finished) return;
                bus.emit('video:stop');
                finish();
            });
            bus.emit('video:play', { id });
        });
    } finally {
        audio?.setMuted(false);
    }
}
