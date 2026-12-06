<script setup lang="ts">
import { getGameData } from '../game/data/gameData';
import type { NotebookView } from '../game/notebook/view';

defineProps<{
    side: 'journal' | 'illustrated';
    entry?: NotebookView['diary'][number];
}>();

const t = (key: string) => getGameData()!.texts.t(key);
const imageRoot = `${import.meta.env.BASE_URL}assets/img/backgrounds/`;
</script>

<template>
    <article v-if="side === 'journal'" class="page journal">
        <p class="date">{{ t('notebook.diary.eyebrow') }}</p>
        <template v-if="entry">
            <h2 data-test="diary-entry-title">{{ t(`notebook.diary.${entry.id}.title`) }}</h2>
            <p class="entry" data-test="diary-entry-text">{{ t(`notebook.diary.${entry.id}.text`) }}</p>
        </template>
        <p v-else class="entry">{{ t('notebook.diary.empty') }}</p>
    </article>
    <div v-else class="page illustrated">
        <h3>{{ t('notebook.title') }}</h3>
        <figure v-if="entry" class="picture">
            <img :src="`${imageRoot}${entry.image}.png`" alt="" />
        </figure>
    </div>
</template>

<style scoped>
.page { min-width: 0; min-height: 0; margin: 0; overflow: auto; background-color: #fcf0d7; }
.journal { padding: 54px 58px 38px; background: linear-gradient(90deg, transparent 93%, #a879593b), repeating-linear-gradient(transparent 0 47px, #b995743e 47px 48px) 0 164px / 100% auto no-repeat, #fcf0d7; }
.illustrated { display: flex; flex-direction: column; justify-content: center; gap: 26px; padding: 44px 60px; background: linear-gradient(90deg, #8b5a493f, transparent 7%, #d2a77532), #fcf0d7; }
.date { margin: 0 0 22px; color: #855548; font-size: 24px; letter-spacing: 2px; }
.journal h2 { margin: 0 0 27px; color: #763b48; font-weight: normal; font-size: 51px; }
.entry { margin: 0; font: italic 34px / 48px Georgia, serif; overflow-wrap: break-word; }
.illustrated h3 { margin: 0; text-align: center; color: #763b48; font: italic 38px Georgia, serif; }
.picture { margin: 0; padding: 13px 13px 28px; background: #fff8e6; box-shadow: 0 3px 15px #70432655; transform: rotate(2deg); }
.picture img { display: block; width: 100%; aspect-ratio: 16 / 10; object-fit: cover; filter: saturate(.86) sepia(.12); }
</style>
