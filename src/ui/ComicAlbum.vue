<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { getGameData } from '../game/data/gameData';
import { ACHIEVEMENTS, COMIC_PANELS, comicImage, type Achievement } from '../game/achievements/achievements';
import { album, markSeen } from '../game/achievements/album';

/** Альбом комиксов: ачивки сеткой, открытая ачивка — комикс по панелям (страница 2×2), в конце вся страница. */
const t = (k: string) => getGameData()!.texts.t(k);
const open = ref<Achievement | null>(null);
/** 0…3 — панель крупно, 4 — вся страница. */
const step = ref(0);
const missing = ref(new Set<string>());
const unlockedCount = computed(() => album.unlocked.length);
const isOpen = (a: Achievement) => album.unlocked.includes(a.id);

// Картинки комиксов приходят от автора постепенно; без картинки показываем бумажную заглушку с подписью.
watch(() => album.unlocked.slice(), ids => {
    for (const id of ids) {
        if (missing.value.has(id)) continue;
        const img = new Image();
        img.onerror = () => { missing.value = new Set(missing.value).add(id); };
        img.src = comicImage(id);
    }
}, { immediate: true });

function show (a: Achievement) {
    if (!isOpen(a)) return;
    open.value = a;
    step.value = 0;
    markSeen(a.id);
}

const PANEL_POS = ['0% 0%', '100% 0%', '0% 100%', '100% 100%'];
const pictureStyle = computed(() => {
    if (!open.value || missing.value.has(open.value.id)) return {};
    const whole = step.value >= COMIC_PANELS;
    return {
        backgroundImage: `url(${comicImage(open.value.id)})`,
        backgroundSize: whole ? 'contain' : '200% 200%',
        backgroundPosition: whole ? 'center' : PANEL_POS[step.value],
    };
});
</script>

<template>
    <div class="album" data-test="album">
        <template v-if="!open">
            <p class="counter" data-test="album-count">{{ t('album.counter') }} {{ unlockedCount }} / {{ ACHIEVEMENTS.length }}</p>
            <div class="grid">
                <button v-for="a in ACHIEVEMENTS" :key="a.id" class="card" :class="{ locked: !isOpen(a), fresh: album.fresh.includes(a.id) }"
                    :disabled="!isOpen(a)" :data-test="`album-${a.id}`" @click="show(a)">
                    <span class="thumb" :style="isOpen(a) && !missing.has(a.id) ? { backgroundImage: `url(${comicImage(a.id)})` } : {}">
                        <span v-if="!isOpen(a)" class="lock" aria-hidden="true">?</span>
                        <span v-else-if="missing.has(a.id)" class="sketch" aria-hidden="true">✎</span>
                    </span>
                    <b>{{ isOpen(a) || !a.secret ? t(`ach.${a.id}.title`) : t('album.secret') }}</b>
                    <small>{{ isOpen(a) ? t(`comic.${a.id}.title`) : a.secret ? t('album.secretHow') : t(`ach.${a.id}.how`) }}</small>
                </button>
            </div>
        </template>
        <div v-else class="viewer" data-test="comic-viewer">
            <div class="picture" :class="{ blank: missing.has(open.id), whole: step >= COMIC_PANELS }" :style="pictureStyle" data-test="comic-picture">
                <template v-if="missing.has(open.id)">
                    <span class="panel-no">{{ step < COMIC_PANELS ? step + 1 : '1–4' }}</span>
                    <span class="wip">{{ t('album.wip') }}</span>
                </template>
            </div>
            <aside class="story">
                <p class="date">{{ t(`comic.${open.id}.date`) }}</p>
                <h3>{{ t(`comic.${open.id}.title`) }}</h3>
                <p v-if="step < COMIC_PANELS" class="caption" data-test="comic-caption">{{ t(`comic.${open.id}.${step + 1}`) }}</p>
                <p v-else class="caption whole-note">{{ t('album.whole') }}</p>
                <nav class="steps">
                    <button class="brass-button" :disabled="step === 0" data-test="comic-prev" @click="step--">←</button>
                    <span>{{ step < COMIC_PANELS ? `${step + 1} / ${COMIC_PANELS}` : '★' }}</span>
                    <button v-if="step < COMIC_PANELS" class="brass-button" data-test="comic-next" @click="step++">→</button>
                    <button v-else class="brass-button" data-test="comic-back" @click="open = null">{{ t('album.back') }}</button>
                </nav>
            </aside>
        </div>
    </div>
</template>

<style scoped>
.album { height: 100%; display: flex; flex-direction: column; }
.counter { margin: 0 0 var(--ui-space-20); font-size: 32px; color: var(--ui-wine-ink); }
.grid { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: var(--ui-space-20); }
.card { position: relative; display: flex; flex-direction: column; gap: 6px; min-height: 280px; padding: 10px 10px 14px; text-align: left; color: var(--ui-ink); background: #fff8e6; border: 3px solid #c79973; border-radius: 10px; box-shadow: 0 3px 10px #70432633; }
.card:not(:disabled):hover { background: #fff2cf; transform: rotate(-1deg); }
.card.locked { background: #ead7b6; border-style: dashed; color: #7b5a48; }
.card.fresh::after { content: ''; position: absolute; top: -8px; right: -8px; width: 26px; height: 26px; border-radius: 50%; background: #d8434f; border: 3px solid var(--ui-paper); }
.thumb { display: flex; align-items: center; justify-content: center; aspect-ratio: 3 / 2; background: #e3c9a3 center / cover no-repeat; border-radius: 4px; }
.lock { font-size: 72px; opacity: .45; }
.sketch { font-size: 56px; opacity: .55; }
.card b { font-size: 25px; line-height: 1.15; }
.card small { font-size: 21px; line-height: 1.2; opacity: .85; }
.viewer { flex: 1; min-height: 0; display: grid; grid-template-columns: 900px minmax(0, 1fr); gap: var(--ui-space-32); }
.picture { position: relative; align-self: start; aspect-ratio: 3 / 2; background: #fff8e6 no-repeat; border: 10px solid #fff8e6; box-shadow: 0 4px 16px #70432655; transition: background-position .45s ease, background-size .45s ease; }
.picture.whole { background-color: #2a1b22; }
.picture.blank { display: flex; flex-direction: column; align-items: center; justify-content: center; background: repeating-linear-gradient(transparent 0 47px, #b9957442 47px 48px), #fff8e6; }
.panel-no { font-size: 160px; font-weight: 800; color: #c79973; line-height: 1; }
.wip { font-size: 30px; color: #855548; }
@media (prefers-reduced-motion: reduce) { .picture { transition: none; } }
.story { display: flex; flex-direction: column; min-height: 0; }
.date { margin: 0 0 8px; color: #855548; font-size: 26px; }
.story h3 { margin: 0 0 var(--ui-space-20); color: var(--ui-wine-ink); font-size: 44px; line-height: 1.1; }
.caption { flex: 1; margin: 0; font: 500 34px/1.35 var(--ui-font); white-space: pre-line; overflow: auto; }
.whole-note { color: #855548; }
.steps { display: flex; align-items: center; justify-content: space-between; gap: var(--ui-space-20); padding-top: var(--ui-space-20); font-size: 28px; color: #765044; }
.steps button { --button-size: 56px; --button-fill: #f4e3c2; --button-hover: #ebcf9b; --button-border: #a87d66; min-width: max(110px, var(--min-touch)); color: var(--ui-wine-ink); font-size: 30px; }
</style>
