/**
 * iPhone: звук игры (Web Audio Phaser) по умолчанию считается «фоновым» и молчит в динамике, когда включён
 * беззвучный режим (переключатель сбоку / кнопка действия), — в наушниках при этом слышен. Ролики (<video>)
 * играют всегда: это «воспроизведение медиа». Просим систему считать звук игры тем же воспроизведением.
 *
 * - Safari 17+ (iOS 17+): Audio Session API — `navigator.audioSession.type = 'playback'` (MDN: AudioSession.type),
 *   до начала звука;
 * - старые iOS: тот же режим включает играющий HTML <audio> — по первому касанию запускаем беззвучную петлю.
 *
 * Побочный эффект «playback»: музыка другого приложения (плеер) ставится на паузу, когда игра начинает звучать.
 */

interface AudioSessionLike { type: string }

function session (): AudioSessionLike | undefined {
    return typeof navigator !== 'undefined' ? (navigator as Navigator & { audioSession?: AudioSessionLike }).audioSession : undefined;
}

/** Вызвать как можно раньше, до первого звука. true — браузер умеет Audio Session API. */
export function preferMediaPlayback (): boolean {
    const s = session();
    if (!s) return false;
    try {
        s.type = 'playback';
        return true;
    } catch {
        return false;
    }
}

/** WAV: 0,1 с тишины, 8 кГц, 8 бит, моно. */
export function silentWav (): Uint8Array {
    const samples = 800;
    const buf = new ArrayBuffer(44 + samples);
    const v = new DataView(buf);
    const text = (at: number, s: string) => { for (let i = 0; i < s.length; i++) v.setUint8(at + i, s.charCodeAt(i)); };
    text(0, 'RIFF'); v.setUint32(4, 36 + samples, true); text(8, 'WAVE');
    text(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true);
    text(36, 'data'); v.setUint32(40, samples, true);
    new Uint8Array(buf, 44).fill(128);   // 8-битная тишина — середина шкалы
    return new Uint8Array(buf);
}

let loop: HTMLAudioElement | null = null;

/**
 * Запасной путь для iOS без Audio Session API: вызвать из жеста игрока (касание). Беззвучная петля держит
 * режим «воспроизведение»; пока вкладка скрыта — на паузе, чтобы не висеть плеером на экране блокировки.
 */
export function unmuteWithSilentLoop (): void {
    if (loop) {   // первая попытка могла не пройти — пробуем на каждом касании, пока не заиграет
        if (loop.paused && !document.hidden) void loop.play().catch(() => {});
        return;
    }
    if (session() || typeof document === 'undefined' || !/iPad|iPhone|iPod|Macintosh/.test(navigator.userAgent)
        || !('ontouchend' in document)) return;
    loop = document.createElement('audio');
    loop.src = URL.createObjectURL(new Blob([silentWav() as BlobPart], { type: 'audio/wav' }));
    loop.loop = true;
    loop.setAttribute('playsinline', '');
    loop.setAttribute('x-webkit-airplay', 'deny');
    const play = () => { void loop?.play().catch(() => { /* без жеста не дадут — попробуем при следующем касании */ }); };
    play();
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) loop?.pause();
        else play();
    });
}
