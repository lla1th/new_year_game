import { ref, watch } from 'vue';
import { album } from './album';
import { comicImage } from './achievements';

/** Картинки комиксов приходят от автора постепенно: id открытых ачивок, у которых картинки ещё нет. */
export function useMissingComics () {
    const missing = ref(new Set<string>());
    watch(() => album.unlocked.slice(), ids => {
        for (const id of ids) {
            if (missing.value.has(id)) continue;
            const img = new Image();
            img.onerror = () => { missing.value = new Set(missing.value).add(id); };
            img.src = comicImage(id);
        }
    }, { immediate: true });
    return missing;
}
