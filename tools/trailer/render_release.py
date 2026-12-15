#!/usr/bin/env python3
"""Трейлер «Игра вышла» (output/release_trailer.mp4, 33 с).

Раскадровка — docs/trailer/RELEASE.md. Первые 20 с — кадры тизера «23:59» (render_teaser.py, картинки
docs/trailer/teaser/), дальше своё: название над городом, «Время снова пошло» → финальная карточка
«Уже можно играть!» и «Играй по ссылке под видео». Без спойлеров и без дат.

    python3 tools/trailer/render_release.py                          # → output/release_trailer.mp4
    python3 tools/trailer/render_release.py --stills 22,28,31        # кадры PNG в /tmp/release_stills

Нужны: Python 3, Pillow, numpy, ffmpeg, fonttools+brotli (иначе шрифт плашек будет Pangolin).
"""
from __future__ import annotations

import argparse
import math
import os
import shutil
import subprocess
import sys
import tempfile
import wave
from functools import lru_cache
from multiprocessing import Pool
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tools/cutscenes'))
sys.path.insert(0, str(ROOT / 'tools/trailer'))
import render_intro as R                                    # noqa: E402
import render_teaser as T                                   # noqa: E402
from render_intro import (Cam, blit, lerp, seg, ease_io, ease_out, back, hashf,  # noqa: E402
                          put_img, sfx_word, pop, tint, vignette, caption_plate)

OUT = ROOT / 'output/release_trailer.mp4'
MUSIC = T.MUSIC
W, H, FPS = R.W, R.H, R.FPS
OUT_W, OUT_H = R.OUT_W, R.OUT_H
SR = R.SR

TEASER_END = 20.0                     # кадры тизера s01…s06 (часы, площадь, окно, лупа, шпиц, переулок)
TOWN = (20.0, 7.0)                    # город с уступа + название
FINAL = (27.0, 6.0)                   # «Уже можно играть!» и ссылка
DUR = FINAL[0] + FINAL[1]
TITLE_AT = T.TITLE_AT                 # 21.2
RELEASE_AT = FINAL[0] + 0.5           # «Уже можно играть!»


