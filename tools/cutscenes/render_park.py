#!/usr/bin/env python3
"""Ролик «Ксюша паркует сани» (sleigh_park.mp4): живой комикс из картинок docs/cutscenes/sleigh_park/.

Раскадровка — docs/cutscenes/CUTSCENES.md §3, картинки — SLEIGH_PARK_CHATGPT.md. Фон переулка общий с роликом Пряни
(pryanya_ride/r01). Дуга по переулку сверху, свежая колея, снежная пыль, линии скорости, звуковые слова, пузырь
со смайликом и звук делаются здесь; общие функции — render_intro и render_pryanya.

Сани на картинках 1, 3, 6 смотрят вправо (штурвал справа) — как сани Ники в игре до и после парковки. Отражений нет.
Последний кадр = мизансцена игры: сани в «кармане» у каменной стенки справа, проход к арке фабрики свободен.

    python3 tools/cutscenes/render_park.py               # → public/assets/video/sleigh_park.mp4
    python3 tools/cutscenes/render_park.py --stills 1,5,9 # кадры PNG в /tmp/park_stills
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
from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, str(Path(__file__).resolve().parent))
import render_intro as R                                    # noqa: E402
import render_pryanya as P                                  # noqa: E402  (снег, искры, пузырь, звуки)
from render_intro import (Cam, blit, clamp, lerp, seg, ease_io, ease_out, ease_in, hashf,  # noqa: E402
                          put_img, sfx_word, pop, tint, vignette)

ROOT = R.ROOT
R.SRC = ROOT / 'docs/cutscenes/sleigh_park'
OUT = ROOT / 'public/assets/video/sleigh_park.mp4'
W, H, FPS = R.W, R.H, R.FPS
OUT_W, OUT_H = R.OUT_W, R.OUT_H
DUR = 15.0
SR = R.SR

SHOTS: list = []


def shot(start: float, dur: float):
    def reg(fn):
        SHOTS.append((start, dur, fn))
        return fn
    return reg


# ------------------------------------------------------------------ разметка картинок (пиксели исходников)
ACROSS = (800, 800)        # r01: низ саней поперёк переулка (до парковки)
ACROSS_H = 276             # r01: высота слоя «сани + Ксюша + шпиц» поперёк переулка
POCKET = (1265, 668)       # r01: низ саней в кармане у стенки справа (как в ролике Пряни)
POCKET_H = 240             # r01: высота слоя в кармане (сани той же ширины, что r02 в ролике Пряни)
KEYHOLE = (600, 507)       # k02: замочная скважина с ключом
K02_BELL = (787, 680)      # k02: бубенчик на ключе
KSY_HEAD = (0.72, 0.12)    # k06: голова Ксюши (доли рамки непрозрачного)
DOG_EYE = (0.36, 0.42)     # k06: глаза шпица (доли рамки)
# k04 (вид сверху): путь саней — центр саней; сани стоят поперёк переулка и смотрят вправо, потом дуга вниз,
# вверх и вправо в «карман» у стенки; нос встаёт у правой стенки кармана
PATH = ((600, 610), (700, 650), (800, 760), (940, 800), (1050, 700), (1100, 570), (1160, 475), (1245, 445))
TOP_LEN = 300              # k04: длина саней сверху, px


def _load_shared():
    for name in ('r01_alley', 'r02_sleigh_side'):
        R._IMGS[name] = Image.open(ROOT / f'docs/cutscenes/pryanya_ride/{name}.png').convert('RGBA')


_load_shared()


@lru_cache(maxsize=None)
def motion_blurred(name: str, length: int, dim: float) -> str:
    """Фон, смазанный по горизонтали (рывок саней)."""
    a = np.array(R.src(name)).astype(np.float32)
    acc = np.zeros_like(a)
    for k in range(-length, length + 1, max(1, length // 12)):
        acc += np.roll(a, k, axis=1)
    acc /= len(range(-length, length + 1, max(1, length // 12)))
    acc[..., :3] *= dim
    acc[..., 3] = 255
    key = f'__mblur_{name}_{length}_{dim}'
    R._IMGS[key] = Image.fromarray(acc.clip(0, 255).astype(np.uint8))
    return key


# ------------------------------------------------------------------ путь сверху
def _catmull(pts, n=60):
    out = []
    p = [pts[0]] + list(pts) + [pts[-1]]
    for i in range(1, len(p) - 2):
        p0, p1, p2, p3 = p[i - 1], p[i], p[i + 1], p[i + 2]
        for j in range(n):
            t = j / n
            t2, t3 = t * t, t * t * t
            out.append(tuple(0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2
                                    + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3) for k in (0, 1)))
    out.append(pts[-1])
    return out


CURVE = _catmull(PATH)
_seglen = [math.dist(CURVE[i], CURVE[i + 1]) for i in range(len(CURVE) - 1)]
CUM = np.concatenate([[0.0], np.cumsum(_seglen)])
TOTAL = float(CUM[-1])


def along(k: float):
    """Точка и направление (градусы) пути по доле длины k ∈ [0, 1]."""
    d = clamp(k) * TOTAL
    i = int(np.clip(np.searchsorted(CUM, d) - 1, 0, len(CURVE) - 2))
    f = (d - CUM[i]) / max(1e-6, CUM[i + 1] - CUM[i])
    (x0, y0), (x1, y1) = CURVE[i], CURVE[i + 1]
    j = min(i + 4, len(CURVE) - 1)
    hx, hy = CURVE[j][0] - CURVE[max(0, i - 3)][0], CURVE[j][1] - CURVE[max(0, i - 3)][1]
    return lerp(x0, x1, f), lerp(y0, y1, f), math.degrees(math.atan2(hy, hx))


def drive(t: float) -> float:
    """Доля пути на кадре сверху: резкий старт, полный газ, торможение в последний миг (0.4 с)."""
    if t < 0:
        return 0.0
    if t < 2.05:
        return 0.9 * ease_in(seg(t, 0, 0.5)) * 0.12 + 0.9 * max(0.0, (t - 0.5) / 1.55) * 0.88
    return 0.9 + 0.1 * ease_out(seg(t, 2.05, 2.45))


def runner_tracks(f, cam, k, width):
    """Свежая колея за санями: две белые полосы вдоль пройденного пути."""
    if k <= 0.003:
        return
    d = ImageDraw.Draw(f)
    n = max(2, int(len(CURVE) * k))
    for side in (-1, 1):
        pts = []
        for i in range(n):
            x, y = CURVE[i]
            j = min(i + 1, len(CURVE) - 1)
            hx, hy = CURVE[j][0] - CURVE[max(0, i - 1)][0], CURVE[j][1] - CURVE[max(0, i - 1)][1]
            ln = math.hypot(hx, hy) or 1
            pts.append(cam.pt(x - hy / ln * width * side, y + hx / ln * width * side))
        d.line(pts, fill=(232, 240, 255, 150), width=max(2, int(3 * cam.s)), joint='curve')


# ------------------------------------------------------------------ кадры
# 1. Переулок: сани Ники поперёк дороги. Ксюша за штурвалом, шпиц-«штурман» плюхается рядом — сани приседают
@shot(0.0, 3.0)
def s01_board(f, t):
    cam = Cam(f, 'r01_alley', 0.5, 0.6, lerp(1.25, 1.4, ease_io(seg(t, 0, 3))))
    cam.draw_bg()
    plop = math.sin(math.pi * seg(t, 0.35, 0.65)) * (1 - seg(t, 0.65, 0.9))
    sett = math.sin(math.pi * seg(t, 0.6, 0.9)) * 0.4
    cam.put('k01_board', *ACROSS, ACROSS_H, anchor=R.banchor('k01_board', 0.5, 1.0),
            sy=1 - 0.05 * plop + 0.02 * sett, sx=1 + 0.03 * plop)
    sc, al = pop(t, 0.45, 1.2)
    x, y = cam.pt(ACROSS[0] - 130, ACROSS[1] - ACROSS_H * 0.95)
    put_img(f, sfx_word('скрип', 58), x, y, sc, rot=-8, alpha=al)
    # «и что тут сложного?» — Ксюша уверена в себе: искорка у глаза
    hx, hy = cam.pt(ACROSS[0] + ACROSS_H * 0.32, ACROSS[1] - ACROSS_H * 0.83)
    ph = seg(t, 1.6, 2.3)
    P.sparkle(f, hx, hy, 26 * math.sin(math.pi * ph), math.sin(math.pi * ph))
    P.falling_snow(f, t, 50, alpha=0.6)
    f.alpha_composite(vignette(W, H, 0.4))


# 2. Крупно: ключ в замке. Поворот — сани вздрагивают, бубенчик звенит: «ДЗЫНЬ!»
@shot(3.0, 2.0)
def s02_key(f, t):
    jolt = math.sin(t * 60) * 10 * math.exp(-(t - 0.55) * 5) if t > 0.55 else 0.0
    turn = ease_out(seg(t, 0.15, 0.55))
    cam = Cam(f, 'k02_key_closeup', KEYHOLE[0] / 1536 + 0.04, KEYHOLE[1] / 1024 + 0.05,
              lerp(1.3, 1.42, ease_io(seg(t, 0, 2))), shake=(jolt, jolt * 0.5))
    # поворот ключа: вся картинка чуть проворачивается вокруг скважины
    kx, ky = cam.pt(*KEYHOLE)
    blit(f, cam.bg, kx, ky, cam.s, rot=-3 * turn, anchor=(KEYHOLE[0] / 1536, KEYHOLE[1] / 1024))
    bx, by = cam.pt(*K02_BELL)
    for i in range(4):
        ph = seg(t, 0.55 + i * 0.08, 1.2 + i * 0.08)
        a = i * 1.7 + 0.4
        P.sparkle(f, bx + math.cos(a) * 120 * ph, by + math.sin(a) * 90 * ph - 30, 30 * math.sin(math.pi * ph),
                  math.sin(math.pi * ph))
    sc, al = pop(t, 0.55, 1.4)
    put_img(f, sfx_word('ДЗЫНЬ!', 120, fill=(255, 236, 160)), W * 0.3, H * 0.28, sc, rot=-9, alpha=al)
    f.alpha_composite(vignette(W, H, 0.45))


# 3. Рывок: сани срываются с места куда резвее, чем ждали — «ВЖУХ!», снег веером, шарф и уши назад
@shot(5.0, 4.0)
def s03_dash(f, t):
    go = ease_in(seg(t, 0.0, 0.35))
    sh = (math.sin(t * 47) * 6 * go, math.cos(t * 39) * 5 * go)
    u = lerp(ACROSS[0], ACROSS[0] + 900, seg(t, 0, 4) * ease_io(seg(t, 0, 0.35)))
    blur = ease_io(seg(t, 0.12, 0.48))
    blurred_alley = motion_blurred('r01_alley', 46, 0.92)
    cam = Cam(f, blurred_alley if blur == 1 else 'r01_alley', u / 1536, 0.7, 1.75, shake=sh)
    cam.draw_bg()
    if 0 < blur < 1:
        blit(f, blurred_alley, *cam.pt(0, 0), cam.s, anchor=(0, 0), alpha=blur)
    P.speed_lines(f, -t, 0.8 * go, y0=H * 0.05, y1=H * 0.95, n=30, seed=4)
    lurch = math.sin(math.pi * seg(t, 0.0, 0.5))
    tilt = -5 * go - 3 * lurch + math.sin(t * 13) * 1.2 * go
    s = H * 0.72 / 849
    x = W * 0.5 + lerp(-140, 40, ease_out(seg(t, 0.0, 0.6))) + math.sin(t * 3) * 25
    y = H * 0.9 + math.sin(t * 17) * 6 * go
    P.snow_spray(f, x - 520 * s, y - 20, t, 0.05, s=1.6, n=22, seed=3, dir_=-1.0, amount=go)
    blit(f, 'k03_dash', x, y, s, rot=tilt, anchor=R.banchor('k03_dash', 0.5, 0.97))
    P.snow_spray(f, x - 300 * s, y + 10, t + 0.3, 0.0, s=1.2, n=12, seed=8, dir_=-1.0, amount=go)
    sc, al = pop(t, 0.25, 1.6)
    put_img(f, sfx_word('ВЖУХ!', 150, fill=(255, 238, 170)), W * 0.76, H * 0.2, sc, rot=7, alpha=al)
    sc, al = pop(t, 1.9, 1.6)
    put_img(f, sfx_word('а-а-а!', 70, fill=(255, 250, 240)), W * 0.3, H * 0.16, sc, rot=-6, alpha=al)
    f.alpha_composite(vignette(W, H, 0.42))


# 4. Сверху: лихая дуга по переулку — и в карман; тормоз в последний миг, сани встают в сантиметре от стенки
@shot(9.0, 3.0)
def s04_top(f, t):
    k = drive(t)
    x, y, a = along(k)
    stop = seg(t, 2.05, 2.45)
    jolt = math.sin(math.pi * seg(t, 2.35, 2.6))
    cam = Cam(f, 'k04_alley_top', lerp(0.52, 0.68, ease_io(seg(t, 0, 2.4))), lerp(0.62, 0.5, ease_io(seg(t, 0, 2.4))),
              lerp(1.08, 1.32, ease_io(seg(t, 0.3, 2.6))), shake=(jolt * 7, 0))
    cam.draw_bg()
    bb = R.bbox('k05_sleigh_top')
    s = cam.s * TOP_LEN / (bb[3] - bb[1])
    runner_tracks(f, cam, k, TOP_LEN * 0.12)
    sx, sy = cam.pt(x, y)
    # снег из-под полозьев на поворотах и при торможении
    rad = math.radians(a)
    rear = (sx - math.cos(rad) * TOP_LEN * 0.45 * cam.s, sy - math.sin(rad) * TOP_LEN * 0.45 * cam.s)
    amount = (0.6 if 0.3 < t < 2.05 else 0) + 1.2 * math.sin(math.pi * stop)
    P.snow_spray(f, rear[0], rear[1], t, 0.0, s=0.9, n=10, seed=11, dir_=-1 if math.cos(rad) > 0 else 1, amount=amount)
    nose = (sx + math.cos(rad) * TOP_LEN * 0.5 * cam.s, sy + math.sin(rad) * TOP_LEN * 0.5 * cam.s)
    P.snow_spray(f, nose[0], nose[1], t, 2.05, s=1.1, n=12, seed=13, dir_=1.0, amount=1.4 * math.sin(math.pi * stop))
    blit(f, 'k05_sleigh_top', sx, sy, s, rot=a + 90 + 3 * jolt, anchor=R.banchor('k05_sleigh_top', 0.5, 0.5),
         sy=1 + 0.04 * jolt)
    sc, al = pop(t, 2.05, 0.9)
    put_img(f, sfx_word('скр-р-р!', 76), nose[0] - 330, nose[1] + 240, sc, rot=-6, alpha=al)
    sc, al = pop(t, 2.5, 0.8)
    put_img(f, sfx_word('СТОП', 92, fill=(255, 250, 240)), nose[0] - 60, nose[1] - 170, sc, rot=5, alpha=al)
    f.alpha_composite(vignette(W, H, 0.4))


# 5. Сани в кармане: шпиц в шоке, шапка съехала; Ксюша сдувает прядь, довольна — пузырь со смайликом. Стоп-кадр
def smiley(im, d, cx, cy, r):
    d.ellipse((cx - r * 0.72, cy - r * 0.72, cx + r * 0.72, cy + r * 0.72), fill=(255, 214, 90, 255),
              outline=(40, 22, 30, 255), width=5)
    for ex in (-0.26, 0.26):          # глаза-щёлочки «хи-хи»
        d.arc((cx + ex * r - r * 0.14, cy - r * 0.3, cx + ex * r + r * 0.14, cy - r * 0.06), 200, 340,
              fill=(40, 22, 30, 255), width=5)
    d.chord((cx - r * 0.42, cy - r * 0.02, cx + r * 0.42, cy + r * 0.5), 0, 180, fill=(120, 30, 40, 255),
            outline=(40, 22, 30, 255), width=5)


@shot(12.0, 3.0)
def s05_parked(f, t):
    cam = Cam(f, 'r01_alley', POCKET[0] / 1536, 0.56, lerp(2.0, 1.75, ease_out(seg(t, 0, 2.4))))
    cam.draw_bg()
    settle = math.sin(t * 22) * math.exp(-t * 6) * 4
    cam.put('k06_parked', *POCKET, POCKET_H, anchor=R.banchor('k06_parked', 0.5, 1.0), rot=settle)
    bb = R.bbox('k06_parked')
    k = POCKET_H / (bb[3] - bb[1])

    def at(fx, fy):
        return cam.pt(POCKET[0] + (fx - 0.5) * (bb[2] - bb[0]) * k, POCKET[1] - (1 - fy) * (bb[3] - bb[1]) * k)
    # шпиц: «!» над головой
    dx, dy = at(*DOG_EYE)
    sc, al = pop(t, 0.3, 9)
    put_img(f, sfx_word('!', 110, fill=(255, 236, 160)), dx - 20, dy - 150, sc, rot=-10, alpha=al)
    # Ксюша сдувает прядь: «фух» и пузырь-смайлик «хихик»
    hx, hy = at(*KSY_HEAD)
    sc, al = pop(t, 0.6, 1.2)
    put_img(f, sfx_word('фух', 52), hx - 100, hy - 115, sc, rot=-8, alpha=al)
    sc, al = pop(t, 1.2, 9)
    P.bubble(f, hx + 230, hy - 110, 80, al, sc, smiley, tail=(hx + 40, hy - 10))
    bx, by = at(0.93, 0.35)
    ph = seg(t, 1.6, 2.4)
    P.sparkle(f, bx, by, 22 * math.sin(math.pi * ph), math.sin(math.pi * ph))
    P.falling_snow(f, t + 12, 50, alpha=0.6)
    f.alpha_composite(vignette(W, H, 0.38))
    tint(f, (0, 0, 0), seg(t, 2.6, 3.0))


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
            print(f'[park] кадр {n}', flush=True)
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
    mb, bell, burst = R.music_box, R.bell, R.noise_burst
    # 0–3: беззаботная тема «чего тут сложного»
    mel = (76, 79, 81, 79, 76, None, 74, 76, 72, None, 74, None)
    for i, m_ in enumerate(mel):
        tb = 0.15 + i * 0.24
        if m_:
            mb(music, tb, m_, 0.1, tau=0.3)
        if i % 4 == 0:
            mb(music, tb, (48, 53, 55)[(i // 4) % 3], 0.12, tau=0.5)
    burst(fx, 0.45, 0.35, 0.08, lp=0.1)                 # скрип сиденья
    P.whistle(fx, 0.5, 0.3, 320, 240, 0.04)
    # 3–5: ключ, ДЗЫНЬ
    for k in range(3):
        burst(fx, 3.2 + k * 0.1, 0.04, 0.1, lp=0.6)
    bell(fx, 3.55, 91, 0.2)
    bell(fx, 3.57, 98, 0.12)
    P.jingle(fx, 3.6, 1.2, gain=0.03, rate=10)
    # 5–9: рывок — ВЖУХ, визг полозьев, быстрая тема
    burst(fx, 5.25, 0.8, 0.22, lp=0.3)
    P.whistle(fx, 5.3, 3.4, 1300, 900, 0.035)
    mel2 = (79, 84, 83, 84, 79, 76, 79, 72, 74, 76, 77, 79, 81, 83, 84, 86)
    tb, i = 5.2, 0
    while tb < 11.0:
        mb(music, tb, mel2[i % len(mel2)], 0.1, tau=0.16)
        if i % 2 == 0:
            mb(music, tb, (48, 55, 53, 55)[(i // 8) % 4], 0.1, tau=0.22)
        tb += 0.14
        i += 1
    P.jingle(fx, 5.3, 5.7, gain=0.025, rate=12)
    # 9–12: дуга, скрежет торможения — и тишина
    burst(fx, 11.05, 0.45, 0.2, lp=0.5)
    P.whistle(fx, 11.05, 0.42, 1700, 600, 0.05)
    P.thump(fx, 11.45, 0.35, 70)
    # 12–15: бубенчик, тёплый аккорд
    bell(fx, 12.6, 96, 0.06)
    for m_, g in ((48, 0.1), (55, 0.1), (60, 0.09), (64, 0.08), (67, 0.07), (72, 0.06)):
        mb(music, 12.2, m_, g, tau=2.5)
    for j, m_ in enumerate((79, 76, 84)):
        mb(fx, 13.2 + j * 0.16, m_, 0.05, tau=0.4)     # «хихик»
    music = R.reverb(music)
    mix = music * 0.9 + fx
    tt = np.arange(n) / SR
    # стоп у стенки: музыка обрывается на миг
    gap = 1 - 0.85 * np.clip((tt - 11.0) / 0.05, 0, 1) * np.clip((12.15 - tt) / 0.1, 0, 1)
    mix = music * 0.9 * gap + fx
    mix *= np.minimum(1, tt / 0.1) * np.clip((DUR - tt) / 0.6, 0, 1)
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
    if args.stills:
        outdir = Path(tempfile.gettempdir()) / 'park_stills'
        outdir.mkdir(exist_ok=True)
        for s in args.stills.split(','):
            p = outdir / f'still_{float(s):05.2f}.png'
            render(float(s)).save(p)
            print(p)
        return
    total = int(DUR * FPS)
    work = Path(tempfile.mkdtemp(prefix='park_'))
    jobs = max(1, args.jobs)
    step = math.ceil(total / jobs)
    chunks = [(i, range(i * step, min(total, (i + 1) * step)), str(work / f'c{i}.mp4')) for i in range(jobs)]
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
                    '-vf', f'scale={OUT_W}:{OUT_H}:flags=lanczos', '-c:v', 'libx264', '-preset', 'slow', '-crf', '27',
                    '-tune', 'animation', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-level', '4.1', '-g', str(FPS * 2),
                    '-c:a', 'aac', '-b:a', '128k', '-ac', '2', '-shortest', '-movflags', '+faststart', str(out)], check=True)
    shutil.rmtree(work, ignore_errors=True)
    print(f'[park] готово: {out} ({out.stat().st_size / 1e6:.1f} МБ)')


if __name__ == '__main__':
    main()
