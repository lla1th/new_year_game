import type { SpeakerId } from '../data/types';

/**
 * «Голоса» персонажей: не речь, а ноты зимнего игрушечного оркестра под печать реплики —
 * шкатулка, игрушечное пианино, бубенцы, челеста, колокола, ксилофон, туба (те же тембры, что в музыке игры).
 * У каждого героя свой инструмент и регистр, чтобы на слух было понятно, кто говорит.
 * Звук синтезируется на лету (Web Audio), файлов не нужно.
 */

/** Обертон: [кратность частоты, громкость, доля общего затухания]. */
type Partial = readonly [ratio: number, amp: number, decay: number];

export interface Timbre {
    partials: readonly Partial[];
    /** Затухание удара, с (у духовых — длина ноты). */
    decay: number;
    /** Атака, с. */
    attack: number;
    /** Духовые держат ноту ровно и снимают её, а не затухают как удар. */
    sustained?: boolean;
    /** Шумовая часть (бубенцы, деревяшка, дыхание флейты): полосовой фильтр. */
    noise?: { freq: number; q: number; amp: number; decay: number };
    /** Тремоло / вибрато, Гц. */
    vibrato?: number;
    /** Приглушение: срез ФНЧ, Гц. */
    cutoff?: number;
}

export const INSTRUMENTS = {
    musicBox:   { partials: [[1, 1, 1], [2, 0.25, 0.5], [5.4, 0.12, 0.2]], decay: 0.55, attack: 0.002 },
    toyPiano:   { partials: [[1, 1, 1], [2.7, 0.45, 0.4], [5.4, 0.2, 0.2], [8.9, 0.08, 0.1]], decay: 0.35, attack: 0.002 },
    celesta:    { partials: [[1, 1, 1], [4, 0.22, 0.35]], decay: 0.5, attack: 0.003 },
    glocken:    { partials: [[1, 1, 1], [2.76, 0.5, 0.4], [5.4, 0.25, 0.2]], decay: 0.7, attack: 0.001 },
    triangle:   { partials: [[1, 1, 1], [2.32, 0.6, 0.8], [4.25, 0.4, 0.6], [6.63, 0.25, 0.5]], decay: 0.9, attack: 0.001 },
    sleighBells:{ partials: [[1, 0.6, 1], [1.48, 0.5, 0.8], [2.13, 0.4, 0.6]], decay: 0.16, attack: 0.001, noise: { freq: 7000, q: 1.2, amp: 0.7, decay: 0.12 } },
    handBell:   { partials: [[1, 1, 1], [2.0, 0.4, 0.6], [3.0, 0.25, 0.4], [4.2, 0.12, 0.3]], decay: 0.8, attack: 0.002 },
    churchBell: { partials: [[0.5, 0.45, 1.3], [1, 1, 1], [1.19, 0.5, 0.8], [1.5, 0.35, 0.7], [2, 0.3, 0.5], [3, 0.15, 0.3]], decay: 1.4, attack: 0.002 },
    glassHarp:  { partials: [[1, 1, 1], [2, 0.15, 0.6], [3, 0.06, 0.4]], decay: 0.5, attack: 0.04, vibrato: 5 },
    vibraphone: { partials: [[1, 1, 1], [4, 0.15, 0.3]], decay: 0.7, attack: 0.003, vibrato: 6 },
    xylophone:  { partials: [[1, 1, 1], [3.93, 0.4, 0.3], [9.5, 0.1, 0.1]], decay: 0.13, attack: 0.001, noise: { freq: 3000, q: 2, amp: 0.15, decay: 0.02 } },
    marimba:    { partials: [[1, 1, 1], [3.99, 0.3, 0.2], [10, 0.05, 0.08]], decay: 0.3, attack: 0.002 },
    kalimba:    { partials: [[1, 1, 1], [5.4, 0.18, 0.15], [6.3, 0.1, 0.1]], decay: 0.4, attack: 0.002 },
    woodBlock:  { partials: [[1, 1, 1], [2.47, 0.35, 0.5]], decay: 0.06, attack: 0.001, noise: { freq: 2500, q: 3, amp: 0.4, decay: 0.015 } },
    harp:       { partials: [[1, 1, 1], [2, 0.4, 0.6], [3, 0.2, 0.4], [4, 0.1, 0.3]], decay: 0.6, attack: 0.003 },
    harpsichord:{ partials: [[1, 0.8, 1], [2, 0.6, 0.7], [3, 0.5, 0.5], [4, 0.35, 0.4], [5, 0.25, 0.3], [6, 0.15, 0.2]], decay: 0.3, attack: 0.001, cutoff: 5000 },
    pizzicato:  { partials: [[1, 1, 1], [2, 0.5, 0.6], [3, 0.3, 0.4], [4, 0.15, 0.3]], decay: 0.18, attack: 0.002, cutoff: 2500 },
    calliope:   { partials: [[1, 1, 1], [2, 0.35, 1], [3, 0.12, 1]], decay: 0.14, attack: 0.015, sustained: true, vibrato: 5.5, noise: { freq: 1800, q: 0.8, amp: 0.06, decay: 0.08 } },
    ocarina:    { partials: [[1, 1, 1], [2, 0.08, 1], [3, 0.04, 1]], decay: 0.16, attack: 0.03, sustained: true, noise: { freq: 1200, q: 0.7, amp: 0.08, decay: 0.1 } },
    brass:      { partials: [[1, 1, 1], [2, 0.7, 1], [3, 0.5, 1], [4, 0.3, 1], [5, 0.18, 1]], decay: 0.13, attack: 0.025, sustained: true, cutoff: 3000 },
    tuba:       { partials: [[1, 1, 1], [2, 0.6, 1], [3, 0.35, 1], [4, 0.15, 1]], decay: 0.18, attack: 0.03, sustained: true, cutoff: 900 },
    bassoon:    { partials: [[1, 0.7, 1], [2, 1, 1], [3, 0.6, 1], [4, 0.3, 1], [5, 0.2, 1]], decay: 0.17, attack: 0.025, sustained: true, cutoff: 1400 },
} satisfies Record<string, Timbre>;

