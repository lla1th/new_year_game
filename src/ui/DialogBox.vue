<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref, watch } from 'vue';
import { bus } from '../events';
import { getGameData } from '../game/data/gameData';
import type { SpeakerId } from '../game/data/types';
import type { DialogChoice } from '../game/data/schemas';
import { DialogQueue } from './dialogQueue';
import { getAudio } from '../game/audio/AudioManager';
import { VOICES } from '../game/audio/talkBlips';
import { isHihik } from '../game/scenes/LevelScene';
import { charsVisible } from './typewriter';
import { gameState } from '../state/gameState';
import { uiState } from './uiState';
import { resolvePortrait } from '../game/data/portraits';
import Placeholder from './Placeholder.vue';

const data = getGameData()!;
const q = reactive(new DialogQueue());
const startedAt = ref(0);
const now = ref(0);
const revealed = ref(false);
const textPane = ref<HTMLElement | null>(null);
let raf = 0;

const line = computed(() => q.line);
const fullText = computed(() => (line.value ? data.texts.t(line.value.key) : ''));
const shown = computed(() => {
    if (!line.value) return '';
    if (revealed.value) return fullText.value;
    return fullText.value.slice(0, charsVisible(now.value - startedAt.value, uiState.settings.textSpeed, fullText.value.length));
});
const done = computed(() => shown.value.length >= fullText.value.length);
const choices = computed(() => (done.value && line.value?.choices?.length ? line.value.choices.slice(0, 3) : []));
const hasChoices = computed(() => !!line.value?.choices?.length);
const name = computed(() => {
    const speaker = line.value?.speaker;
    if (speaker === 'gromov' && !gameState.hasFlag('EXP_GROMOV_NAME') && !gameState.hasFlag('EXP_GROMOV_BOOK')) {
        return data.texts.t('station.gromov.name');
    }
    return speaker ? data.texts.name(speaker) : '';
});
const portrait = computed(() => {
    if (!line.value) return undefined;
    const p = resolvePortrait(data.characters, line.value.speaker, line.value.mood);
    return p ? `${import.meta.env.BASE_URL}assets/${p}` : undefined;
});

const nextIcon = `${import.meta.env.BASE_URL}assets/img/ui/ui_icon_next.webp`;

function tick () {
    now.value = performance.now();
    raf = requestAnimationFrame(tick);
}

// Every new line starts printing from zero; the rAF ticker runs only while something is shown.
watch(() => [q.job, q.index] as const, () => {
    startedAt.value = performance.now();
    now.value = startedAt.value;
    revealed.value = false;
    uiState.dialogActive = q.active;
    const activeLine = q.line;
    bus.emit('dialog:line', activeLine ? { speaker: activeLine.speaker, textKey: activeLine.key } : null);
    if (q.active && !raf) raf = requestAnimationFrame(tick);
    if (!q.active && raf) { cancelAnimationFrame(raf); raf = 0; }
});
watch(() => [q.job, q.index] as const, () => {
    if (textPane.value) textPane.value.scrollTop = 0;
}, { flush: 'post' });

// характерный звук говорящего — один раз в начале реплики (talkBlips); у кого его нет — тихий тик раз в 3 символа
watch(() => shown.value.length, (n, o) => {
    if (line.value && !VOICES[line.value.speaker] && n > o && Math.floor(n / 3) > Math.floor(o / 3) && n < fullText.value.length) getAudio()?.playSfx('sfx_typing');
});
// the sparkle with «Хихик»
watch(() => line.value, l => {
    if (!l) return;
    if (isHihik(fullText.value)) getAudio()?.playSfx('sfx_hihik');
    else if (VOICES[l.speaker]) getAudio()?.playVoice(VOICES[l.speaker]);
});

function scrollUnreadText (): boolean {
    const pane = textPane.value;
    if (!pane || pane.scrollHeight - pane.clientHeight - pane.scrollTop <= 1) return false;
    pane.scrollTop += pane.clientHeight;
    return true;
}

/** Phone: the box is as high as the whole line needs, so it does not grow while the text is typed. */
const phoneLines = computed(() => fullText.value.split('\n').reduce((sum, part) => sum + Math.max(1, Math.ceil(part.length / 52)), 0));

function onClick () {
    if (!line.value) return;
    if (!done.value) { revealed.value = true; return; }
    if (scrollUnreadText() || choices.value.length) return;
    q.advance();
}

function choose (c: DialogChoice) {
    if (!scrollUnreadText()) q.choose(c);
}

function onKey (e: KeyboardEvent) {
    if (!q.active || uiState.paused || e.defaultPrevented || (e.target instanceof HTMLElement && e.target.closest('button'))) return;
    if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); onClick(); }
}

