import type { SpeakerId } from '../data/types';

/**
 * «Голоса» персонажей: не речь, а один короткий характерный звук в начале реплики — чтобы на слух
 * было понятно, кто говорит, и уши не уставали. Звери звучат записями (лай, мяу, карканье, ворчание),
 * остальные — мягкими звуками своего «дела»: Тик тикает, Самоварова пыхтит паром, Сплетников шепчет,
 * Морж щёлкает компостером. Записи — файлы `voice_*` (см. assets.json), остальное синтезируется на лету.
 */

/** Тон: синус/треугольник с glide f0→f1, мягкой атакой и затуханием. */
export interface ToneEv { tone: true; at: number; dur: number; f0: number; f1?: number; wave?: OscillatorType; amp: number; vibrato?: [rate: number, depth: number]; attack?: number }
/** Шум через фильтр (пар, шёпот, снег, щелчок). */
export interface NoiseEv { noise: true; at: number; dur: number; freq: number; q: number; filter?: BiquadFilterType; amp: number; attack?: number }
export type SynthEv = ToneEv | NoiseEv;

export type Voice =
    | { sample: string; rate?: number; gain?: number }
    | { synth: readonly SynthEv[]; gain?: number };

const tone = (at: number, dur: number, f0: number, amp: number, o: Partial<ToneEv> = {}): ToneEv => ({ tone: true, at, dur, f0, amp, ...o });
const noise = (at: number, dur: number, freq: number, q: number, amp: number, o: Partial<NoiseEv> = {}): NoiseEv => ({ noise: true, at, dur, freq, q, amp, ...o });

/** Звон: основной тон + негармонический обертон (колокольчик, стекло, металл). */
const chime = (at: number, dur: number, f: number, amp: number, partial = 2.76): SynthEv[] =>
    [tone(at, dur, f, amp), tone(at, dur * 0.5, f * partial, amp * 0.3)];