export type InstrumentId = keyof typeof INSTRUMENTS;

export interface Voice {
    instrument: InstrumentId;
    /** Базовая нота, Гц. */
    freq: number;
    /** Разброс по нотам пентатоники вверх от базовой, в полутонах. */
    spread: number;
    /** Нота на каждый N-й напечатанный символ (больше — речь медленнее и весомее). */
    every: number;
    /** Громкость относительно остальных голосов. */
    gain?: number;
}

// Ноты: C3 131, G3 196, A3 220, C4 262, D4 294, E4 330, G4 392, A4 440, C5 523, D5 587, E5 659, G5 784, A5 880, C6 1047, E6 1319
export const VOICES: Record<SpeakerId, Voice> = {
    ksyusha:     { instrument: 'musicBox',    freq: 523,  spread: 9, every: 3 },
    spitz:       { instrument: 'sleighBells', freq: 2100, spread: 4, every: 2, gain: 0.6 },
    snail:       { instrument: 'glassHarp',   freq: 220,  spread: 4, every: 7, gain: 1.2 },
    vasilisa:    { instrument: 'kalimba',     freq: 659,  spread: 7, every: 4 },
    nika:        { instrument: 'toyPiano',    freq: 784,  spread: 9, every: 3, gain: 0.8 },
    lekha:       { instrument: 'marimba',     freq: 196,  spread: 9, every: 3, gain: 1.2 },
    sveta:       { instrument: 'glocken',     freq: 1047, spread: 7, every: 4, gain: 0.7 },
    snowman:     { instrument: 'ocarina',     freq: 440,  spread: 7, every: 4 },
    owl:         { instrument: 'ocarina',     freq: 294,  spread: 2, every: 6, gain: 1.1 },
    tik:         { instrument: 'woodBlock',   freq: 1600, spread: 0, every: 2, gain: 0.8 },
    tak:         { instrument: 'woodBlock',   freq: 1050, spread: 0, every: 2, gain: 0.8 },
    pendulum:    { instrument: 'churchBell',  freq: 196,  spread: 4, every: 7, gain: 0.8 },
    vendor:      { instrument: 'calliope',    freq: 262,  spread: 9, every: 3, gain: 0.8 },
    ball:        { instrument: 'celesta',     freq: 1319, spread: 7, every: 4, gain: 0.7 },
    penguin:     { instrument: 'pizzicato',   freq: 440,  spread: 9, every: 2, gain: 0.9 },
    crow:        { instrument: 'harpsichord', freq: 587,  spread: 7, every: 2, gain: 0.6 },
    konditer:    { instrument: 'celesta',     freq: 392,  spread: 9, every: 3 },
    pryanya:     { instrument: 'xylophone',   freq: 880,  spread: 9, every: 2 },
    marmeladych: { instrument: 'vibraphone',  freq: 175,  spread: 7, every: 4, gain: 1.2 },
    bryuzgin:    { instrument: 'bassoon',     freq: 110,  spread: 4, every: 4, gain: 0.9 },
    samovarova:  { instrument: 'handBell',    freq: 440,  spread: 7, every: 4, gain: 0.8 },
    fifa:        { instrument: 'harp',        freq: 659,  spread: 12, every: 3 },
    peacock:     { instrument: 'brass',       freq: 523,  spread: 7, every: 3, gain: 0.6 },
    plombir:     { instrument: 'glassHarp',   freq: 659,  spread: 7, every: 4, gain: 0.9 },
    ledenchik:   { instrument: 'triangle',    freq: 2600, spread: 4, every: 4, gain: 0.5 },
    walrus:      { instrument: 'tuba',        freq: 87,   spread: 7, every: 4, gain: 1.1 },
};