const offs: (() => void)[] = [];
onMounted(() => {
    offs.push(
        bus.on('say', ({ speaker, textKey, mood, onDone }) => q.enqueue({ lines: [{ speaker, key: textKey, mood }], onDone })),
        bus.on('dialog:start', ({ dialogId }) => {
            const lines = (data.dialogs[dialogId] ?? []).map(l => ({ ...l, choices: l.choices ? [...l.choices] : undefined }));
            if (lines.length === 0) console.warn(`[DialogBox] unknown or empty dialog "${dialogId}"`);
            q.enqueue({ lines, onDone: () => bus.emit('dialog:end', { dialogId }) });
        }),
    );
    window.addEventListener('keydown', onKey);
});
onUnmounted(() => {
    for (const off of offs) off();
    window.removeEventListener('keydown', onKey);
    if (raf) cancelAnimationFrame(raf);
    uiState.dialogActive = false;
    bus.emit('dialog:line', null);
});

/** Shows a single line not requested by Phaser (e.g. inspecting an inventory item). */
function sayLocal (speaker: SpeakerId, key: string) {
    q.enqueue({ lines: [{ speaker, key }], onDone: () => {} });
}
defineExpose({ sayLocal, hasChoices });
</script>

<template>
    <div v-if="line" class="catcher full-bleed" data-test="dialog" @click="onClick" @contextmenu.prevent>
        <div class="box" :class="{ 'long-line': fullText.length > 120, 'with-choices': hasChoices, low: uiState.clueCloseup || q.low }" :style="{ '--lines': phoneLines }">
            <div v-if="fullText.length > 120 || hasChoices" class="frame-middle" aria-hidden="true"></div>
            <div class="portrait"><Placeholder :src="portrait" :color-key="`portrait_${line.speaker}_${line.mood ?? ''}`" :label="name" /></div>
            <div class="body">
                <div class="name">{{ name }}</div>
                <div ref="textPane" class="text" data-test="dialog-text">{{ shown }}</div>
                <div v-if="choices.length" class="choices">
                    <button v-for="c in choices" :key="c.key" class="choice brass-button" @click.stop="choose(c)">{{ data.texts.t(c.key) }}</button>
                </div>
            </div>
            <button v-if="done && !choices.length" class="next brass-button round" :aria-label="data.texts.t('ui.next')">
                <img :src="nextIcon" alt="" />
            </button>
        </div>
    </div>
</template>

