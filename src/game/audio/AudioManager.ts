import { DEFAULT_SETTINGS, type Settings } from '../../state/SaveService';
import { effectiveVolume } from './volume';
import { playSynthVoice, voiceDetune, type Voice } from './talkBlips';

export const CROSSFADE_MS = 1500;
const AMBIENT_FACTOR = 0.25;   // background noise stays quiet

/** The parts of Phaser's sound system the manager uses (kept small for tests). */
export interface SoundLike { key: string; volume: number; isPlaying: boolean; play(): unknown; stop(): unknown; destroy(): unknown; setVolume(v: number): unknown }
export interface SoundManagerLike {
    add(key: string, cfg: { loop?: boolean; volume?: number }): SoundLike;
    play(key: string, cfg?: { volume?: number; pan?: number; rate?: number; detune?: number }): unknown;
}

interface Track { key: string; sound: SoundLike; from: number; to: number; t0: number; stopAtEnd: boolean }

/**
 * Music with a 1.5 s crossfade (one track at a time), one-shot effects, quiet ambience.
 * Nothing sounds before unlock() (the first user interaction — browser rule). Missing files are skipped silently.
 */
export class AudioManager {
    private settings: Settings = { ...DEFAULT_SETTINGS };
    private paused = false;
    private muted = false;   // идёт видеоролик со своим звуком: музыка и фон молчат
    private unlocked = false;
    private wanted: string | null = null;          // music that should be playing
    private music: Track | null = null;
    private fading: Track[] = [];
    private ambientWanted: string | null = null;
    private ambient: SoundLike | null = null;

    constructor(
        private readonly mgr: SoundManagerLike,
        private readonly has: (key: string) => boolean,
        private readonly now: () => number,
        /** Web Audio для синтеза «голосов» (null — нет Web Audio, голоса молчат). */
        private readonly synth: () => { ctx: AudioContext; out: AudioNode } | null = () => null,
    ) {}

    /** Call on the first pointerdown/keydown. */
    unlock(): void {
        if (this.unlocked) return;
        this.unlocked = true;
        this.startWanted();
        this.syncAmbient();
    }

    playMusic(key: string): void {
        if (this.wanted === key && (this.music?.key === key || !this.canPlayMusic())) return;
        this.wanted = key;
        this.startWanted();
    }

    /** The track is wanted, playing or still fading out: its file must stay loaded. */
    isUsing(key: string): boolean {
        return this.wanted === key || this.music?.key === key || this.fading.some(f => f.key === key);
    }

    playSfx(key: string, gain = 1, pan = 0): void {
        const v = effectiveVolume(this.settings.sfxVolume, false, false) * gain;
        if (!this.unlocked || v === 0 || !this.has(key)) return;
        this.mgr.play(key, pan ? { volume: v, pan } : { volume: v });
    }

    /** Характерный звук персонажа в начале реплики (громкость — как у эффектов). */
    playVoice(voice: Voice): void {
        const v = effectiveVolume(this.settings.sfxVolume, false, false) * (voice.gain ?? 1);
        if (!this.unlocked || v === 0) return;
        const detune = voiceDetune();
        if ('sample' in voice) {
            if (this.has(voice.sample)) this.mgr.play(voice.sample, { volume: v, rate: voice.rate ?? 1, detune });
            return;
        }
        const s = this.synth();
        if (s && s.ctx.state === 'running') playSynthVoice(s.ctx, s.out, voice.synth, v, detune);
    }

    /** New files were loaded: start the wanted music / ambience if they were missing before. */
    refresh(): void {
        this.startWanted();
        this.syncAmbient();
    }

    /** Background noise of the level (null = none). */
    playAmbient(key: string | null): void {
        this.ambientWanted = key;
        this.syncAmbient();
    }

    setPaused(p: boolean): void {
        this.paused = p;
        this.update();
    }

    /** Ролик со своим звуком: музыка и фоновый шум уровня приглушаются до тишины и возвращаются после —
     *  нарастанием: иначе старая тема на полной громкости наложилась бы на музыку следующей локации. */
    setMuted(m: boolean): void {
        if (m === this.muted) return;
        this.muted = m;
        if (m) {
            for (const f of this.fading) { f.sound.stop(); f.sound.destroy(); }
            this.fading = [];
        } else if (this.music) Object.assign(this.music, { from: 0, t0: this.now() });
        this.update();
    }

    applySettings(s: Settings): void {
        const wasSilent = this.settings.musicVolume === 0;
        this.settings = { ...s };
        if (s.musicVolume === 0) this.stopAllMusic();            // 0 = no music at all, not "quiet"
        else if (wasSilent) this.startWanted();
        this.syncAmbient();
        this.update();
    }

    /** Called every frame: fades and volume changes. */
    update(): void {
        const t = this.now();
        const target = this.musicVolume();
        if (this.music) {
            const m = this.music;
            m.to = target;
            const k = this.muted ? 1 : Math.min(1, (t - m.t0) / CROSSFADE_MS);
            m.sound.setVolume(m.from + (m.to - m.from) * k);
        }
        this.fading = this.fading.filter(f => {
            const k = Math.min(1, (t - f.t0) / CROSSFADE_MS);
            f.sound.setVolume(f.from * (1 - k));
            if (k < 1) return true;
            f.sound.stop();
            f.sound.destroy();
            return false;
        });
        if (this.ambient) this.ambient.setVolume(this.muted ? 0 : effectiveVolume(this.settings.sfxVolume, false, false) * AMBIENT_FACTOR);
    }

    private musicVolume(): number {
        return this.muted ? 0 : effectiveVolume(this.settings.musicVolume, this.paused, true);
    }

    private canPlayMusic(): boolean {
        return this.unlocked && this.settings.musicVolume > 0;
    }

    private startWanted(): void {
        if (!this.canPlayMusic()) return;
        const key = this.wanted;
        if (this.music?.key === key) return;
        if (this.music) {   // the old track fades out (only one track keeps playing)
            this.fading.push({ ...this.music, from: this.music.sound.volume, to: 0, t0: this.now(), stopAtEnd: true });
            this.music = null;
        }
        if (!key || !this.has(key)) return;   // no file yet: silence
        const sound = this.mgr.add(key, { loop: true, volume: 0 });
        sound.play();
        this.music = { key, sound, from: 0, to: this.musicVolume(), t0: this.now(), stopAtEnd: false };
    }

    private stopAllMusic(): void {
        for (const tr of [...this.fading, ...(this.music ? [this.music] : [])]) { tr.sound.stop(); tr.sound.destroy(); }
        this.fading = [];
        this.music = null;
    }

    private syncAmbient(): void {
        const v = effectiveVolume(this.settings.sfxVolume, false, false) * AMBIENT_FACTOR;
        const key = this.unlocked && v > 0 ? this.ambientWanted : null;
        if (this.ambient && this.ambient.key === key) return;
        if (this.ambient) { this.ambient.stop(); this.ambient.destroy(); this.ambient = null; }
        if (!key || !this.has(key)) return;
        this.ambient = this.mgr.add(key, { loop: true, volume: v });
        this.ambient.play();
    }
}

let instance: AudioManager | null = null;

/** The game-wide audio manager (created with the Phaser game). */
export function setAudio(a: AudioManager | null): void { instance = a; }
export function getAudio(): AudioManager | null { return instance; }
