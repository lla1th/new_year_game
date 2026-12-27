<script setup lang="ts">
import { computed, onUnmounted, ref } from 'vue';
import { getGameData } from '../game/data/gameData';
import { ACHIEVEMENTS, comicImage, type Achievement } from '../game/achievements/achievements';
import { album, comicsOpen, markAllSeen, markSeen, secretHidden } from '../game/achievements/album';
import { useMissingComics } from '../game/achievements/useMissingComics';
import ComicViewer from './ComicViewer.vue';

/** Альбом комиксов: ачивки сеткой, открытая ачивка — комикс по панелям (`ComicViewer`). */
const t = (k: string) => getGameData()!.texts.t(k);
const open = ref<Achievement | null>(null);
const missing = useMissingComics();
const unlockedCount = computed(() => album.unlocked.length);
const isOpen = (a: Achievement) => album.unlocked.includes(a.id);
const comics = computed(comicsOpen);
// Пока комиксы закрыты, точка «новое» значит лишь новую ачивку: увидел страницу — отметка снята.
onUnmounted(() => { if (!comics.value) markAllSeen(); });

function show (a: Achievement) {
    if (!comics.value || !isOpen(a)) return;
    open.value = a;
    markSeen(a.id);
}
</script>

<template>
    <div class="album" data-test="album">
        <template v-if="!open">
            <p class="counter" data-test="album-count">{{ t(comics ? 'album.counter' : 'ach.page.counter') }} {{ unlockedCount }} / {{ ACHIEVEMENTS.length }}</p>
            <p v-if="!comics" class="spoiler" data-test="album-spoiler">{{ t('album.afterGame') }}</p>
            <div class="grid">
                <button v-for="a in ACHIEVEMENTS" :key="a.id" class="card" :class="{ locked: !isOpen(a), fresh: album.fresh.includes(a.id) }"
                    :disabled="!comics || !isOpen(a)" :data-test="`album-${a.id}`" @click="show(a)">
                    <span class="thumb">
                        <span v-if="!isOpen(a)" class="lock" aria-hidden="true">?</span>
                        <span v-else-if="!comics" class="lock" aria-hidden="true">★</span>
                        <span v-else-if="missing.has(a.id)" class="sketch" aria-hidden="true">✎</span>
                        <img v-else :src="comicImage(a.id)" alt="" decoding="async" draggable="false" />
                    </span>
                    <b>{{ secretHidden(a) ? t('album.secret') : t(`ach.${a.id}.title`) }}</b>
                    <small>{{ isOpen(a) && comics ? t(`comic.${a.id}.title`) : secretHidden(a) ? t('album.secretHow') : t(`ach.${a.id}.how`) }}</small>
                </button>
            </div>
        </template>
        <ComicViewer v-else :key="open.id" :id="open.id" :missing="missing.has(open.id)" :back-label="t('album.back')" @select="show" @back="open = null" />
    </div>
</template>

<style scoped>
.album { height: 100%; display: flex; flex-direction: column; }
.spoiler { margin: calc(-1 * var(--ui-space-16)) 0 var(--ui-space-24); font-size: 26px; color: #855548; }
.counter { margin: 0 0 var(--ui-space-24); font-size: 32px; color: var(--ui-wine-ink); }
.grid { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: var(--ui-space-24); }
.card { position: relative; display: flex; flex-direction: column; gap: 6px; min-height: 280px; padding: 10px 10px 14px; text-align: left; color: var(--ui-ink); background: #fff8e6; border: 3px solid #c79973; border-radius: 10px; box-shadow: 0 3px 10px #70432633; }
.card:not(:disabled):hover { background: #fff2cf; transform: rotate(-1deg); }
.card.locked { background: #ead7b6; border-style: dashed; color: #7b5a48; }
.card.fresh::after { content: ''; position: absolute; top: -8px; right: -8px; width: 26px; height: 26px; border-radius: 50%; background: #d8434f; border: 3px solid var(--ui-paper); }
.thumb { display: flex; align-items: center; justify-content: center; aspect-ratio: 3 / 2; background: #e3c9a3; border-radius: 4px; overflow: hidden; }
.thumb img { display: block; width: 100%; height: 100%; object-fit: cover; }
.lock { font-size: 72px; opacity: .45; }
.sketch { font-size: 56px; opacity: .55; }
.card b { font-size: 25px; line-height: 1.15; }
.card small { font-size: 21px; line-height: 1.2; opacity: .85; }
@media (pointer: coarse) and (orientation: landscape) and (max-height: 600px) {
    .grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    .spoiler, .card small { font-size: var(--mobile-small); }
    .card b, .counter { font-size: var(--mobile-text); }
}
</style>
