"""Звуки отправления экспресса (сцена после титров).

Собирает 8 эффектов из CC0-записей OpenGameArt и синтеза:

    python3 -I tools/audio/build_express_departure.py <папка-с-исходниками> public/assets/audio/sfx

В папке с исходниками должны лежать (скачать вручную, источники и лицензии — public/assets/audio/CREDITS.md):
    steam_whistle.wav                          https://opengameart.org/content/steam-whistle
    steam_hisses/steam hisses - Marker #N.wav  https://opengameart.org/content/steam-release-sounds (steam_hisses.zip)
    100-CC0-wood-metal-SFX/*.ogg               https://opengameart.org/content/100-cc0-metal-and-wood-sfx
    generator_loop.wav                         https://opengameart.org/content/steam-boiler-sound-loop

Нужны numpy и ffmpeg (libvorbis, aac). Каждый эффект пишется в <имя>.ogg и <имя>.m4a, моно 44,1 кГц.
"""
import subprocess
import sys
from pathlib import Path

import numpy as np

SR = 44100
RNG = np.random.default_rng(2026)


def load(path: Path) -> np.ndarray:
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).astype(np.float64)


def trim(x: np.ndarray, db: float = -40) -> np.ndarray:
    """Срезать тишину в начале и конце."""
    thr = np.max(np.abs(x)) * 10 ** (db / 20)
    idx = np.flatnonzero(np.abs(x) > thr)
    return x[idx[0]:idx[-1] + 1] if len(idx) else x


def lowpass(x: np.ndarray, hz: float, slope: float = 2.0) -> np.ndarray:
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(X / np.sqrt(1 + (f / hz) ** (2 * slope)), len(x))


def resample(x: np.ndarray, rate: float) -> np.ndarray:
    """rate < 1 — ниже и длиннее (тяжелее металл)."""
    n = int(len(x) / rate)
    return np.interp(np.arange(n) * rate, np.arange(len(x)), x)


def fade(x: np.ndarray, fin: float = 0.005, fout: float = 0.05) -> np.ndarray:
    x = x.copy()
    a, b = int(fin * SR), int(fout * SR)
    if a: x[:a] *= np.linspace(0, 1, a)
    if b: x[-b:] *= np.linspace(1, 0, b) ** 2
    return x


def mix(length: float, parts: list[tuple[float, np.ndarray, float]]) -> np.ndarray:
    out = np.zeros(int(length * SR))
    for t, s, g in parts:
        i = int(t * SR)
        n = min(len(s), len(out) - i)
        if n > 0: out[i:i + n] += s[:n] * g
    return out


def reverb(x: np.ndarray, seconds: float = 1.2, wet: float = 0.25) -> np.ndarray:
    """Простой хвост перрона: свёртка с затухающим шумом."""
    n = int(seconds * SR)
    ir = RNG.standard_normal(n) * np.exp(-np.arange(n) / (SR * seconds / 6))
    ir = lowpass(ir, 3500)
    ir /= np.sqrt(np.sum(ir ** 2))
    dry = np.pad(x, (0, n))
    y = np.fft.irfft(np.fft.rfft(dry) * np.fft.rfft(ir, len(dry)), len(dry))
    return dry * (1 - wet) + y * wet * np.max(np.abs(dry)) / (np.max(np.abs(y)) + 1e-9)


def normalize(x: np.ndarray, peak_db: float = -3) -> np.ndarray:
    return x / (np.max(np.abs(x)) + 1e-9) * 10 ** (peak_db / 20)


# --- эффекты --------------------------------------------------------------------------------------------

def conductor_whistle() -> np.ndarray:
    """Свисток кондуктора с горошиной: короткий + длинный, трель ~30 Гц."""
    def blast(sec: float) -> np.ndarray:
        t = np.arange(int(sec * SR)) / SR
        trill = np.sin(2 * np.pi * 31 * t + RNG.uniform(0, 6))
        freq = 2850 + 140 * trill
        tone = np.sin(2 * np.pi * np.cumsum(freq) / SR) * (0.7 + 0.3 * trill)
        tone += 0.18 * np.sin(2 * np.pi * np.cumsum(2 * freq) / SR)
        breath = lowpass(RNG.standard_normal(len(t)), 5000) * 0.12
        env = np.minimum(1, t / 0.02) * np.minimum(1, (sec - t) / 0.06)
        return (tone + breath) * env
    return fade(reverb(mix(1.25, [(0.0, blast(0.28), 1.0), (0.38, blast(0.62), 1.0)]), 0.6, 0.18), 0, 0.15)


def train_horn(src: Path) -> np.ndarray:
    """Паровозный гудок: запись + хвост перрона."""
    x = trim(load(src / 'steam_whistle.wav'))
    return fade(reverb(fade(x, 0.03, 0.25), 1.6, 0.3), 0, 0.4)


def steam_hiss(src: Path) -> np.ndarray:
    """Выброс пара из цилиндров."""
    a = trim(load(src / 'steam_hisses' / 'steam hisses - Marker #1.wav'))
    b = trim(load(src / 'steam_hisses' / 'steam hisses - Marker #3.wav'))
    return fade(mix(2.2, [(0.0, a, 1.0), (0.12, b, 0.6)]), 0.01, 0.4)