export const VOICES: Record<SpeakerId, Voice> = {
    // Ксюша говорит чаще всех — самый тихий и короткий звук: две ноты музыкальной шкатулки
    ksyusha:     { synth: [...chime(0, 0.35, 784, 0.35, 5.4), ...chime(0.09, 0.4, 1047, 0.3, 5.4)] },
    spitz:       { sample: 'voice_spitz', rate: 1.2, gain: 0.55 },
    vasilisa:    { sample: 'voice_cat', rate: 1.05, gain: 0.5 },
    crow:        { sample: 'voice_crow', gain: 0.4 },
    skaters:     { sample: 'voice_grunt', rate: 1.65, gain: 0.3 },
    bryuzgin:    { sample: 'voice_grunt', rate: 0.9, gain: 0.55 },
    // Улитка: медленное стеклянное «м-м-м» с лёгкой дрожью
    snail:       { synth: [tone(0, 0.55, 330, 0.45, { f1: 311, attack: 0.08, vibrato: [5, 4] }), tone(0, 0.45, 660, 0.08, { attack: 0.08 })] },
    // Сова: два мягких «уху»
    owl:         { synth: [tone(0, 0.18, 420, 0.5, { f1: 380, attack: 0.03 }), noise(0, 0.12, 400, 2, 0.05), tone(0.24, 0.26, 400, 0.45, { f1: 350, attack: 0.04 })] },
    // Тик и Так: щелчок шестерёнки, у Тика выше
    tik:         { synth: [tone(0, 0.05, 1900, 0.5, { wave: 'triangle' }), noise(0, 0.02, 3500, 3, 0.25)] },
    tak:         { synth: [tone(0, 0.06, 1150, 0.55, { wave: 'triangle' }), noise(0, 0.025, 2200, 3, 0.25)] },
    // Маятник: тихий бой часов
    pendulum:    { synth: [tone(0, 0.9, 262, 0.45), tone(0, 0.7, 131, 0.2), tone(0, 0.5, 629, 0.1)] },
    // Ника: «бульк» какао из термоса
    nika:        { synth: [tone(0, 0.07, 380, 0.45, { f1: 900 }), tone(0.1, 0.08, 450, 0.4, { f1: 1100 })] },
    // Лёха — короткий звон
    lekha:       { synth: chime(0, 0.3, 520, 0.45, 2.4) },
    // Света: искорка звезды — три быстрые высокие ноты вверх
    sveta:       { synth: [...chime(0, 0.2, 1568, 0.25), ...chime(0.06, 0.2, 2093, 0.22), ...chime(0.12, 0.3, 2637, 0.2)], gain: 1.6 },
    // Морковкин: хруст снега и «дзинь» лампочки-носа
    snowman:     { synth: [noise(0, 0.12, 1800, 1.5, 0.35), noise(0.05, 0.1, 1200, 1.5, 0.25), ...chime(0.13, 0.25, 1760, 0.18)], gain: 2.2 },
    // Пломбир: снег пониже и мягче — он тает
    plombir:     { synth: [noise(0, 0.14, 900, 1.2, 0.35), noise(0.07, 0.12, 700, 1.2, 0.25), tone(0.12, 0.15, 500, 0.2, { f1: 380 })], gain: 2.4 },
    // Дядя Промах: пробковое ружьё тира — «пок»
    vendor:      { synth: [noise(0, 0.03, 1500, 1, 0.5), tone(0, 0.08, 900, 0.4, { f1: 300 })] },
    // Блеск: ёлочный шар — стеклянное «тинь»
    ball:        { synth: chime(0, 0.5, 2349, 0.3, 2.32), gain: 1.3 },
    // Сплетников: шёпот «пс-с»
    penguin:     { synth: [noise(0, 0.05, 5000, 1, 0.3, { filter: 'highpass' }), noise(0.07, 0.22, 4500, 0.8, 0.22, { filter: 'highpass', attack: 0.03 })], gain: 1.8 },
    // Кондитер: звонок кухонного таймера
    konditer:    { synth: chime(0, 0.6, 1319, 0.35, 2.0) },
    // Пряня: прыжок пряничного человечка — «боинг»
    pryanya:     { synth: [tone(0, 0.18, 300, 0.45, { f1: 700, vibrato: [18, 30] })] },
    // Мармеладыч: дрожит как желе — «бр-р-р»
    marmeladych: { synth: [tone(0, 0.35, 220, 0.5, { wave: 'triangle', f1: 200, vibrato: [22, 25], attack: 0.02 })] },
    // Самоварова: пых пара и тонкий свисток
    samovarova:  { synth: [noise(0, 0.25, 1200, 0.7, 0.3, { attack: 0.03 }), tone(0.05, 0.25, 1760, 0.12, { f1: 1900, attack: 0.05 })], gain: 3 },
    // Фифа: обезьяний «у-у!»
    fifa:        { synth: [tone(0, 0.12, 500, 0.4, { f1: 800 }), tone(0.15, 0.14, 550, 0.4, { f1: 950 })] },
    // Маркиз Белопер: важное «ту-ру» фанфары
    peacock:     { synth: [tone(0, 0.12, 392, 0.3, { wave: 'triangle', attack: 0.02 }), tone(0.13, 0.22, 523, 0.3, { wave: 'triangle', attack: 0.02 })], gain: 1.5 },
    // Леденчик: шуршит обёрткой
    ledenchik:   { synth: [noise(0, 0.04, 6000, 2, 0.25), noise(0.06, 0.03, 7000, 2, 0.2), noise(0.11, 0.05, 5500, 2, 0.22), noise(0.18, 0.03, 6500, 2, 0.18)], gain: 4 },
    // Громов: едва слышный шёпот
    gromov:      { synth: [noise(0, 0.09, 3200, 0.9, 0.16, { attack: 0.03 }), noise(0.13, 0.12, 2700, 0.9, 0.13, { attack: 0.04 })], gain: 2 },
    minutkin:    { synth: [tone(0, 0.04, 1420, 0.3, { wave: 'triangle' }), tone(0.1, 0.04, 1080, 0.25)] },
    vara:        { synth: [tone(0, 0.11, 430, 0.25, { f1: 530 }), tone(0.12, 0.09, 410, 0.22, { f1: 350 })] },
    lantern_keeper: { synth: [noise(0, 0.05, 1650, 1.5, 0.17), ...chime(0.06, 0.27, 988, 0.19)] },
    bell_busker: { synth: [...chime(0, 0.34, 659, 0.27), ...chime(0.15, 0.3, 784, 0.22)] },
    orange_seller: { synth: [noise(0, 0.08, 4300, 1.2, 0.15), tone(0.06, 0.14, 510, 0.22, { f1: 710, attack: 0.02 })] },
    // Бар: Хмурыч ворчит, Шкода трещит угольком, Фольга шуршит
    hmurych:     { sample: 'voice_grunt', rate: 0.72, gain: 0.55 },
    shkoda:      { synth: [noise(0, 0.03, 2600, 2, 0.4), tone(0.03, 0.09, 620, 0.35, { f1: 980 }), noise(0.13, 0.03, 3100, 2, 0.35)], gain: 1.6 },
    // Гость в маске лиса: шорох плаща и низкий бархатный тон
    bar_guest:   { synth: [noise(0, 0.07, 900, 1.1, 0.16, { attack: 0.03 }), tone(0.05, 0.16, 210, 0.3, { f1: 165, attack: 0.03 })], gain: 1.5 },
    folga:       { synth: [noise(0, 0.05, 6500, 1.6, 0.25), noise(0.08, 0.06, 5200, 1.6, 0.22), ...chime(0.1, 0.3, 1175, 0.16)], gain: 2.2 },
    // Тётя Зефира: довольный глоток какао; дядя Кадриль: притоп-прихлоп
    fair_guest_1: { synth: [tone(0, 0.12, 380, 0.3, { f1: 520, attack: 0.03 }), noise(0.14, 0.1, 1500, 1, 0.12, { attack: 0.03 })] },
    fair_guest_2: { synth: [noise(0, 0.05, 420, 1.2, 0.35), noise(0.12, 0.04, 2400, 1.2, 0.25)] },
    // Гоша: резиновый скрип шарика
    balloon_boy: { synth: [tone(0, 0.09, 720, 0.25, { f1: 980 }), tone(0.11, 0.08, 900, 0.22, { f1: 1240 })] },
    // Моржик Компостеров: «чик-клац» компостера
    walrus:      { synth: [noise(0, 0.03, 3000, 2, 0.35), tone(0, 0.04, 1400, 0.3, { wave: 'triangle' }), noise(0.11, 0.05, 1600, 2, 0.4), tone(0.11, 0.07, 700, 0.35, { wave: 'triangle' })], gain: 1.4 },
};

