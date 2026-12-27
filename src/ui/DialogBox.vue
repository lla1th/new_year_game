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
// Один пробел заменяется одним символом, поэтому скорость печати не меняется.
const fullText = computed(() => (line.value ? data.texts.t(line.value.key) : '')
    .replace(/(^|[\s«(])([вкосуяиа]|на|из|по|за|от|до|со|во|не) (?=\S)/giu, '$1$2\u00a0'));
const shown = computed(() => {
    if (!line.value) return '';
    if (revealed.value) return fullText.value;
    return fullText.value.slice(0, charsVisible(now.value - startedAt.value, uiState.settings.textSpeed, fullText.value.length));
});
// Резервируем конец печатаемого слова, чтобы оно не прыгало на следующую строку по буквам.
const wordTail = computed(() => /[^ \n\t]$/u.test(shown.value)
    ? fullText.value.slice(shown.value.length).match(/^[^ \n\t]*/u)?.[0] : '');
const done = computed(() => shown.value.length >= fullText.value.length);
const choices = computed(() => (done.value && line.value?.choices?.length ? line.value.choices.slice(0, 3) : []));
const hasChoices = computed(() => !!line.value?.choices?.length);
// В старом сохранении книга могла быть получена без отдельного флага знакомства.
const hiddenSpeaker = computed(() => line.value?.speaker === 'gromov'
    && !gameState.hasFlag('EXP_GROMOV_NAME') && !gameState.hasFlag('EXP_GROMOV_BOOK'));
const name = computed(() => hiddenSpeaker.value ? data.texts.t('station.voice_behind_door')
    : line.value ? data.texts.name(line.value.speaker) : '');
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
        <div class="box" :class="{ 'with-choices': hasChoices }">
            <div class="portrait">
                <span v-if="hiddenSpeaker" class="unknown" aria-hidden="true">?</span>
                <Placeholder v-else :src="portrait" :color-key="`portrait_${line.speaker}_${line.mood ?? ''}`" :label="name" />
            </div>
            <div class="body">
                <div class="name">{{ name }}</div>
                <div ref="textPane" class="text" data-test="dialog-text" :data-tail="wordTail">{{ shown }}</div>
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
    position: absolute;
    left: 50%;
    transform: translateX(-50%);
    bottom: max(20px, var(--home, 0px));
    width: min(1740px, calc(100% - 2 * var(--ui-edge)));
    /* Резервируем три строки до начала печати. */
    min-height: calc(3.6 * var(--mobile-text, 34px) + 1.2 * var(--mobile-small, 32px) + 50px);
    box-sizing: border-box;
    display: flex;
    align-items: center;
    gap: 24px;
    padding: 16px 28px;
    border: 5px solid var(--ui-brass);
    border-radius: 26px;
    background: var(--ui-page-fill);
    box-shadow: 0 0 0 7px var(--ui-wine-ink), inset 0 0 0 4px #ca9d6555;
    filter: drop-shadow(0 7px 12px #1c102078);
    color: var(--ui-ink);
}
.portrait { width: 136px; height: 136px; flex: none; border: 2px solid #a87a49; border-radius: 12px; overflow: hidden; background: #b3804e26; }
.unknown { display: grid; place-items: center; height: 100%; font-size: 88px; font-weight: bold; color: var(--ui-wine-ink); }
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
.body { flex: 1; min-width: 0; }
.name { font-size: var(--mobile-small, 32px); line-height: 1.2; font-weight: bold; color: var(--ui-wine-ink); }
.text::after { content: attr(data-tail); visibility: hidden; }
.text {
    font: 500 var(--mobile-text, 34px)/1.2 var(--ui-font);
    white-space: pre-wrap;
    max-height: 4.8em;
    overflow-y: auto;
    scrollbar-color: #b7814c transparent;
    padding: 0 max(96px, calc(var(--min-touch) + 16px)) 5px 0;
}
.with-choices .text { padding-right: 0; }
.choices { display: flex; gap: 16px; padding-top: 12px; }
.choice { flex: 1; min-width: 0; padding: 8px 12px; font-size: var(--mobile-text, 28px); text-wrap: balance; }
.next { --button-size: 72px; position: absolute; right: 24px; bottom: 50%; translate: 0 50%; animation: blink 1.6s infinite; }
.next img { width: 46%; transform: rotate(-90deg); pointer-events: none; }
.box button:focus-visible { outline-color: var(--ui-wine-ink); }
@keyframes blink { 50% { opacity: .65; } }
@media (prefers-reduced-motion: reduce), (pointer: coarse) { .next { animation: none; } }
</style>
