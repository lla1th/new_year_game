import type { SpeakerId } from '../data/types';

/**
 * «Голоса» персонажей: не речь, а короткие писки под печать текста (как в старых квестах),
 * у каждого свой тембр, высота и ритм — чтобы на слух было понятно, кто говорит.
 * Звук синтезируется на лету (Web Audio), файлов не нужно.
 */
export interface Voice {
    wave: OscillatorType;
    /** Базовая высота, Гц. */
    freq: number;
    /** Разброс высоты по слогам, в полутонах (берётся из пентатоники). */
    spread: number;
    /** Длина писка, мс. */
    dur: number;
    /** Писк на каждый N-й напечатанный символ (больше — речь медленнее и весомее). */
    every: number;
    /** Во сколько раз меняется высота к концу писка (1 — ровно, >1 вверх, <1 вниз). */
    slide?: number;
    /** Дрожание голоса, Гц (0 — нет). */
    vibrato?: number;
    /** Приглушение: срез ФНЧ, Гц. */
    cutoff?: number;
    /** Громкость относительно остальных голосов. */
    gain?: number;
}

export const VOICES: Record<SpeakerId, Voice> = {
    ksyusha:     { wave: 'triangle', freq: 540,  spread: 5, dur: 55,  every: 3 },
    spitz:       { wave: 'square',   freq: 760,  spread: 4, dur: 38,  every: 2, slide: 1.35, cutoff: 3200, gain: 0.55 },
    snail:       { wave: 'sine',     freq: 170,  spread: 2, dur: 140, every: 6, vibrato: 5, gain: 1.3 },
    vasilisa:    { wave: 'sine',     freq: 640,  spread: 3, dur: 90,  every: 4, slide: 0.7, vibrato: 7 },
    nika:        { wave: 'triangle', freq: 660,  spread: 6, dur: 45,  every: 2 },
    lekha:       { wave: 'square',   freq: 250,  spread: 4, dur: 55,  every: 3, cutoff: 1600, gain: 0.6 },
    sveta:       { wave: 'sine',     freq: 700,  spread: 4, dur: 70,  every: 3, vibrato: 4 },
    snowman:     { wave: 'triangle', freq: 300,  spread: 3, dur: 90,  every: 4, cutoff: 900, gain: 1.4 },
    owl:         { wave: 'sine',     freq: 400,  spread: 2, dur: 130, every: 5, slide: 0.78, gain: 1.2 },
    tik:         { wave: 'square',   freq: 1250, spread: 2, dur: 22,  every: 2, cutoff: 4000, gain: 0.45 },
    tak:         { wave: 'square',   freq: 880,  spread: 2, dur: 22,  every: 2, cutoff: 3000, gain: 0.45 },
    pendulum:    { wave: 'sine',     freq: 210,  spread: 1, dur: 160, every: 6, vibrato: 2, gain: 1.3 },
    vendor:      { wave: 'sawtooth', freq: 230,  spread: 5, dur: 55,  every: 3, cutoff: 1400, gain: 0.6 },
    ball:        { wave: 'sine',     freq: 1450, spread: 7, dur: 50,  every: 3, slide: 1.2, gain: 0.7 },
    penguin:     { wave: 'square',   freq: 520,  spread: 5, dur: 30,  every: 2, cutoff: 2200, gain: 0.5 },
    crow:        { wave: 'sawtooth', freq: 470,  spread: 4, dur: 70,  every: 3, slide: 0.75, cutoff: 2600, gain: 0.55 },
    konditer:    { wave: 'triangle', freq: 290,  spread: 4, dur: 70,  every: 3, vibrato: 3 },
    pryanya:     { wave: 'sine',     freq: 820,  spread: 6, dur: 45,  every: 2, slide: 1.25 },
    marmeladych: { wave: 'triangle', freq: 200,  spread: 3, dur: 100, every: 4, slide: 0.9, gain: 1.2 },
    bryuzgin:    { wave: 'sawtooth', freq: 150,  spread: 2, dur: 80,  every: 4, slide: 0.85, cutoff: 900, gain: 0.8 },
    samovarova:  { wave: 'triangle', freq: 430,  spread: 4, dur: 80,  every: 3, vibrato: 6 },
    fifa:        { wave: 'square',   freq: 920,  spread: 5, dur: 60,  every: 3, slide: 1.15, cutoff: 3000, gain: 0.45 },
    peacock:     { wave: 'sawtooth', freq: 520,  spread: 7, dur: 75,  every: 3, slide: 1.3, cutoff: 2400, gain: 0.5 },
    plombir:     { wave: 'sine',     freq: 340,  spread: 3, dur: 85,  every: 4, cutoff: 1200, gain: 1.2 },
    ledenchik:   { wave: 'sine',     freq: 1150, spread: 5, dur: 40,  every: 2, gain: 0.8 },
    walrus:      { wave: 'square',   freq: 120,  spread: 2, dur: 110, every: 5, slide: 0.8, cutoff: 700, gain: 0.9 },
};

/** Мажорная пентатоника: писки складываются в «мелодию», а не в шум. */
const PENTA = [0, 2, 4, 7, 9, 12];

const SILENT = /[\s.,!?;:…—–\-«»"'()]/;

/** Пищать ли на символ с индексом i (считаются только видимые буквы). */
export function shouldBlip(voice: Voice, text: string, from: number, to: number): string | null {
    for (let i = from; i < to; i++) {
        const ch = text[i];
        if (!ch || SILENT.test(ch)) continue;
        if (i % voice.every === 0) return ch;
    }
    return null;
}

/** Высота писка для символа: одна и та же буква у одного героя звучит одинаково. */
export function blipFreq(voice: Voice, ch: string): number {
    const code = ch.toLowerCase().codePointAt(0) ?? 0;
    const steps = PENTA.filter(s => s <= voice.spread);
    const semis = steps[(code * 7) % steps.length];
    return voice.freq * Math.pow(2, semis / 12);
}

/** Один писк: осциллятор → (ФНЧ) → огибающая → выход. */
export function playBlip(ctx: AudioContext, out: AudioNode, voice: Voice, ch: string, volume: number): void {
    const t = ctx.currentTime;
    const d = voice.dur / 1000;
    const f = blipFreq(voice, ch);

    const osc = ctx.createOscillator();
    osc.type = voice.wave;
    osc.frequency.setValueAtTime(f, t);
    if (voice.slide && voice.slide !== 1) osc.frequency.exponentialRampToValueAtTime(f * voice.slide, t + d);

    let lfo: OscillatorNode | null = null;
    if (voice.vibrato) {
        lfo = ctx.createOscillator();
        const depth = ctx.createGain();
        lfo.frequency.value = voice.vibrato * 4;
        depth.gain.value = f * 0.03;
        lfo.connect(depth).connect(osc.frequency);
    }

    const env = ctx.createGain();
    const peak = 0.12 * volume * (voice.gain ?? 1);
    env.gain.setValueAtTime(0.0001, t);
    env.gain.exponentialRampToValueAtTime(Math.max(peak, 0.0002), t + Math.min(0.008, d / 4));
    env.gain.exponentialRampToValueAtTime(0.0001, t + d);

    let node: AudioNode = osc;
    if (voice.cutoff) {
        const lp = ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.value = voice.cutoff;
        node = node.connect(lp);
    }
    node.connect(env).connect(out);

    osc.start(t);
    osc.stop(t + d + 0.02);
    lfo?.start(t);
    lfo?.stop(t + d + 0.02);
}