/** Файлы, которые нужны голосам (для манифеста и проверки). */
export const VOICE_SAMPLES = [...new Set(Object.values(VOICES).flatMap(v => ('sample' in v ? [v.sample] : [])))];

/** Небольшой разброс высоты (в центах), чтобы повторы не звучали как робот. */
export function voiceDetune(rand = Math.random): number {
    return Math.round((rand() * 2 - 1) * 70);
}

const noiseCache = new WeakMap<BaseAudioContext, AudioBuffer>();
function noiseBuffer(ctx: BaseAudioContext): AudioBuffer {
    let b = noiseCache.get(ctx);
    if (!b) {
        b = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.6), ctx.sampleRate);
        const d = b.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        noiseCache.set(ctx, b);
    }
    return b;
}

/** Мягкая огибающая: атака и экспоненциальное затухание к концу события. */
function envelope(g: GainNode, t: number, peak: number, attack: number, dur: number): number {
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    return t + dur + 0.02;
}

/** Синтезированный звук героя. Громкость невысокая: звук сопровождает реплику, а не перекрикивает музыку. */
export function playSynthVoice(ctx: BaseAudioContext, out: AudioNode, events: readonly SynthEv[], volume: number, detune = 0): void {
    const t0 = ctx.currentTime + 0.01;
    const k = Math.pow(2, detune / 1200);
    const level = 0.22 * volume;
    for (const e of events) {
        const t = t0 + e.at;
        const g = ctx.createGain();
        const stop = envelope(g, t, e.amp * level, e.attack ?? 0.004, e.dur);
        g.connect(out);
        if ('tone' in e) {
            const osc = ctx.createOscillator();
            osc.type = e.wave ?? 'sine';
            osc.frequency.setValueAtTime(e.f0 * k, t);
            if (e.f1) osc.frequency.exponentialRampToValueAtTime(e.f1 * k, t + e.dur);
            if (e.vibrato) {
                const lfo = ctx.createOscillator();
                const depth = ctx.createGain();
                lfo.frequency.value = e.vibrato[0];
                depth.gain.value = e.vibrato[1];
                lfo.connect(depth).connect(osc.frequency);
                lfo.start(t);
                lfo.stop(stop);
            }
            osc.connect(g);
            osc.start(t);
            osc.stop(stop);
        } else {
            const src = ctx.createBufferSource();
            src.buffer = noiseBuffer(ctx);
            const f = ctx.createBiquadFilter();
            f.type = e.filter ?? 'bandpass';
            f.frequency.value = e.freq * k;
            f.Q.value = e.q;
            src.connect(f).connect(g);
            src.start(t);
            src.stop(stop);
        }
    }
}