# ------------------------------------------------------------------ рисованные элементы
@lru_cache(maxsize=None)
def arrow_down() -> Image.Image:
    im = Image.new('RGBA', (150, 170), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    body = [(50, 8), (100, 8), (100, 82), (140, 82), (75, 160), (10, 82), (50, 82)]
    d.polygon([(x + 5, y + 6) for x, y in body], fill=(40, 18, 30, 255))
    d.polygon(body, fill=(255, 226, 140, 255), outline=(40, 18, 30, 255), width=7)
    return im


def sparkles(f, t, cx, cy, at, n=16, seed=3):
    """Искры от табло в момент последней цифры."""
    k = t - at
    if not 0 <= k < 1.2:
        return
    layer = Image.new('RGBA', f.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for i in range(n):
        a = 2 * math.pi * (i + hashf(seed + i)) / n
        r = (260 + 140 * hashf(seed + i * 2.1)) * ease_out(min(1, k / 0.9))
        x, y = cx + math.cos(a) * r * 1.25, cy + math.sin(a) * r
        s = 9 * (1 - k / 1.2)
        d.polygon([(x, y - s * 2), (x + s * 0.6, y), (x, y + s * 2), (x - s * 0.6, y)], fill=(255, 236, 170, 235))
        d.polygon([(x - s * 2, y), (x, y + s * 0.6), (x + s * 2, y), (x, y - s * 0.6)], fill=(255, 236, 170, 235))
    f.alpha_composite(layer)


# ------------------------------------------------------------------ кадры
SHOTS = [(s, d, fn) for s, d, fn in T.SHOTS if s < TEASER_END]


def shot(start: float, dur: float):
    def reg(fn):
        SHOTS.append((start, dur, fn))
        return fn
    return reg


@shot(*TOWN)
def s07_town(f, t):
    """Как в тизере: камера поднимается над городом, название с пружинкой; вместо «Скоро!» — «Время снова пошло»."""
    rise = ease_io(seg(t, 0, 5.5))
    cam = Cam(f, 't07_town_ledge', 0.56, lerp(0.72, 0.5, rise), lerp(1.3, 1.05, rise))
    cam.draw_bg()
    x, y = cam.pt(915, 518)
    T.add_glow(f, (255, 210, 120), x, y, 200 * cam.s, 0.35 + 0.15 * math.sin(t * 2.2))
    R.snow(f, t, 90, 5, speed=0.45)
    blit(f, 't08_ksyusha_spitz_back', W * 0.19, H + lerp(300, 140, rise), 0.68, anchor=(0.5, 1.0))
    f.alpha_composite(vignette(W, H, 0.45))
    tl = t - (TITLE_AT - TOWN[0])
    if tl >= 0:
        k = seg(tl, 0, 0.55)
        s = lerp(0.2, 1.0, back(k, 2.6)) if k < 1 else 1.0 + 0.012 * math.sin(tl * 3)
        word = sfx_word(T.TITLE, 118, fill=(255, 226, 140))
        put_img(f, word, W * 0.64, H * 0.2, s * min(1, (W * 0.66) / word.width), rot=-3 * (1 - k), alpha=min(1, k * 3))
    T.plate(f, 'Время снова пошло!', t, 2.6, 6.4, x=W * 0.55, y=H - 80)
    tint(f, (0, 0, 0), seg(t, 6.4, 7.0))


@shot(*FINAL)
def s09_final(f, t):
    """Город в празднике: название, «Уже можно играть!», ссылка под видео."""
    cam = Cam(f, 't07_town_ledge', 0.56, 0.5, lerp(1.08, 1.12, ease_io(seg(t, 0, FINAL[1]))))
    cam.draw_bg()
    tint(f, (14, 10, 34), 0.45)
    x, y = cam.pt(915, 518)
    T.add_glow(f, (255, 210, 120), x, y, 260 * cam.s, 0.4 + 0.12 * math.sin(t * 2.4))
    R.snow(f, t + 7, 110, 9, speed=0.5)
    f.alpha_composite(vignette(W, H, 0.5))
    word = sfx_word(T.TITLE, 104, fill=(255, 226, 140))
    k = seg(t, 0, 0.5)
    put_img(f, word, W / 2, H * 0.17, lerp(0.3, 1, back(k, 2.4)) * min(1, W * 0.7 / word.width), alpha=min(1, k * 3))
    at = RELEASE_AT - FINAL[0]
    sc, al = pop(t, at, 9.0)
    put_img(f, sfx_word('Уже можно играть!', 140, fill=(255, 246, 220)), W / 2, H * 0.42,
            sc * (1 + T.kick(t, at, 0.8)), rot=-3, alpha=al)
    sparkles(f, t, W / 2, H * 0.42, at, n=20)
    k2 = ease_out(seg(t, 1.3, 1.8))
    if t >= 1.3:
        put_img(f, caption_plate('Играй по ссылке под видео'), W / 2, H * 0.64 + (1 - k2) * 40, 1.0, alpha=k2)
        bob = 18 * abs(math.sin((t - 1.3) * 3.2))
        put_img(f, arrow_down(), W / 2, H * 0.83 + bob, 0.8, alpha=ease_out(seg(t, 1.8, 2.2)))
    tint(f, (255, 250, 235), 0.45 * math.exp(-(t - at) * 9) if t >= at else 0)
    tint(f, (0, 0, 0), 1 - seg(t, 0, 0.4))
    tint(f, (0, 0, 0), seg(t, FINAL[1] - 0.6, FINAL[1]))


def render(t: float) -> Image.Image:
    f = Image.new('RGBA', (W, H), (0, 0, 0, 255))
    for start, dur, fn in SHOTS:
        if start <= t < start + dur or (fn is SHOTS[-1][2] and t >= start):
            fn(f, t - start)
            break
    return f.convert('RGB')


def _chunk(args):
    idx, frames, path = args
    proc = subprocess.Popen(
        ['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS),
         '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '14', '-pix_fmt', 'yuv420p', '-g', str(FPS * 2),
         path], stdin=subprocess.PIPE)
    for n in frames:
        proc.stdin.write(render(n / FPS).tobytes())
        if n % 96 == 0:
            print(f'[release] кадр {n}', flush=True)
    proc.stdin.close()
    proc.wait()
    if proc.returncode:
        raise RuntimeError(f'ffmpeg chunk {idx} failed')
    return path


# ------------------------------------------------------------------ звук
def build_audio(path: Path):
    n = int(DUR * SR)
    music = np.zeros(n, np.float32)
    fx = np.zeros(n, np.float32)
    tick = R.load_audio(R.TICK_SFX) if R.TICK_SFX.exists() else np.zeros(1, np.float32)

    def put(buf, t0, x, g):
        i0 = int(t0 * SR)
        m = min(len(x), n - i0)
        if m > 0:
            buf[i0:i0 + m] += g * x[:m]

    # 0–20 с — как в тизере
    for a in T.TICKS[:-1]:
        put(fx, a, tick, 0.55)
    put(fx, T.TICKS[-1], tick, 0.9)
    R.bell(fx, T.TICKS[-1] + 0.02, 38, 0.35)
    R.drone(fx, T.TICKS[-1], 10.6, 33, 0.05)
    R.wind(fx, 5.0, 10.6, 0.03)
    for tb, m in ((6.2, 103), (7.4, 106), (8.8, 101)):
        R.music_box(fx, tb, m, 0.06, tau=0.9)
    for tb in (14.5, 16.2, 17.6):
        R.noise_burst(fx, tb, 0.25, 0.7, lp=0.04)
        R.bell(fx, tb, 31, 0.25)
    for tb in (16.45, 16.6, 16.75):
        R.bell(fx, tb, 100, 0.05)
    R.noise_burst(fx, 18.0, 0.5, 0.12, lp=0.1)
    R.bell(fx, TITLE_AT, 72, 0.22)
    R.bell(fx, TITLE_AT + 0.04, 79, 0.16)

    mus = R.load_audio(MUSIC)

    def music_part(t0, t1, offset, fade_in, fade_out, g):
        a = mus[int(offset * SR):int((offset + t1 - t0) * SR)].copy()
        tt = np.arange(len(a)) / SR
        a *= np.minimum(1, tt / fade_in) * np.clip((len(a) / SR - tt) / fade_out, 0, 1)
        put(music, t0, a, g)

    # музыка идёт с окна до конца ролика: время снова пошло
    music_part(10.5, DUR, 0.0, 0.8, 0.6, 0.95)
    R.bell(fx, RELEASE_AT, 60, 0.3)                            # «Уже можно играть!»
    R.bell(fx, RELEASE_AT + 0.03, 72, 0.2)
    for i, m in enumerate((84, 88, 91, 96)):
        R.music_box(fx, RELEASE_AT + 0.12 + i * 0.09, m, 0.08, tau=1.0)
    mix = R.reverb(music * 0.9) * 0.85 + R.reverb(fx)
    tt = np.arange(n) / SR
    mix *= np.clip((DUR - tt) / 0.1, 0, 1)
    mix /= max(1.0, np.abs(mix).max() / 0.89)
    with wave.open(str(path), 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((mix * 32767).astype(np.int16).tobytes())


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--stills', help='секунды через запятую: сохранить кадры PNG и выйти')
    ap.add_argument('--out', default=str(OUT))
    ap.add_argument('--jobs', type=int, default=os.cpu_count() or 2)
    args = ap.parse_args()
    if 'Pangolin' in R.font_path():
        print('[release] внимание: нет fonttools/brotli, плашки будут шрифтом Pangolin', file=sys.stderr)
    if args.stills:
        outdir = Path(tempfile.gettempdir()) / 'release_stills'
        outdir.mkdir(exist_ok=True)
        for s in args.stills.split(','):
            p = outdir / f'still_{float(s):05.2f}.png'
            render(float(s)).save(p)
            print(p)
        return
    total = int(DUR * FPS)
    work = Path(tempfile.mkdtemp(prefix='release_'))
    jobs = max(1, args.jobs)
    step = math.ceil(total / jobs)
    chunks = [(i, range(i * step, min(total, (i + 1) * step)), str(work / f'c{i}.mp4'))
              for i in range(jobs)]
    with Pool(jobs) as pool:
        parts = pool.map(_chunk, chunks)
    lst = work / 'list.txt'
    lst.write_text(''.join(f"file '{p}'\n" for p in parts))
    video = work / 'video.mp4'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', str(lst), '-c', 'copy', str(video)],
                   check=True)
    audio = work / 'audio.wav'
    build_audio(audio)
    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(video), '-i', str(audio),
                    '-vf', f'scale={OUT_W}:{OUT_H}:flags=lanczos', '-c:v', 'libx264', '-preset', 'slow', '-crf', '26',
                    '-tune', 'animation', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-level', '4.1', '-g', str(FPS * 2),
                    '-c:a', 'aac', '-b:a', '128k', '-ac', '2', '-shortest', '-movflags', '+faststart', str(out)], check=True)
    shutil.rmtree(work, ignore_errors=True)
    print(f'[release] готово: {out} ({out.stat().st_size / 1e6:.1f} МБ)')


if __name__ == '__main__':
    main()
