<script setup lang="ts">
import { computed, ref } from 'vue';
import { getGameData } from '../game/data/gameData';
import { ACHIEVEMENTS, COMIC_PANELS, comicImage, type Achievement } from '../game/achievements/achievements';
import { album } from '../game/achievements/album';

/** Комикс ачивки по панелям (страница 2×2), в конце — вся страница. Без картинки — бумажная заглушка. */
const props = defineProps<{ id: string; missing: boolean; backLabel: string }>();
const emit = defineEmits<{ back: []; select: [comic: Achievement] }>();
const comics = computed(() => ACHIEVEMENTS.filter(a => album.unlocked.includes(a.id)));
const index = computed(() => comics.value.findIndex(a => a.id === props.id));

function switchComic (direction: -1 | 1) {
    const count = comics.value.length;
    if (count < 2 || index.value < 0) return;
    emit('select', comics.value[(index.value + direction + count) % count]!);
}
const t = (k: string) => getGameData()!.texts.t(k);
/** 0…3 — панель крупно, 4 — вся страница. */
const step = ref(0);

const PANEL_POS = ['0% 0%', '100% 0%', '0% 100%', '100% 100%'];
const pictureStyle = computed(() => {
    if (props.missing) return {};
    const whole = step.value >= COMIC_PANELS;
    return {
        backgroundImage: `url(${comicImage(props.id)})`,
        backgroundSize: whole ? 'contain' : '200% 200%',
        backgroundPosition: whole ? 'center' : PANEL_POS[step.value],
    };
});
</script>

<template>
    <div class="viewer" data-test="comic-viewer">
        <div class="art">
            <div class="picture" :class="{ blank: missing, whole: step >= COMIC_PANELS }" :style="pictureStyle" data-test="comic-picture">
                <template v-if="missing">
                    <span class="panel-no">{{ step < COMIC_PANELS ? step + 1 : '1–4' }}</span>
                    <span class="wip">{{ t('album.wip') }}</span>
                </template>
            </div>
        </div>
        <nav v-if="comics.length > 1" class="steps comics">
            <button class="brass-button plain" data-test="comic-previous-story" @click="switchComic(-1)">← {{ t('album.previousComic') }}</button>
            <span>{{ index + 1 }} / {{ comics.length }}</span>
            <button class="brass-button plain" data-test="comic-next-story" @click="switchComic(1)">{{ t('album.nextComic') }} →</button>
        </nav>
        <aside class="story">
            <p class="date">{{ t(`comic.${id}.date`) }}</p>
            <h3>{{ t(`comic.${id}.title`) }}</h3>
            <p v-if="step < COMIC_PANELS" class="caption" data-test="comic-caption">{{ t(`comic.${id}.${step + 1}`) }}</p>
            <p v-else class="caption whole-note">{{ t('album.whole') }}</p>
            <nav class="steps">
                <button class="brass-button plain" :disabled="step === 0" data-test="comic-prev" @click="step--">←</button>
                <span>{{ step < COMIC_PANELS ? `${step + 1} / ${COMIC_PANELS}` : '★' }}</span>
                <button v-if="step < COMIC_PANELS" class="brass-button plain" data-test="comic-next" @click="step++">→</button>
                <button class="brass-button plain back" data-test="comic-back" @click="emit('back')">{{ backLabel }}</button>
            </nav>
        </aside>
    </div>
</template>

<style scoped>
.viewer { height: 100%; min-height: 0; display: grid; grid-template-columns: 900px minmax(0, 1fr); grid-template-rows: minmax(0, 1fr) auto; column-gap: var(--ui-space-32); }
.art { grid-area: 1 / 1; container-type: size; display: grid; justify-items: center; }
.picture { width: min(100%, 150cqh); box-sizing: border-box; }
.viewer .comics { grid-area: 2 / 1; flex-wrap: nowrap; white-space: nowrap; }
.comics button { flex: 1; white-space: normal; padding-inline: 8px; }
.viewer .story { grid-area: 1 / 2 / 3; }
.picture { position: relative; align-self: start; aspect-ratio: 3 / 2; background: #fff8e6 no-repeat; border: 10px solid #fff8e6; box-shadow: 0 4px 16px #70432655; transition: background-position .45s ease, background-size .45s ease; }
.picture.whole { background-color: #2a1b22; }
.picture.blank { display: flex; flex-direction: column; align-items: center; justify-content: center; background: repeating-linear-gradient(transparent 0 47px, #b9957442 47px 48px), #fff8e6; }
.panel-no { font-size: 160px; font-weight: 800; color: #c79973; line-height: 1; }
.wip { font-size: 30px; color: #855548; }
@media (prefers-reduced-motion: reduce) { .picture { transition: none; } }
.story { display: flex; flex-direction: column; min-height: 0; }
.date { margin: 0 0 8px; color: #855548; font-size: 26px; }
.story h3 { margin: 0 0 var(--ui-space-24); color: var(--ui-wine-ink); font-size: 44px; line-height: 1.1; }
.caption { flex: 1; margin: 0; font: 500 34px/1.35 var(--ui-font); white-space: pre-line; overflow: auto; }
.whole-note { color: #855548; }
.steps { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: var(--ui-space-24); padding-top: var(--ui-space-24); font-size: 28px; color: #765044; }
.steps .back { flex-basis: 100%; }
.steps button { --button-size: 56px; --button-fill: #f4e3c2; --button-border: #a87d66; min-width: max(110px, var(--min-touch)); color: var(--ui-wine-ink); font-size: 30px; }
@media (pointer: coarse) and (orientation: landscape) and (max-height: 600px) {
    .viewer { grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 20px; }
    .picture { align-self: center; min-width: 0; }
    .story h3 { font-size: var(--mobile-title); }
    .caption { font-size: var(--mobile-text); }
    .date, .steps, .wip { font-size: var(--mobile-small); }
    .steps { gap: 8px; }
}
</style>