/** Мажорная пентатоника: ноты складываются в мелодию, а не в шум. */
const PENTA = [0, 2, 4, 7, 9, 12];

const SILENT = /[\s.,!?;:…—–\-«»"'()]/;

/** Звучать ли на напечатанные символы [from, to): только на буквах, раз в every символов. */
export function shouldBlip(voice: Voice, text: string, from: number, to: number): string | null {
    for (let i = from; i < to; i++) {
        const ch = text[i];
        if (!ch || SILENT.test(ch)) continue;
        if (i % voice.every === 0) return ch;
    }
    return null;
}

/** Нота для символа: одна и та же буква у одного героя звучит одинаково. */
export function blipFreq(voice: Voice, ch: string): number {
    const code = ch.toLowerCase().codePointAt(0) ?? 0;
    const steps = PENTA.filter(s => s <= voice.spread);
    const semis = steps[(code * 7) % steps.length];
    return voice.freq * Math.pow(2, semis / 12);
}

const noiseCache = new WeakMap<BaseAudioContext, AudioBuffer>();
function noiseBuffer(ctx: BaseAudioContext): AudioBuffer {
    let b = noiseCache.get(ctx);
    if (!b) {
        b = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.3), ctx.sampleRate);
        const d = b.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
        noiseCache.set(ctx, b);
    }
    return b;
}

/** Огибающая: удар с затуханием или ровная нота духовых. */
function envelope(g: GainNode, t: number, peak: number, attack: number, decay: number, sustained: boolean | undefined): number {
    g.gain.setValueAtTime(0.0001, t);
    if (sustained) {
        g.gain.linearRampToValueAtTime(peak, t + attack);
        g.gain.setValueAtTime(peak, t + decay);
        g.gain.linearRampToValueAtTime(0.0001, t + decay + 0.06);
        return t + decay + 0.07;
    }
    g.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + attack + decay);
    return t + attack + decay + 0.02;
}

/** Одна нота инструмента героя. */
export function playBlip(ctx: BaseAudioContext, out: AudioNode, voice: Voice, ch: string, volume: number): void {
    const tim: Timbre = INSTRUMENTS[voice.instrument];
    const t = ctx.currentTime;
    const f = blipFreq(voice, ch);
    const nyq = ctx.sampleRate / 2 - 1000;
    const total = tim.partials.reduce((s, p) => s + p[1], 0);
    const peak = 0.16 * volume * (voice.gain ?? 1);

    let bus: AudioNode = out;
    if (tim.cutoff) {
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = tim.cutoff;
        lp.connect(out);
        bus = lp;
    }

    let lfoGain: GainNode | null = null;
    let lfo: OscillatorNode | null = null;
    if (tim.vibrato) {
        lfo = ctx.createOscillator();
        lfo.frequency.value = tim.vibrato;
        lfoGain = ctx.createGain();
        lfoGain.gain.value = f * 0.006;
        lfo.connect(lfoGain);
    }

    let end = t;
    for (const [ratio, amp, dk] of tim.partials) {
        const pf = f * ratio;
        if (pf > nyq) continue;
        const osc = ctx.createOscillator();
        osc.frequency.value = pf;
        if (lfoGain) lfoGain.connect(osc.frequency);
        const g = ctx.createGain();
        const stop = envelope(g, t, (peak * amp) / total * 1.6, tim.attack, tim.sustained ? tim.decay : tim.decay * dk, tim.sustained);
        osc.connect(g).connect(bus);
        osc.start(t);
        osc.stop(stop);
        end = Math.max(end, stop);
    }

    if (tim.noise) {
        const src = ctx.createBufferSource();
        src.buffer = noiseBuffer(ctx);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = tim.noise.freq;
        bp.Q.value = tim.noise.q;
        const g = ctx.createGain();
        const stop = envelope(g, t, peak * tim.noise.amp, 0.001, tim.noise.decay, false);
        src.connect(bp).connect(g).connect(bus);
        src.start(t);
        src.stop(stop);
        end = Math.max(end, stop);
    }

    lfo?.start(t);
    lfo?.stop(end);
}
