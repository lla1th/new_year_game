<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue';
import { loadReleaseConfig, plural, timeLeft } from './release';
import '../ui/theme.css';

const props = defineProps<{ releaseAt: Date; skew: number; configUrl: string; poll: boolean }>();
const emit = defineEmits<{ open: [] }>();

// Время сервера: перевод часов на устройстве не приближает выход.
const target = ref(props.releaseAt);
const skew = ref(props.skew);
const now = ref(Date.now() + skew.value);
const left = computed(() => timeLeft(target.value, now.value));
const opening = computed(() => left.value.total === 0);

const timer = window.setInterval(() => {
    now.value = Date.now() + skew.value;
    if (opening.value) {
        window.clearInterval(timer);
        window.clearInterval(refresh);
        window.setTimeout(() => emit('open'), 1500);
    }
}, 250);

// Раз в минуту перечитываем release.json: новая дата подхватывается в уже открытой вкладке,
// удалённый файл или прошедшая дата открывают игру.
const refresh = window.setInterval(async () => {
    if (!props.poll || opening.value) return;
    const config = await loadReleaseConfig(props.configUrl);
    skew.value = config.skew;
    target.value = config.releaseAt ?? new Date(0);
}, 60_000);

onBeforeUnmount(() => { window.clearInterval(timer); window.clearInterval(refresh); });

const pad = (n: number) => String(n).padStart(2, '0');
const cells = computed(() => {
    const l = left.value;
    const list = [
        { value: pad(l.hours), label: plural(l.hours, 'час', 'часа', 'часов') },
        { value: pad(l.minutes), label: plural(l.minutes, 'минута', 'минуты', 'минут') },
        { value: pad(l.seconds), label: plural(l.seconds, 'секунда', 'секунды', 'секунд') },
    ];
    if (l.days > 0) list.unshift({ value: String(l.days), label: plural(l.days, 'день', 'дня', 'дней') });
    return list;
});
const dateFormat = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' });
const when = computed(() => dateFormat.format(target.value));

const bg = `url('${import.meta.env.BASE_URL}assets/img/ui/logo_bg.png')`;
const flakes = Array.from({ length: 60 }, (_, i) => ({
    left: `${(i * 37) % 100}%`, delay: `${-(i * 0.73) % 10}s`, duration: `${7 + (i % 5) * 1.5}s`, size: `${4 + (i % 4) * 2}px`,
}));
</script>

<template>
    <main class="countdown" :style="{ backgroundImage: bg }" data-test="release-countdown">
        <div class="snow" aria-hidden="true"><i v-for="(f, i) in flakes" :key="i" :style="{ left: f.left, animationDelay: f.delay, animationDuration: f.duration, width: f.size, height: f.size }" /></div>
        <div class="card">
            <h1><span>Операция:</span>Новый год</h1>
            <template v-if="!opening">
                <p class="lead">Дело откроется через</p>
                <div class="cells" role="timer" aria-live="off">
                    <div v-for="(c, i) in cells" :key="i" class="cell">
                        <b>{{ c.value }}</b><small>{{ c.label }}</small>
                    </div>
                </div>
                <p class="when">{{ when }}</p>
            </template>
            <p v-else class="lead opening" role="status">Открываем…</p>
        </div>
    </main>
</template>

<style scoped>
.countdown { position: fixed; inset: 0; display: grid; place-items: center; overflow: hidden; background: var(--ui-night) center / cover no-repeat; color: var(--ui-cream); font-family: var(--ui-font); }
.countdown::before { content: ''; position: absolute; inset: 0; background: radial-gradient(ellipse at 50% 50%, rgb(10 17 33 / 35%), rgb(10 17 33 / 80%)); }
.snow { position: absolute; inset: 0; pointer-events: none; }
.snow i { position: absolute; top: -20px; border-radius: 50%; background: #fff6db; opacity: .45; animation: fall linear infinite; }
@keyframes fall { to { transform: translate3d(30px, 110vh, 0); } }
.card { position: relative; padding: clamp(16px, 4vmin, 48px); text-align: center; }
h1 { margin: 0 0 clamp(12px, 4vmin, 40px); font-size: clamp(40px, 11vmin, 140px); font-weight: 800; font-variation-settings: var(--ui-display-style); line-height: 1.05; letter-spacing: -.025em; text-shadow: 0 .03em #78472f, 0 .07em .15em #080f24; }
h1 span { display: block; color: var(--ui-gold); font-size: .3em; font-weight: 650; letter-spacing: 0; font-variation-settings: normal; }
.lead { margin: 0 0 clamp(10px, 2.5vmin, 24px); color: var(--ui-muted); font-size: clamp(18px, 4vmin, 40px); }
.opening { animation: pulse 1s ease-in-out infinite alternate; }
@keyframes pulse { to { opacity: .5; } }
.cells { display: flex; justify-content: center; gap: clamp(8px, 2.5vmin, 28px); }
.cell { display: flex; flex-direction: column; align-items: center; min-width: clamp(64px, 16vmin, 170px); padding: clamp(8px, 2vmin, 20px) clamp(6px, 1.5vmin, 16px); background: var(--ui-panel-fill); border: 2px solid var(--ui-brass); border-radius: 14px; box-shadow: 0 12px 30px #080f24a0; }
.cell b { font-size: clamp(32px, 9vmin, 110px); font-weight: 750; font-variant-numeric: tabular-nums; line-height: 1; color: var(--ui-cream); }
.cell small { margin-top: .4em; font-size: clamp(12px, 2.4vmin, 26px); color: var(--ui-gold); }
.when { margin: clamp(12px, 3vmin, 32px) 0 0; color: var(--ui-muted); font-size: clamp(14px, 2.8vmin, 30px); }
@media (prefers-reduced-motion: reduce) { .snow, .opening { animation: none; display: none; } .opening { display: block; } }
</style>
