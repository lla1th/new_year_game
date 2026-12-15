import App from './App.vue';
import { createApp } from 'vue';
import Countdown from './release/Countdown.vue';
import { parseReleaseAt, PREVIEW_STORAGE_KEY, releaseGate } from './release/release';

function readPreview (): string | null {
    try { return localStorage.getItem(PREVIEW_STORAGE_KEY); } catch { return null; }
}

const gate = releaseGate({
    releaseAt: parseReleaseAt(import.meta.env.VITE_RELEASE_AT),
    now: Date.now(),
    dev: import.meta.env.DEV,
    search: location.search,
    previewKey: import.meta.env.VITE_RELEASE_PREVIEW_KEY,
    storedPreview: readPreview(),
});

const startGame = () => createApp(App).mount('#app');

if (gate.locked) {
    // Пока идёт отсчёт, игра (Phaser, ассеты) не грузится; в ноль — отсчёт уходит, стартует игра.
    const countdown = createApp(Countdown, {
        releaseAt: gate.releaseAt,
        onOpen: () => { countdown.unmount(); startGame(); },
    });
    countdown.mount('#app');
} else {
    if (gate.rememberPreview) {
        try { localStorage.setItem(PREVIEW_STORAGE_KEY, gate.rememberPreview); } catch { /* приватный режим */ }
    }
    startGame();
}