<style scoped>
.catcher { position: absolute; inset: 0; pointer-events: auto; cursor: var(--cursor-action); }
.box {
    --dialog-top: max(96px, calc(var(--ui-edge) + 48px));
    --frame-max: calc(1080px - var(--dialog-top) - var(--ui-edge));
    --frame-height: 504px;
    --dialog-art: url('/assets/img/ui/ui_dialog_frame.png');
    --art-top: 301px;
    --art-bottom: 172px;
    position: absolute;
    left: 50%;
    top: var(--dialog-top);
    transform: translateX(-50%);
    width: 1600px;
    height: var(--frame-height);
    box-sizing: border-box;
    display: flex;
    align-items: center;
    gap: var(--ui-space-32);
    padding: 178px 134px 126px 124px;
    background: var(--dialog-art) center / 100% 100% no-repeat;
    filter: drop-shadow(0 7px 12px #1c102078);
    color: var(--ui-ink);
}
.box.long-line { --frame-height: min(680px, var(--frame-max)); }
.box.with-choices { --frame-height: min(max(650px, calc(580px + 2 * var(--min-touch))), var(--frame-max)); }
.box.long-line.with-choices { --frame-height: var(--frame-max); }
.box:is(.long-line, .with-choices) { background: none; }
/* Верх и низ берём из исходного кадра в его масштабе. Середина заходит под них, чтобы не было щелей при масштабировании. */
.box:is(.long-line, .with-choices)::before,
.box:is(.long-line, .with-choices)::after {
    content: '';
    position: absolute;
    inset-inline: 0;
    z-index: -1;
    pointer-events: none;
    background: var(--dialog-art) center top / 100% auto no-repeat;
}
.box:is(.long-line, .with-choices)::before { top: 0; height: var(--art-top); }
.box:is(.long-line, .with-choices)::after { bottom: 0; height: var(--art-bottom); background-position: center bottom; }
.frame-middle {
    position: absolute;
    inset: calc(var(--art-top) - 2px) 0 calc(var(--art-bottom) - 2px);
    z-index: -2;
    pointer-events: none;
    border: 0 solid transparent;
    border-image: var(--dialog-art) 265 0 151 fill / 0 / 0 stretch repeat;
}
.portrait { width: 164px; height: 164px; flex: none; align-self: flex-start; border: 2px solid #a87a49; border-radius: 12px; overflow: hidden; background: #b3804e26; }
/* В кадрах из роликов оставляем в окне портрета лицо и плечи. */
.portrait :deep(img[src$=".webp"]) { object-fit: cover; object-position: center top; }
.portrait :deep(img[src$="ksyusha_angry.webp"]) { object-position: center 14%; transform: scale(2); transform-origin: 50% 0; }
.portrait :deep(img[src$="nika_happy.webp"]), .portrait :deep(img[src$="nika_scared.webp"]) { transform: scale(1.48); transform-origin: 50% 0; }
.portrait :deep(img[src$="spitz_happy.webp"]) { object-position: 76% center; transform: scale(1.24); transform-origin: 66% 25%; }
.portrait :deep(img[src*="/pryanya_"]) { object-position: right top; transform: scale(1.32); transform-origin: 90% 0; }
.portrait :deep(img[src$="pryanya_happy.webp"]), .portrait :deep(img[src$="pryanya_embarrassed.webp"]) { transform-origin: right top; }
.portrait :deep(img[src$="pryanya_sad.webp"]) { transform-origin: 43% 0; }
.portrait :deep(img[src$="pryanya_angry.webp"]) { transform-origin: 62% 0; }
.portrait :deep(img[src*="/konditer_"]) { object-position: right top; transform: scale(1.28); transform-origin: 65% 0; }
.portrait :deep(img[src$="konditer_happy.webp"]) { transform-origin: 65% 20%; }
.body { flex: 1; align-self: stretch; display: flex; flex-direction: column; min-width: 0; }
.name { font-size: 35px; font-weight: bold; color: var(--ui-wine-ink); margin-bottom: var(--ui-space-8); }
.text { min-height: 0; font: 500 36px/1.18 var(--ui-font); white-space: pre-wrap; overflow-y: auto; scrollbar-color: #b7814c transparent; padding: 0 max(120px, calc(var(--min-touch) + 8px)) 5px 0; }
.with-choices .text { padding-right: 0; }
.choices { display: flex; gap: var(--ui-space-24); margin-top: auto; padding: 16px 0 3px; flex: none; }
.choice { flex: 0 1 auto; min-width: max(156px, var(--min-touch)); padding-inline: var(--ui-space-24); font-size: max(27px, calc(var(--min-touch) / 4)); text-wrap: balance; }
/* Крупный план улики или говорящие вверху кадра (`DialogQueue.low`): реплика внизу. */
.box.low { top: auto; bottom: calc(var(--ui-edge) - 40px); }
.next { --button-size: 72px; position: absolute; right: 124px; bottom: 124px; animation: blink 1.6s infinite; }
.next img { width: 46%; transform: rotate(-90deg); pointer-events: none; }
.box button:focus-visible { outline-color: var(--ui-wine-ink); }
@keyframes blink { 50% { opacity: .65; } }
@media (prefers-reduced-motion: reduce) { .next { animation: none; } }
@media (pointer: coarse) and (orientation: landscape) and (max-height: 600px) {
    /* Decorative desktop frame consumes most of a short screen. Keep the parchment and portrait,
       but give the actual dialogue and answers the available space. */
    .box, .box.long-line, .box.with-choices, .box.long-line.with-choices {
        top: var(--ui-edge); width: min(1920px, calc(100% - 2 * var(--ui-edge)));
        height: min(max(calc(var(--mobile-text) * 1.3 * var(--lines) + var(--mobile-small) * 1.4 + 80px), calc(var(--min-touch) * 1.15 + 70px)), calc(100% - 2 * var(--ui-edge))); max-height: calc(100% - 2 * var(--ui-edge));
        padding: 28px 32px; gap: 24px; border: 3px solid var(--ui-brass); border-radius: 20px;
        background: var(--ui-page-fill); box-shadow: inset 0 0 0 6px #ca9d6555;
    }
    .box.low, .box.low.long-line { top: auto; bottom: max(var(--ui-edge), var(--home, 0px)); }
    .box.with-choices, .box.long-line.with-choices { height: calc(100% - 2 * var(--ui-edge)); }
    .box:is(.long-line, .with-choices)::before, .box:is(.long-line, .with-choices)::after, .frame-middle { display: none; }
    .portrait { width: max(164px, calc(var(--min-touch) * 1.15)); height: max(164px, calc(var(--min-touch) * 1.15)); }
    .body { min-height: 0; overflow-y: auto; }
    .name { font-size: var(--mobile-small); margin-bottom: 8px; flex: none; }
    .text { flex: 1 1 auto; font-size: var(--mobile-text); line-height: 1.3; padding-right: calc(var(--min-touch) + 12px); }
    .with-choices .text { padding-right: 0; min-height: calc(var(--mobile-text) * 2.6); }
    .choices { flex: 0 1 auto; flex-wrap: wrap; gap: 10px; padding: 12px 0 0; }
    .choice { flex: 1 1 30%; min-width: 0; padding: 8px 12px; font-size: var(--mobile-text); }
    .next { right: 24px; bottom: 24px; animation: none; }
}
</style>