def train_door(src: Path) -> np.ndarray:
    """Дверь вагона захлопнулась, ступеньки звякнули."""
    m = src / '100-CC0-wood-metal-SFX'
    slam = resample(trim(load(m / 'metal_slam_01.ogg')), 0.85)
    steps = resample(trim(load(m / 'misc_02.ogg')), 0.9)
    return fade(reverb(mix(1.0, [(0.0, slam, 1.0), (0.2, steps, 0.45)]), 0.5, 0.15), 0, 0.2)


def couplings(src: Path) -> np.ndarray:
    """Лязг сцепок по цепочке: вагоны трогаются по очереди."""
    m = src / '100-CC0-wood-metal-SFX'
    hits = ['metal_hit_03.ogg', 'metal_sheet_01.ogg', 'metal_hit_04.ogg', 'metal_sheet_05.ogg', 'metal_hit_03.ogg']
    parts = []
    for i, name in enumerate(hits):
        s = lowpass(resample(trim(load(m / name)), 0.62 + 0.04 * i), 2600)
        parts.append((0.13 * i + RNG.uniform(0, 0.02), s, 0.85 ** i))
    return fade(reverb(mix(1.3, parts), 0.5, 0.15), 0, 0.2)


def chuff_accel(src: Path) -> np.ndarray:
    """«Пых-пых»: разгон от редкого к частому, в конце поезд уходит (тише и глуше)."""
    hiss = trim(load(src / 'steam_hisses' / 'steam hisses - Marker #2.wav'))
    length, times, t, gap = 4.6, [], 0.0, 0.78
    while t < length - 0.3:
        times.append(t)
        t += gap
        gap = max(0.17, gap * 0.84)
    parts = []
    for i, t0 in enumerate(times):
        n = int(0.32 * SR)
        k = np.arange(n) / SR
        puff = hiss[:n] * np.minimum(1, k / 0.006) * np.exp(-k / 0.085)
        puff = lowpass(puff, 2200 if i % 2 else 3000)
        thump = np.sin(2 * np.pi * 62 * k) * np.exp(-k / 0.05) * 0.45 * np.max(np.abs(puff))
        parts.append((t0, puff + thump, 1.0 if i % 2 == 0 else 0.75))
    x = normalize(mix(length, parts), 0)
    rumble = load(src / 'generator_loop.wav')[:len(x)]
    rumble = lowpass(rumble, 400)
    rumble /= np.max(np.abs(rumble)) + 1e-9
    tt = np.arange(len(x)) / SR
    x = x + rumble * 0.22 * np.minimum(1, tt / 1.5)
    away = np.clip((tt - 2.8) / (length - 2.8), 0, 1)        # уходит за край кадра
    x = x * (1 - 0.85 * away) + lowpass(x, 700) * 0.35 * away
    return fade(x, 0.005, 0.6)


def rails_clack(src: Path) -> np.ndarray:
    """«Та-дам, та-дам» колёс на стыках: учащается и удаляется."""
    hit = lowpass(resample(trim(load(src / '100-CC0-wood-metal-SFX' / 'metal_hit_04.ogg')), 0.55), 1800)
    length, parts, t, period = 3.4, [], 0.0, 0.62
    while t < length - 0.3:
        g = 1 - 0.8 * t / length
        parts += [(t, hit, g), (t + 0.085, hit, g * 0.8)]
        t += period
        period = max(0.3, period * 0.9)
    x = mix(length, parts)
    far = np.clip(np.arange(len(x)) / SR / length, 0, 1)
    x = x * (1 - far) + lowpass(x, 600) * far * 0.6
    return fade(reverb(x, 0.8, 0.25), 0.005, 0.6)


def wind_platform() -> np.ndarray:
    """Тихий ветер на опустевшем перроне (синтез: шум с медленными порывами)."""
    length = 7.0
    n = int(length * SR)
    tt = np.arange(n) / SR
    base = normalize(lowpass(RNG.standard_normal(n), 520, 1.5))
    howl = normalize(lowpass(RNG.standard_normal(n), 1400, 3) - lowpass(RNG.standard_normal(n), 900, 3))
    gust = 0.55 + 0.45 * np.sin(2 * np.pi * 0.17 * tt + 1.2) * np.sin(2 * np.pi * 0.07 * tt + 0.4)
    return fade(base * gust + howl * 0.15 * gust ** 2, 1.6, 2.4)


def encode(x: np.ndarray, out: Path, name: str) -> None:
    pcm = np.clip(x, -1, 1).astype(np.float32).tobytes()
    for ext, codec in (('ogg', ['-c:a', 'libvorbis', '-q:a', '3']), ('m4a', ['-c:a', 'aac', '-b:a', '96k'])):
        subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(SR), '-ac', '1', '-i', '-',
                        *codec, str(out / f'{name}.{ext}')], input=pcm, check=True)


def main() -> None:
    src, out = Path(sys.argv[1]), Path(sys.argv[2])
    sounds = {
        'sfx_conductor_whistle': conductor_whistle(),
        'sfx_train_horn': train_horn(src),
        'sfx_steam_hiss': steam_hiss(src),
        'sfx_train_door': train_door(src),
        'sfx_couplings': couplings(src),
        'sfx_chuff_accel': chuff_accel(src),
        'sfx_rails_clack': rails_clack(src),
        'sfx_wind_platform': wind_platform(),
    }
    for name, x in sounds.items():
        encode(normalize(x, -3), out, name)
        print(f'{name}: {len(x) / SR:.2f} s')


if __name__ == '__main__':
    main()
