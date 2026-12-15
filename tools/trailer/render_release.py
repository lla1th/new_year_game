#!/usr/bin/env python3
"""Трейлер-анонс «Обратный отсчёт» (output/release_trailer.mp4, ≈43 с).

Раскадровка — docs/trailer/RELEASE.md. Первые 20 с — кадры тизера «23:59» (render_teaser.py, картинки
docs/trailer/teaser/), дальше своё: название над городом → счётчик дней до запуска на фоне застывших Часов
(пока считает — музыки нет, время стоит; на последней цифре музыка снова идёт) → финальная карточка
«Всё узнаешь по ссылке!». Даты запуска в ролике нет: табло докручивается до «??», сам отсчёт — на сайте.
Без спойлеров.

    python3 tools/trailer/render_release.py                          # → output/release_trailer.mp4
    python3 tools/trailer/render_release.py --stills 22,31,40        # кадры PNG в /tmp/release_stills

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
COUNT = (27.0, 10.0)                  # счётчик дней
FINAL = (37.0, 6.0)                   # карточка с датой и ссылкой
DUR = FINAL[0] + FINAL[1]
TITLE_AT = T.TITLE_AT                 # 21.2

# счётчик: от DAYS + STEPS до DAYS, с замедлением; последняя цифра — «ТИК!», и время снова идёт
STEPS = 24
SPIN = (0.9, 4.9)                     # с от начала кадра счётчика
LAND_AT = COUNT[0] + SPIN[1]          # 31.9 с от начала ролика

# числа на табло бегут от days + STEPS вниз и обрываются на «??»: даты запуска в ролике нет — отсчёт на сайте
CFG = {'days': 12}


def step_times() -> list[float]:
    """Моменты смены цифр (с от начала кадра счётчика): сначала быстро, к концу всё медленнее."""
    a, b = SPIN
    return [a + (b - a) * (i / STEPS) ** 2.1 for i in range(STEPS + 1)]


STEP_T = step_times()


def counter_value(tl: float) -> int | None:
    if tl < STEP_T[0]:
        return None
    i = max(k for k, s in enumerate(STEP_T) if s <= tl)
    return CFG['days'] + STEPS - i


def counter_text(tl: float) -> str | None:
    """Что на табло: числа бегут вниз, а на последнем шаге — «??» (точный отсчёт только на сайте)."""
    v = counter_value(tl)
    if v is None:
        return None
    return '??' if tl >= SPIN[1] else str(v)


# ------------------------------------------------------------------ рисованные элементы
@lru_cache(maxsize=None)
def flip_card(text: str, lit: bool) -> Image.Image:
    """Табло-перекидка: тёмная карточка с разрезом посередине, цифры шрифтом роликов."""
    digits = sfx_word(text, 330, fill=(255, 226, 140) if lit else (214, 228, 255))
    w = max(560, digits.width + 140)
    h = 470
    im = Image.new('RGBA', (w + 24, h + 24), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((16, 18, w + 16, h + 18), 46, fill=(10, 6, 20, 170))              # тень
    d.rounded_rectangle((4, 4, w, h), 42, fill=(30, 26, 52, 255), outline=(42, 24, 30, 255), width=8)
    d.rounded_rectangle((18, 18, w - 14, h / 2 - 4), 30, fill=(44, 40, 74, 255))         # верхняя половина светлее
    d.rounded_rectangle((18, h / 2 + 4, w - 14, h - 14), 30, fill=(36, 32, 62, 255))
    im.alpha_composite(digits, (int((w - digits.width) / 2) + 2, int((h - digits.height) / 2) + 4))
    d = ImageDraw.Draw(im)
    d.rectangle((10, h / 2 - 5, w - 6, h / 2 + 5), fill=(14, 10, 24, 255))               # разрез табло
    for x in (10, w - 26):
        d.rounded_rectangle((x, h / 2 - 22, x + 18, h / 2 + 22), 6, fill=(180, 150, 90, 255))  # петли
    return im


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
    """Как в тизере: камера поднимается над городом, название с пружинкой; без «Скоро!»."""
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
    T.plate(f, 'Совсем скоро время снова пойдёт', t, 2.6, 6.4, x=W * 0.42, y=H - 80)
    tint(f, (0, 0, 0), seg(t, 6.4, 7.0))


@shot(*COUNT)
def s08_count(f, t):
    """Застывшие Часы, табло считает дни; на последней цифре — «ТИК!», и Часы снова идут."""
    land = SPIN[1]
    z = lerp(1.25, 1.35, ease_io(seg(t, 0, COUNT[1]))) * (1 + T.kick(t, land, 0.7))
    blit(f, T.blurred('t01_clock_face', 9, 0.42), W / 2, H / 2, z, anchor=(T.CLOCK_C[0] / 1536, T.CLOCK_C[1] / 1024))
    tint(f, (30, 50, 120), 0.25 * (1 - seg(t, land, land + 1.2)))           # после «ТИК!» холод уходит
    T.add_glow(f, (255, 200, 110), W / 2, H * 0.48, 760, 0.45 * ease_out(seg(t, land, land + 0.8)))
    T.frost_rim(f, 0.55 * (1 - seg(t, land, land + 1.5)))
    R.snow(f, t, 70, 21, speed=0.5 * seg(t, land, land + 0.5))             # снег стоит, пока часы не пошли
    f.alpha_composite(vignette(W, H, 0.55))

    k_top = ease_out(seg(t, 0.2, 0.6))
    put_img(f, caption_plate('Обратный отсчёт начался'), W / 2, H * 0.12 - (1 - k_top) * 40, 1.0,
            alpha=k_top, anchor=(0.5, 0.5))

    v = counter_text(t)
    if v is not None:
        i = max(k for k, s in enumerate(STEP_T) if s <= t)
        bump = 0.035 * math.exp(-(t - STEP_T[i]) * 22)
        appear = back(seg(t, STEP_T[0] - 0.25, STEP_T[0] + 0.1), 2.2)
        s = appear * (1 + bump + T.kick(t, land, 1.4))
        put_img(f, flip_card(v, t >= land), W / 2, H * 0.47, s * 0.92, rot=-2 * (t >= land))
        sparkles(f, t, W / 2, H * 0.47, land)
    sc, al = pop(t, land, 1.0)
    put_img(f, sfx_word('ТИК!', 120, fill=(255, 236, 170)), W * 0.79, H * 0.27, sc, rot=10, alpha=al)
    k = ease_out(seg(t, land + 0.25, land + 0.7))
    if t >= land + 0.25:
        put_img(f, sfx_word('Сколько осталось?', 96, fill=(255, 246, 220)), W / 2, H * 0.81 + (1 - k) * 50, 1.0,
                alpha=k)
    tint(f, (255, 250, 235), 0.55 * math.exp(-(t - land) * 10) if t >= land else 0)
    tint(f, (0, 0, 0), 1 - seg(t, 0, 0.5))
    tint(f, (0, 0, 0), seg(t, COUNT[1] - 0.45, COUNT[1]))


@shot(*FINAL)
def s09_final(f, t):
    """Город в празднике: название, дата, ссылка под видео; в конце — чёрный и одинокий «тик»."""
    cam = Cam(f, 't07_town_ledge', 0.56, 0.5, lerp(1.08, 1.12, ease_io(seg(t, 0, FINAL[1]))))
    cam.draw_bg()
    tint(f, (14, 10, 34), 0.5)
    x, y = cam.pt(915, 518)
    T.add_glow(f, (255, 210, 120), x, y, 260 * cam.s, 0.4 + 0.12 * math.sin(t * 2.4))
    R.snow(f, t + 7, 110, 9, speed=0.5)
    f.alpha_composite(vignette(W, H, 0.5))
    word = sfx_word(T.TITLE, 104, fill=(255, 226, 140))
    k = seg(t, 0, 0.5)
    put_img(f, word, W / 2, H * 0.17, lerp(0.3, 1, back(k, 2.4)) * min(1, W * 0.7 / word.width), alpha=min(1, k * 3))
    sc, al = pop(t, 0.5, 6.0)
    put_img(f, sfx_word('Всё узнаешь по ссылке!', 128, fill=(255, 246, 220)), W / 2, H * 0.42, sc, rot=-3, alpha=al)
    k2 = ease_out(seg(t, 1.3, 1.8))
    if t >= 1.3:
        put_img(f, caption_plate('Обратный отсчёт до запуска — на сайте'), W / 2, H * 0.64 + (1 - k2) * 40, 1.0,
                alpha=k2)
        bob = 18 * abs(math.sin((t - 1.3) * 3.2))
        put_img(f, arrow_down(), W / 2, H * 0.83 + bob, 0.8, alpha=ease_out(seg(t, 1.8, 2.2)))
    tint(f, (0, 0, 0), seg(t, FINAL[1] - 0.8, FINAL[1] - 0.4))


def render(t: float) -> Image.Image:
    f = Image.new('RGBA', (W, H), (0, 0, 0, 255))
    for start, dur, fn in SHOTS:
        if start <= t < start + dur or (fn is SHOTS[-1][2] and t >= start):
            fn(f, t - start)
            break
    return f.convert('RGB')


def _chunk(args):
    idx, frames, path, cfg = args
    CFG.update(cfg)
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

    # музыка: с окна до конца кадра с городом; во время счёта — тишина (время стоит)
    music_part(10.5, COUNT[0] + 0.2, 0.0, 0.8, 0.7, 0.95)
    # счёт: тики всё реже, под ними гул; на последней цифре — «ТИК!» и колокол, музыка снова идёт
    R.drone(fx, COUNT[0] + 0.3, LAND_AT, 33, 0.045)
    for s in STEP_T[1:-1]:
        put(fx, COUNT[0] + s, tick, 0.32)
    put(fx, LAND_AT, tick, 1.0)
    R.bell(fx, LAND_AT + 0.01, 45, 0.4)
    R.bell(fx, LAND_AT + 0.03, 57, 0.22)
    for i, m in enumerate((84, 88, 91, 96)):
        R.music_box(fx, LAND_AT + 0.15 + i * 0.09, m, 0.07, tau=1.0)
    music_part(LAND_AT + 0.4, DUR - 0.5, 0.0, 1.2, 0.6, 0.95)
    R.bell(fx, FINAL[0] + 0.5, 72, 0.18)
    R.bell(fx, FINAL[0] + 0.54, 79, 0.14)
    put(fx, DUR - 0.35, tick, 0.8)                              # одинокий «тик» в чёрном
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
    chunks = [(i, range(i * step, min(total, (i + 1) * step)), str(work / f'c{i}.mp4'), dict(CFG))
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
