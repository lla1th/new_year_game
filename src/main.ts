import App from './App.vue';
import { createApp } from 'vue';
import Countdown from './release/Countdown.vue';
import { loadReleaseConfig, PREVIEW_STORAGE_KEY, releaseGate } from './release/release';

const RELEASE_URL = `${import.meta.env.BASE_URL}release.json`;

function readPreview (): string | null {
    try { return localStorage.getItem(PREVIEW_STORAGE_KEY); } catch { return null; }
}

const startGame = () => createApp(App).mount('#app');

async function boot () {
    const config = await loadReleaseConfig(RELEASE_URL);
    const gate = releaseGate({
        releaseAt: config.releaseAt,
        now: Date.now() + config.skew,
        dev: import.meta.env.DEV,
        search: location.search,
        previewKey: config.previewKey,
        storedPreview: readPreview(),
    });

    if (!gate.locked) {
        if (gate.rememberPreview) {
            try { localStorage.setItem(PREVIEW_STORAGE_KEY, gate.rememberPreview); } catch { /* приватный режим */ }
        }
        startGame();
        return;
    }
    // Пока идёт отсчёт, игра (Phaser, ассеты) не грузится; в ноль — отсчёт уходит, стартует игра.
    const countdown = createApp(Countdown, {
        releaseAt: gate.releaseAt,
        skew: config.skew,
        configUrl: RELEASE_URL,
        poll: !import.meta.env.DEV,
        onOpen: () => { countdown.unmount(); startGame(); },
    });
    countdown.mount('#app');
}

void boot();
