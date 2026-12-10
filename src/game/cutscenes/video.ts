import { bus } from '../../events';
import { getAudio } from '../audio/AudioManager';

/**
 * Показать ролик-катсцену (`public/assets/video/<id>.mp4`) поверх сцены и дождаться конца.
 * Ролик рисует Vue (`ui/VideoOverlay.vue`); игра ждёт `video:done`: досмотрели, пропустили или файл не загрузился.
 * Пока идёт ролик, музыка и фон уровня молчат: у ролика свой звук.
 */
export async function playVideo (id: string, skipped?: Promise<void>): Promise<void>
{
    const audio = getAudio();
    audio?.setMuted(true);
    try {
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
