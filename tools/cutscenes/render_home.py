#!/usr/bin/env python3
"""Ролик «Все дома» (home_party.mp4): живой комикс из картинок docs/cutscenes/home_party/.

Раскадровка — docs/cutscenes/CUTSCENES.md §11, картинки — HOME_PARTY_CHATGPT.md. Из вступления берутся
intro/p2_clock и intro/p4_window, последний кадр — фон игры bg_apartment_finale_t23 (1920×1080, гости нарисованы).
Снег, салют за окном, пар над какао, ход секундной стрелки, искры и звук — кодом.

    python3 tools/cutscenes/render_home.py               # → public/assets/video/home_party.mp4
    python3 tools/cutscenes/render_home.py --stills 1,5,9 # кадры PNG в /tmp/home_stills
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
import cine as C                                            # noqa: E402
import render_pryanya as P                                  # noqa: E402  (снег, искры, сердечки, звуки)
import render_midnight as M                                 # noqa: E402  (салют)
from render_intro import (Cam, blit, clamp, lerp, seg, ease_io, ease_out, ease_in, hashf,  # noqa: E402
                          put_img, sfx_word, panel, pop, tint, vignette, page_bg)

ROOT = R.ROOT
R.SRC = ROOT / 'docs/cutscenes/home_party'
OUT = ROOT / 'public/assets/video/home_party.mp4'
W, H, FPS = R.W, R.H, R.FPS
OUT_W, OUT_H = R.OUT_W, R.OUT_H
DUR = 40.0
SR = R.SR

SHOTS: list = []


def shot(start: float, dur: float):
    def reg(fn):
        SHOTS.append((start, dur, fn))
        return fn
    return reg


for _name in ('p2_clock', 'p4_window'):
    R._IMGS[_name] = Image.open(ROOT / f'docs/cutscenes/intro/{_name}.png').convert('RGBA')
FLAT = 'bg_flat'
R._IMGS[FLAT] = Image.open(ROOT / 'public/assets/img/backgrounds/bg_apartment_finale_t23.webp').convert('RGBA')

# ------------------------------------------------------------------ разметка (пиксели исходников)
DOOR_X, WALK_Y = 1690, 738     # h01: середина двери, линия шагов по тротуару
HOME_WIN = (1480, 160)         # h01: окно Ксюши
FIG_H = 245                    # h01: рост взрослого силуэта
WIN4 = (330, 160, 1200, 860)   # p4_window: стекло окна
CLOCK_C = (778, 521)           # p2_clock: ось стрелок
FLAT_WIN = (872, 197)          # фон квартиры: окно


@lru_cache(maxsize=None)
def blurred(name: str, radius: int, dim: float) -> str:
    im = R.src(name).filter(ImageFilter.GaussianBlur(radius))
    a = np.array(im).astype(np.float32)
    a[..., :3] *= dim
    key = f'__blur_{name}_{radius}_{dim}'
    R._IMGS[key] = Image.fromarray(a.clip(0, 255).astype(np.uint8))
    return key


def steam(f, x, y, t, s=1.0, n=3, alpha=0.6):
    """Пар над кружкой: волнистые полупрозрачные струйки."""
    layer = Image.new('RGBA', f.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for j in range(n):
        ph = (t * 0.55 + j / n) % 1
        pts = []
        for k in range(14):
            v = k / 13
            yy = y - v * 150 * s - ph * 40 * s
            xx = x + (j - (n - 1) / 2) * 22 * s + math.sin(v * 6 + t * 2.5 + j) * 12 * s * v
            pts.append((xx, yy))
        al = int(255 * alpha * math.sin(math.pi * ph))
        d.line(pts, fill=(255, 250, 240, al), width=max(2, int(9 * s)), joint='curve')
    f.alpha_composite(layer.filter(ImageFilter.GaussianBlur(4 * s)))


# ------------------------------------------------------------------ кадры
# 1. Улица у дома: силуэты всей компании идут гуськом к двери, окно Ксюши светится
@shot(0.0, 6.0)
def s01_street(f, t):
    cx = lerp(820, 1300, ease_io(seg(t, 0, 6)))
    cam = Cam(f, 'h01_street_home', cx / 2048, 0.5, 1.02)
    cam.draw_bg()
    wx, wy = cam.pt(*HOME_WIN)
    P.add_glow(f, (255, 200, 120), wx, wy, 330 * cam.s, 0.35 + 0.08 * math.sin(t * 2))
    # дверь приоткрыта — тёплый свет
    dx, dy = cam.pt(DOOR_X, 560)
    P.add_glow(f, (255, 190, 110), dx, dy, 260 * cam.s, 0.35 * seg(t, 1.5, 2.5))
    # шествие гостей в цвете: голова колонны идёт к двери, дошедшие «входят» и пропадают
    bb = R.bbox('h10_guests_procession_color')
    k = FIG_H * 1.15 / (bb[3] - bb[1])
    head = lerp(1050, DOOR_X + 380, seg(t, 0, 6.0))
    layer = Image.new('RGBA', f.size, (0, 0, 0, 0))
    x, y = cam.pt(head, WALK_Y - abs(math.sin(t * 5.5)) * 5)
    blit(layer, 'h10_guests_procession_color', x, y, cam.s * k, anchor=R.banchor('h10_guests_procession_color', 1.0, 1.0))
    # кто дошёл до двери — вошёл
    door_sx = cam.pt(DOOR_X, 0)[0]
    a = np.array(layer.getchannel('A')).astype(np.float32)
    xs = np.arange(f.width, dtype=np.float32)
    a *= np.clip((door_sx - xs) / 40, 0, 1)[None, :]
    layer.putalpha(Image.fromarray(a.astype(np.uint8)))
    f.alpha_composite(layer)
    P.falling_snow(f, t, 90, alpha=0.85)
    sc, al = pop(t, 0.8, 3.5)
    put_img(f, sfx_word('скрип-скрип', 60, fill=(220, 232, 255)), f.width * 0.2, f.height * 0.16, sc, rot=-6, alpha=al)
    f.alpha_composite(vignette(f.width, f.height, 0.45))


# 2. Окно квартиры: снег за окном теперь падает, далеко — салют
WIN_SALUTE = ((0.4, 560, 330, 0, 90), (1.3, 980, 290, 2, 80), (2.2, 760, 260, 1, 100), (3.0, 450, 300, 4, 80))


@shot(6.0, 4.0)
def s02_window(f, t):
    cam = Cam(f, 'p4_window', 0.5, 0.5, lerp(1.12, 1.02, ease_io(seg(t, 0, 4))))
    cam.draw_bg()
    x0, y0 = cam.pt(*WIN4[:2])
    x1, y1 = cam.pt(*WIN4[2:])
    win = Image.new('RGBA', f.size, (0, 0, 0, 0))
    M.fireworks(win, cam, t, WIN_SALUTE, glow=True)
    P.falling_snow(win, t + 6, 120, seed=11, alpha=0.95)
    mask = Image.new('L', f.size, 0)
    ImageDraw.Draw(mask).rectangle((x0, y0, x1, y1), fill=255)
    win.putalpha(Image.fromarray(np.minimum(np.array(win.getchannel('A')), np.array(mask))))
    f.alpha_composite(win)
    for tb, u, v, ci, r in WIN_SALUTE:          # отсвет салюта на стекле
        if 0 <= t - tb < 0.7:
            P.add_glow(f, M.FW_COLORS[ci], *cam.pt(u, v), 500, 0.18 * (1 - (t - tb) / 0.7))
    sc, al = pop(t, 0.5, 3.2)
    put_img(f, sfx_word('бум… бум…', 56, fill=(200, 215, 255)), W * 0.78, H * 0.14, sc, rot=6, alpha=al * 0.9)
    f.alpha_composite(vignette(W, H, 0.4))


# 3. Страница гостей: шесть панелей по очереди
def _guest(img, name, tl, fit=0.92, fx=0.5, bob=0.0, sx=1.0, sy=1.0, rot=0.0):
    bb = R.bbox(name)
    s = min(img.height * fit / (bb[3] - bb[1]), img.width * 0.92 / (bb[2] - bb[0]))
    blit(img, name, img.width * fx, img.height * 0.985 - bob, s, anchor=R.banchor(name, 0.5, 1.0), sx=sx, sy=sy, rot=rot)
    return s, bb


def _room(img, cx, cy, zoom=2.2):
    Cam(img, blurred(FLAT, 9, 0.72), cx, cy, zoom).draw_bg()


def pn_fifa(img, tl):
    _room(img, 0.35, 0.45)
    sway = math.sin(tl * 2.2) * 2.5
    s, bb = _guest(img, 'h03_fifa_ornament', tl, rot=sway)
    # шарик на ветке: блеск
    im = R.src('h03_fifa_ornament')
    ox = img.width * 0.5 + (832 - (bb[0] + bb[2]) / 2) * s
    oy = img.height * 0.985 + (486 - bb[3]) * s
    ph = (tl * 0.8) % 1
    P.sparkle(img, ox + 10, oy - 10, 30 * math.sin(math.pi * ph), math.sin(math.pi * ph))
    sc, al = pop(tl, 0.4, 2.2)
    put_img(img, sfx_word('дзинь', 54), img.width * 0.25, img.height * 0.14, sc, rot=-8, alpha=al)


def pn_bryuzgin(img, tl):
    _room(img, 0.2, 0.7)
    breathe = 1 + 0.012 * math.sin(tl * 2.4)
    s, bb = _guest(img, 'h04_bryuzgin_cocoa', tl, sy=breathe)
    cx = img.width * 0.5 + (696 - (bb[0] + bb[2]) / 2) * s
    cy = img.height * 0.985 + (470 - bb[3]) * s * breathe
    steam(img, cx, cy, tl, s=s * 2.2)
    sc, al = pop(tl, 0.5, 2.2)
    put_img(img, sfx_word('м-м-м…', 52), img.width * 0.76, img.height * 0.14, sc, rot=8, alpha=al)


def pn_pryanya(img, tl):
    _room(img, 0.22, 0.45)
    hop = abs(math.sin(tl * 5.5)) * 26
    # рукав Ксюши обрезан краем картинки — прижимаем его к краю кадра, иначе рука висит в воздухе
    bb = R.bbox('h05_pryanya_gift')
    half = (bb[2] - bb[0]) / 2 * min(img.height * 0.92 / (bb[3] - bb[1]), img.width * 0.92 / (bb[2] - bb[0]))
    _guest(img, 'h05_pryanya_gift', tl, fx=(img.width + 34 - half) / img.width, bob=hop, rot=math.sin(tl * 5.5) * 3)
    sc, al = pop(tl, 0.6, 2.2)
    put_img(img, sfx_word('тадам!', 58), img.width * 0.3, img.height * 0.13, sc, rot=-8, alpha=al)
    for j in range(3):
        ph = (tl * 0.6 + j / 3) % 1
        P.sparkle(img, img.width * (0.25 + 0.25 * j), img.height * (0.5 - 0.3 * ph), 20 * math.sin(math.pi * ph),
                  math.sin(math.pi * ph))


def pn_snail(img, tl):
    _room(img, 0.4, 0.7)
    bob = math.sin(tl * 1.8) * 4
    _guest(img, 'h06_snail_table', tl, fit=0.8, bob=bob)
    sc, al = pop(tl, 0.4, 2.4)
    put_img(img, sfx_word('тик-так', 50), img.width * 0.7, img.height * 0.14, sc, rot=7, alpha=al)


def pn_toast(img, tl):
    _room(img, 0.3, 0.4)
    clink = math.sin(math.pi * seg(tl % 1.6, 0.6, 0.9))
    _guest(img, 'h07_friends_toast', tl, fit=0.95, sx=1 - 0.02 * clink, sy=1 + 0.015 * clink)
    if tl % 1.6 > 0.7:
        P.sparkle(img, img.width * 0.5, img.height * 0.5, 40 * clink, clink)
    sc, al = pop(tl, 0.7, 2.4)
    put_img(img, sfx_word('дзынь!', 58), img.width * 0.24, img.height * 0.14, sc, rot=-8, alpha=al)


def pn_pets(img, tl):
    _room(img, 0.8, 0.45)
    breathe = 1 + 0.02 * math.sin(tl * 1.8)
    _guest(img, 'h08_spitz_vasilisa', tl, fit=0.78, sy=breathe)
    sc, al = pop(tl, 0.5, 2.6)
    put_img(img, sfx_word('мур-р…', 52, fill=(255, 220, 200)), img.width * 0.75, img.height * 0.14, sc, rot=6, alpha=al)
    for j in range(3):
        ph = (tl * 0.45 + j / 3) % 1
        put_img(img, sfx_word('z', 30 + 10 * j, fill=(220, 230, 255)), img.width * (0.3 + 0.07 * j + 0.1 * ph),
                img.height * (0.35 - 0.2 * ph), 1.0, alpha=math.sin(math.pi * ph))


GUESTS = (((30, 30, 600, 500), 0.0, pn_fifa, (-1, 0)), ((660, 30, 600, 500), 2.7, pn_bryuzgin, (0, -1)),
          ((1290, 30, 600, 500), 5.2, pn_pryanya, (1, 0)), ((30, 550, 600, 500), 7.7, pn_snail, (-1, 0)),
          ((660, 550, 600, 500), 10.2, pn_toast, (0, 1)), ((1290, 550, 600, 500), 12.7, pn_pets, (1, 0)))


# 4. Часы квартиры: секундная стрелка пошла дальше XII — время идёт
@shot(28.0, 5.0)
def s04_clock(f, t):
    cam = Cam(f, 'p2_clock', 0.506, 0.52, lerp(1.0, 1.08, ease_io(seg(t, 0, 5))))
    cam.draw_bg()
    ticks = int(t / 0.6)
    ang = 6.0 * ticks + 6.0 * R.back(seg(t - ticks * 0.6, 0, 0.12), 3) + 6.0
    blit(f, R.second_hand(), *cam.pt(*CLOCK_C), cam.s * 330 / 395, rot=ang, anchor=(0.5, 0.76))
    for j in range(ticks + 1):
        sc, al = pop(t, j * 0.6, 0.5)
        if al:
            put_img(f, sfx_word('тик' if j % 2 == 0 else 'так', 70), (W * 0.18 if j % 2 == 0 else W * 0.82),
                    H * (0.2 + 0.05 * (j % 3)), sc, rot=(-8 if j % 2 == 0 else 8), alpha=al)
    P.add_glow(f, (255, 200, 120), W * 0.85, H * 0.4, 600, 0.25)
    sc, al = pop(t, 3.4, 1.6)
    put_img(f, sfx_word('дзинь!', 80), W * 0.5, H * 0.86, sc, rot=-4, alpha=al)
    f.alpha_composite(vignette(W, H, 0.4))


# 5. Общий план = фон игры: отъезд на квартиру со всеми гостями
@shot(33.0, 7.0)
def s05_flat(f, t):
    k = ease_io(seg(t, 0, 5.0))
    cam = Cam(f, FLAT, lerp(0.5, 0.5, k), lerp(0.62, 0.5, k), lerp(1.7, 1.0, k))
    cam.draw_bg()
    wx, wy = cam.pt(*FLAT_WIN)
    for j, tb in enumerate((0.5, 2.0, 3.6, 5.0)):
        if 0 <= t - tb < 0.8:
            P.add_glow(f, M.FW_COLORS[j], wx, wy, 220 * cam.s, 0.35 * (1 - (t - tb) / 0.8))
    for j in range(6):
        ph = (t * 0.35 + j / 6) % 1
        x, y = cam.pt(300 + 260 * j + 60 * hashf(j), 520 + 120 * hashf(j * 3))
        P.sparkle(f, x, y - 120 * ph, 22 * math.sin(math.pi * ph), 0.8 * math.sin(math.pi * ph))
    tint(f, (0, 0, 0), ease_io(seg(t, 6.3, 7.0)))


# ------------------------------------------------------------------ звук
# музыка игры: (трек, с какой секунды трека, начало, конец, громкость, нарастание, затухание)
SCORE = [('mus_finale', 0.0, 0.0, DUR, 1.0, 1.0, 1.8)]     # один трек без склеек, на часах — тише
LEVEL = [(0, 0.8), (9.0, 0.95), (27.0, 0.95), (29.0, 0.55), (32.0, 0.55), (34.5, 1.0), (DUR, 1.0)]
ICE = None


def build_audio(path: Path):
    n = int(DUR * SR)
    music = np.zeros(n, np.float32)
    fx = np.zeros(n, np.float32)
    mb, bell, burst = C.in_key(R.music_box, 'mus_finale'), C.in_key(R.bell, 'mus_finale'), R.noise_burst
    # тёплый вальс (фа мажор) на весь ролик, тише на часах
    theme = (72, 69, 72, 77, 76, 74, 72, 70, 69, 70, 72, 74, 72, 69, 65, None,
             69, 70, 72, 74, 76, 77, 79, 77, 76, 74, 72, 70, 69, 67, 65, None)
    bass = (41, 46, 41, 48, 41, 46, 48, 41)
    beat = 0.42
    i = 0
    while True:
        tb = 0.3 + i * beat
        if tb > 38.5:
            break
        quiet = 0.45 if 28.0 <= tb < 33.0 else 1.0
        m_ = theme[i % len(theme)]
        if m_:
            mb(music, tb, m_, 0.085 * quiet, tau=0.55)
        if i % 3 == 0:
            mb(music, tb, bass[(i // 3) % len(bass)], 0.12 * quiet, tau=1.0)
        else:
            mb(music, tb, bass[(i // 3) % len(bass)] + 12 + (4 if i % 3 == 1 else 7), 0.04 * quiet, tau=0.3)
        i += 1
    # 0–6: скрип снега под шагами
    for j in range(16):
        burst(fx, 0.4 + j * 0.34, 0.07, 0.05, lp=0.18)
    # 6–10: далёкий салют
    for tb, *_ in WIN_SALUTE:
        P.thump(fx, 6.0 + tb, 0.12, 55.0)
        burst(fx, 6.0 + tb, 0.06, 0.06, lp=0.2)
    # 10–28: звук на каждую панель
    t0 = 10.0
    at = {fn: a for _, a, fn, _ in GUESTS}
    bell(fx, t0 + at[pn_fifa] + 0.4, 100, 0.07)
    bell(fx, t0 + at[pn_fifa] + 0.55, 105, 0.04)
    P.whistle(fx, t0 + at[pn_bryuzgin] + 0.5, 0.6, 320, 280, 0.03)
    for j in range(3):
        burst(fx, t0 + at[pn_pryanya] + 0.6 + j * 0.12, 0.03, 0.1, lp=0.6)
    bell(fx, t0 + at[pn_pryanya] + 0.65, 96, 0.05)
    for j in range(4):
        burst(fx, t0 + at[pn_snail] + 0.4 + j * 0.3, 0.015, 0.09, lp=0.9 if j % 2 == 0 else 0.5)
    for j in range(3):
        bell(fx, t0 + at[pn_toast] + 0.75 + j * 1.6, 103, 0.08)
        bell(fx, t0 + at[pn_toast] + 0.77 + j * 1.6, 98, 0.05)
    for j in range(3):
        P.whistle(fx, t0 + at[pn_pets] + 0.5 + j * 0.9, 0.5, 90, 70, 0.04)
    # 28–33: тик-так, колокольчик
    for j in range(9):
        burst(fx, 28.0 + j * 0.6, 0.018, 0.12, lp=0.9 if j % 2 == 0 else 0.5)
    bell(fx, 31.4, 98, 0.08)
    bell(fx, 31.45, 103, 0.05)
    # 33–40: тёплый аккорд
    for m_, g in ((41, 0.1), (48, 0.09), (53, 0.09), (57, 0.08), (60, 0.07), (65, 0.06)):
        mb(music, 33.2, m_, g, tau=2.8)
    for m_, g in ((41, 0.08), (53, 0.07), (60, 0.06), (69, 0.05), (72, 0.05)):
        mb(music, 37.0, m_, g, tau=2.8)
    music = R.reverb(music)
    SAMPLES = [('voice_cat', 10 + at[pn_pets] + 0.5, 0.35, 0.8), ('sfx_steam_hiss', 10 + at[pn_bryuzgin] + 0.5, 0.12, 1.3)]   # (звук, момент, громкость, скорость)
    for name, at_, gain, rate in SAMPLES:
        C.sample(fx, name, at_, gain, rate)
    C.mixdown(path, np.zeros(n, np.float32), fx, SCORE, level=LEVEL, ice=ICE, duck_by=0.25, fade_out=1.0)


# ------------------------------------------------------------------ режиссура
def procession(img, t):
    """Гости крупно: Пряня, Брюзгин, Ника, Лёха, Света и Ксюша с питомцами идут в гости."""
    cam = Cam(img, blurred('h01_street_home', 5, 0.85), 0.42 + 0.02 * t, 0.62, 1.5)
    cam.draw_bg()
    bb = R.bbox('h10_guests_procession_color')
    s = img.height * 0.8 / (bb[3] - bb[1])
    total = (bb[2] - bb[0]) * s
    x = lerp(img.width * 0.72, img.width * 1.02, ease_out(seg(t, 0, 5)))
    blit(img, 'h10_guests_procession_color', x - total / 2, img.height * 0.98 - abs(math.sin(t * 5.5)) * 6, s,
         anchor=R.banchor('h10_guests_procession_color', 0.5, 1.0))
    P.falling_snow(img, t, 50, alpha=0.8)


def ksyusha_warm(img, t):
    """Ксюша с кружкой смотрит на гостей."""
    _room(img, 0.45, 0.45, 1.7)
    bb = R.bbox('h11_ksyusha_warm')
    s = img.height * 0.94 / (bb[3] - bb[1])
    blit(img, 'h11_ksyusha_warm', img.width * 0.5, img.height + 6, s * lerp(1.0, 1.04, ease_io(seg(t, 0, 6))),
         anchor=R.banchor('h11_ksyusha_warm', 0.5, 1.0))
    P.add_glow(img, (255, 205, 130), 0, img.height * 0.2, img.width * 0.9, 0.25)


_ROWS = ((60, 50), (680, 50), (1300, 50), (60, 550), (680, 550), (1300, 550))
SHOTS[:] = C.comic([
    (0.0, 'cold', [((60, 50, 1800, 480), 0.0, C.native(s01_street), 5.2),
                   ((60, 550, 1020, 480), 2.8, C.native(procession), 4.5),
                   ((1110, 550, 750, 480), 6.0, C.view(s02_window), 3.4)]),
    (10.0, 'warm', [((x, y, 560 if x > 1200 else 590, 480), 10.0 + at, C.native(fn), 2.0)
                    for (x, y), (_, at, fn, _) in zip(_ROWS, GUESTS)]),
    (25.8, 'warm', [((60, 50, 985, 980), 25.8, C.native(ksyusha_warm), 99),
                    ((1075, 50, 785, 980), 28.0, C.view(s04_clock, 0.5), 99)]),
], (33.0, s05_flat), DUR)

FILM = C.Film('home', OUT, DUR, SHOTS, build_audio, settle=2.0,
              live={'h03_fifa_ornament': (0.8, 0), 'h04_bryuzgin_cocoa': (0.7, 1), 'h06_snail_table': (0.6, 2),
                    'h07_friends_toast': (0.7, 3), 'h08_spitz_vasilisa': (0.8, 4), 'h11_ksyusha_warm': (0.7, 5)})
render = FILM.render

if __name__ == '__main__':
    FILM.main()
