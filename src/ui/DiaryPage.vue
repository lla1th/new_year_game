<script setup lang="ts">
import { vGameScroll } from './gameScroll';
import { getGameData } from '../game/data/gameData';
import type { NotebookView } from '../game/notebook/view';

defineProps<{
    side: 'journal' | 'illustrated';
    entry?: NotebookView['diary'][number];
}>();

const t = (key: string) => getGameData()!.texts.t(key);
const imageRoot = `${import.meta.env.BASE_URL}assets/img/diary/`;
</script>

<template>
    <article v-if="side === 'journal'" v-game-scroll class="page journal">
        <p class="date">{{ t('notebook.diary.eyebrow') }}</p>
        <template v-if="entry">
            <h2 data-test="diary-entry-title">{{ t(`notebook.diary.${entry.id}.title`) }}</h2>
            <p class="entry" data-test="diary-entry-text">{{ t(`notebook.diary.${entry.id}.text`) }}</p>
        </template>
        <p v-else class="entry">{{ t('notebook.diary.empty') }}</p>
    </article>
    <div v-else class="page illustrated">
        <figure v-if="entry" class="picture">
            <img :src="`${imageRoot}${entry.image}`" alt="" />
        </figure>
    </div>
</template>

<style scoped>
.page { min-width: 0; min-height: 0; margin: 0; overflow: auto; background-color: var(--ui-paper); }
.journal { padding: var(--ui-space-48) 56px var(--ui-space-32); background: linear-gradient(90deg, transparent 93%, #a879593b), var(--ui-paper); }
.illustrated { display: flex; flex-direction: column; justify-content: center; padding: 44px 60px; background: linear-gradient(90deg, #8b5a493f, transparent 7%, #d2a77532), var(--ui-paper); }
.date { margin: 0 0 var(--ui-space-24); color: #855548; font-size: 28px; letter-spacing: 1px; }
.journal h2 { margin: 0 0 var(--ui-space-32); color: var(--ui-wine-ink); font-weight: 750; font-variation-settings: var(--ui-display-style); font-size: 50px; text-wrap: balance; }
.entry { margin: 0; font: 500 36px/48px var(--ui-font); overflow-wrap: break-word; background: repeating-linear-gradient(transparent 0 47px, #b9957442 47px 48px); }
.picture { margin: 0; padding: 13px 13px 28px; background: #fff8e6; box-shadow: 0 3px 15px #70432655; transform: rotate(2deg); }
.picture img { display: block; width: 100%; aspect-ratio: 16 / 10; object-fit: cover; filter: saturate(.86) sepia(.12); }
@media (pointer: coarse) and (orientation: landscape) and (max-height: 600px) {
    .journal, .illustrated { padding: 24px 32px; }
    .date { font-size: var(--mobile-small); margin-bottom: 12px; }
    .journal h2 { font-size: var(--mobile-title); margin-bottom: 16px; }
    .entry { font-size: var(--mobile-text); line-height: 1.4; background: none; }
    .illustrated { justify-content: safe center; }
}
</style>
