<script setup lang="ts">
import { computed, onMounted, onUnmounted, reactive, ref, watch } from 'vue';
import { bus } from '../events';
import { getGameData } from '../game/data/gameData';
import type { SpeakerId } from '../game/data/types';
import type { DialogChoice } from '../game/data/schemas';
import { DialogQueue } from './dialogQueue';
import { getAudio } from '../game/audio/AudioManager';
import { isHihik } from '../game/scenes/LevelScene';
import { charsVisible } from './typewriter';
import { uiState } from './uiState';
import { resolvePortrait } from '../game/data/portraits';
import Placeholder from './Placeholder.vue';

const data = getGameData()!;
const q = reactive(new DialogQueue());
const startedAt = ref(0);
const now = ref(0);
const revealed = ref(false);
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
const name = computed(() => (line.value ? data.characters.names[line.value.speaker] : ''));
const portrait = computed(() => {
    if (!line.value) return undefined;
    const p = resolvePortrait(data.characters, line.value.speaker, line.value.mood);
    return p ? `${import.meta.env.BASE_URL}assets/${p}` : undefined;
});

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

// a quiet tick every 3 printed characters; the sparkle with «Хихик»
watch(() => shown.value.length, (n, o) => {
    if (n > o && Math.floor(n / 3) > Math.floor(o / 3) && n < fullText.value.length) getAudio()?.playSfx('sfx_typing');
});
watch(() => line.value, l => { if (l && isHihik(fullText.value)) getAudio()?.playSfx('sfx_hihik'); });

function onClick () {
    if (!line.value) return;
    if (!done.value) { revealed.value = true; return; }
    if (choices.value.length) return;   // must pick a choice
    q.advance();
}

function choose (c: DialogChoice) {
    q.choose(c);
}

function onKey (e: KeyboardEvent) {
    if (!q.active || uiState.paused) return;
    if (e.code === 'Enter' || e.code === 'Space') { e.preventDefault(); onClick(); }
}

const offs: (() => void)[] = [];
onMounted(() => {
    offs.push(
        bus.on('say', ({ speaker, textKey, mood }) => q.enqueue({ lines: [{ speaker, key: textKey, mood }], onDone: () => bus.emit('say:done') })),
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
defineExpose({ sayLocal });
</script>

<template>
    <div v-if="line" class="catcher" data-test="dialog" @click="onClick" @contextmenu.prevent>
        <div class="box">
            <div class="portrait"><Placeholder :src="portrait" :color-key="`portrait_${line.speaker}_${line.mood ?? ''}`" :label="name" /></div>
            <div class="body">
                <div class="name">{{ name }}</div>
                <div class="text" data-test="dialog-text">{{ shown }}</div>
                <div v-if="choices.length" class="choices">
                    <button v-for="c in choices" :key="c.key" class="choice brass-button" @click.stop="choose(c)">{{ data.texts.t(c.key) }}</button>
                </div>
            </div>
            <div v-if="done && !choices.length" class="next">▼</div>
        </div>
    </div>
</template>

<style scoped>
.catcher { position: absolute; inset: 0; pointer-events: auto; cursor: pointer; }
.box { position: absolute; left: 50%; top: 76px; transform: translateX(-50%); width: 1600px; height: 470px; box-sizing: border-box; display: flex; align-items: center; gap: 24px; padding: 150px 124px 123px 116px; background: url('/assets/img/ui/ui_dialog_frame.png') center / 100% 100% no-repeat; filter: drop-shadow(0 7px 12px #1c102078); color: var(--ui-ink); }
.portrait { width: 164px; height: 164px; flex: none; border: 2px solid #a87a49; border-radius: 12px; overflow: hidden; background: #b3804e26; }
.body { flex: 1; align-self: stretch; display: flex; flex-direction: column; min-width: 0; }
.name { font: bold 33px var(--ui-serif); color: #702b30; margin-bottom: 4px; }
.text { font: 32px/1.2 var(--ui-serif); white-space: pre-wrap; overflow-y: auto; padding-right: 20px; }
.choices { display: flex; gap: 12px; margin-top: auto; padding-top: 6px; flex: none; }
.choice { font: 26px/1.12 var(--ui-serif); padding: 7px 18px; min-height: var(--min-touch, 0px); }
.next { position: absolute; right: 111px; bottom: 122px; font-size: 26px; color: #702b30; animation: blink 1s infinite; }
@keyframes blink { 50% { opacity: .25; } }
@media (prefers-reduced-motion: reduce) { .next { animation: none; } }
</style>
