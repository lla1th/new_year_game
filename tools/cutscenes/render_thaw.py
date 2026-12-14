#!/usr/bin/env python3
"""Ролик «Слёзы Ксюши» (vasilisa_thaw.mp4): живой комикс из картинок docs/cutscenes/vasilisa_thaw/.

Раскадровка — docs/cutscenes/CUTSCENES.md §9, картинки — VASILISA_THAW_CHATGPT.md. Иней и синий тон замёрзшей
Василисы, его таяние кругом от слезы, сама слеза, капли, блеск глаз, свет и звук — кодом.

Последний кадр v08 по фону совпадает с bg_cave_t23 (1672×941 → 1920×1080).

    python3 tools/cutscenes/render_thaw.py               # → public/assets/video/vasilisa_thaw.mp4
    python3 tools/cutscenes/render_thaw.py --stills 1,5,9 # кадры PNG в /tmp/thaw_stills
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
import render_pryanya as P                                  # noqa: E402  (искры, пузырь, сердечко, звуки)
from render_intro import (Cam, blit, clamp, lerp, seg, ease_io, ease_out, ease_in, hashf,  # noqa: E402
                          put_img, sfx_word, pop, tint, vignette)

ROOT = R.ROOT
R.SRC = ROOT / 'docs/cutscenes/vasilisa_thaw'
OUT = ROOT / 'public/assets/video/vasilisa_thaw.mp4'
W, H, FPS = R.W, R.H, R.FPS
OUT_W, OUT_H = R.OUT_W, R.OUT_H
DUR = 25.0
SR = R.SR

SHOTS: list = []


# ------------------------------------------------------------------ v01: клубок из-под колена Ксюши
YARN_BALL = (280, 618, 425, 766)       # v01: клубок (эллипс)
YARN_LOOP = (196, 704, 302, 760)       # v01: петля нитки слева от клубка
YARN_SHIFT = 105                       # клубок с петлёй переезжает вниз, к зрителю: колено Ксюши (y≈700) свободно
FLOOR_SHIFT = 150                      # пол для заплатки — ниже старого клубка, где нитки уже нет


def _move_yarn():
    """Клубок нарисован в фоне v01 там, куда встаёт колено Ксюши. Вырезаем его с ниткой, место закрываем полом
    из-под него (тот же камень, на FLOOR_SHIFT ниже) и кладём клубок ниже. Кэш R.src меняется на месте."""
    from PIL import ImageDraw
    im = R.src('v01_cave_plaid')
    a = np.array(im).astype(np.int16)
    m = Image.new('L', im.size, 0)
    d = ImageDraw.Draw(m)
    d.ellipse(YARN_BALL, fill=255)
    x0, y0, x1, y1 = YARN_LOOP
    loop = np.zeros(a.shape[:2], bool)
    reg = a[y0:y1, x0:x1]
    loop[y0:y1, x0:x1] = (reg[..., 0] > reg[..., 2] + 10) | (reg[..., :3].sum(2) < 170)   # нитка тёплая, контур тёмный
    mask = (np.array(m) > 0) | loop
    mask = np.array(Image.fromarray((mask * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5))) > 0
    # сам клубок — только тёплая нитка и тёмный контур внутри эллипса: без ореола пола вокруг
    t_el = Image.new('L', im.size, 0)
    ImageDraw.Draw(t_el).ellipse((YARN_BALL[0] + 5, YARN_BALL[1] + 6, YARN_BALL[2] - 5, YARN_BALL[3] - 3), fill=255)
    tight = (np.array(t_el) > 0) & ((a[..., 0] >= a[..., 2] - 5) | (a[..., :3].sum(2) < 200)) | loop
    tight = np.array(Image.fromarray((tight * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3))
                     .filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.7)))
    yarn = np.array(im).copy()
    yarn[..., 3] = tight
    soft = np.array(Image.fromarray((mask * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(9))
                    .filter(ImageFilter.GaussianBlur(5))).astype(np.float32)[..., None] / 255
    floor = np.roll(np.array(im), -FLOOR_SHIFT, axis=0).astype(np.float32)
    out = np.array(im).astype(np.float32) * (1 - soft) + floor * soft
    im.paste(Image.fromarray(out.clip(0, 255).astype(np.uint8)))
    im.alpha_composite(Image.fromarray(np.roll(yarn, YARN_SHIFT, axis=0)))


_move_yarn()

def shot(start: float, dur: float):
    def reg(fn):
        SHOTS.append((start, dur, fn))
        return fn
    return reg


# ------------------------------------------------------------------ разметка (пиксели исходников)
CAT_ON_PLAID = (830, 655)      # v01: середина низа свернувшейся кошки на пледе
CAT_W = 440                    # v01: ширина кошки
KSY_HANDS = (1040, 810)        # v03: между ладонями
KSY_K = 0.52                   # v03 → v01: масштаб
KSY_AT = (838, 655)            # v01: Ксюша опирается на край пледа правее клубка
EYE4 = (600, 495)              # v04: глаз Ксюши у кошки (блеск и начало слезы)
TEAR_PATH = ((602, 503), (600, 525), (596, 548), (590, 570))   # v04: слеза по щеке у кошки
TEAR_LAND = (578, 598)         # v04: куда капает слеза — шерсть у уха кошки
FACE4 = (600, 540)             # v04: центр крупного плана
THAW_C = (610, 170)            # v05: место, куда упала слеза, — отсюда тает иней
CAT_EYES = ((627, 425), (1013, 415))   # v06: глаза Василисы
NOSE5 = (655, 500)             # v05: нос
PLAID8 = (870, 660)            # v08 (1672×941): плед — тёплый свет
# v04: контур кошки на руках у Ксюши — на крупном плане она ещё в инее, пока на неё не упала слеза
CAT4_POLY = [(272, 578), (335, 550), (400, 513), (450, 498), (525, 500), (577, 520), (607, 553), (650, 583),
             (700, 600), (706, 630), (690, 650), (640, 660), (592, 662), (570, 680), (565, 720), (575, 760),
             (598, 795), (640, 805), (720, 812),
             (795, 814), (832, 850), (850, 900), (850, 960), (835, 1030), (800, 1090), (745, 1138), (695, 1128),
             (688, 1095), (705, 1060), (725, 1005), (745, 950), (760, 915), (700, 905), (640, 890), (600, 868),
             (595, 838), (560, 828), (520, 808), (470, 795), (400, 790), (368, 760), (370, 710), (348, 660),
             (298, 622)]


@lru_cache(maxsize=None)
def frost_tex(name: str) -> np.ndarray:
    """Иней на картинке: замороженная версия + кристаллы (белые точки и штрихи), RGBA float."""
    fr = np.array(R.graded(name, 'frozen')).astype(np.float32)
    h, w = fr.shape[:2]
    rng = np.random.default_rng(5)
    cr = Image.new('L', (w, h), 0)
    d = ImageDraw.Draw(cr)
    for _ in range(int(w * h / 900)):
        x, y = rng.random() * w, rng.random() * h
        r = 1 + rng.random() * 2.5
        d.ellipse((x - r, y - r, x + r, y + r), fill=int(140 + 115 * rng.random()))
    for _ in range(int(w * h / 6000)):
        x, y = rng.random() * w, rng.random() * h
        a = rng.random() * math.pi
        ln = 6 + rng.random() * 16
        d.line((x - math.cos(a) * ln, y - math.sin(a) * ln, x + math.cos(a) * ln, y + math.sin(a) * ln), fill=200, width=2)
    c = np.array(cr.filter(ImageFilter.GaussianBlur(0.8))).astype(np.float32)[..., None] / 255
    if fr.shape[2] == 4:
        c *= (fr[..., 3:] > 24)
    fr[..., :3] = fr[..., :3] * (1 - c * 0.75) + np.array([235, 245, 255], np.float32) * c * 0.75
    return fr


def frozen_key(name: str) -> str:
    key = f'__frozen_{name}'
    if key not in R._IMGS:
        R._IMGS[key] = Image.fromarray(frost_tex(name).clip(0, 255).astype(np.uint8))
    return key


def frozen_cat_v04() -> str:
    """v04 с замёрзшей кошкой: иней только внутри CAT4_POLY, руки Ксюши (тёплая кожа) не трогаем."""
    key = '__v04_cat_frozen'
    if key not in R._IMGS:
        base = np.array(R.src('v04_hug_close')).astype(np.float32)
        fr = frost_tex('v04_hug_close')
        h, w = base.shape[:2]
        poly = Image.new('L', (w, h), 0)
        ImageDraw.Draw(poly).polygon(CAT4_POLY, fill=255)
        r, b = base[..., 0], base[..., 2]
        skin = Image.fromarray((((r > 236) & (r - b > 100)) * 255).astype(np.uint8))
        skin = np.array(skin.filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.GaussianBlur(1.5))).astype(np.float32)
        m = np.array(poly.filter(ImageFilter.GaussianBlur(3))).astype(np.float32) / 255 * (1 - skin / 255)
        m = m[..., None]
        out = base * (1 - m) + fr * m
        out[..., 3:] = base[..., 3:]
        R._IMGS[key] = Image.fromarray(out.clip(0, 255).astype(np.uint8))
    return key


def thawed(name: str, c, r: float, soft: float = 90) -> Image.Image:
    """Картинка, где иней сошёл кругом радиуса r вокруг c (по краю — неровно, с мокрым блеском)."""
    base = np.array(R.src(name)).astype(np.float32)
    fr = frost_tex(name)
    h, w = base.shape[:2]
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    ang = np.arctan2(yy - c[1], xx - c[0])
    edge = r * (1 + 0.08 * np.sin(ang * 7) + 0.05 * np.sin(ang * 13 + 1.3))
    d = np.hypot(xx - c[0], yy - c[1])
    m = np.clip((d - edge) / soft, 0, 1)[..., None]           # 1 — ещё замёрзло
    wet = np.exp(-((d - edge) / 26) ** 2)[..., None] * (r > 1)  # мокрая кромка
    out = base * (1 - m) + fr * m
    out[..., :3] += wet * np.array([40, 55, 70], np.float32)
    return Image.fromarray(out.clip(0, 255).astype(np.uint8))


def put_dynamic(f, im: Image.Image, cam):
    """Картинка, которая меняется каждый кадр: мимо кэша масштабов."""
    x0, y0 = cam.pt(0, 0)
    sc = im.resize((round(im.width * cam.s), round(im.height * cam.s)), Image.Resampling.BICUBIC)
    f.alpha_composite(sc.convert('RGBA'), (round(x0), round(y0)))


@lru_cache(maxsize=None)
def blurred(name: str, radius: int, dim: float, blue: float = 0.0) -> str:
    im = R.src(name).filter(ImageFilter.GaussianBlur(radius))
    a = np.array(im).astype(np.float32)
    a[..., :3] *= dim
    a[..., :3] = a[..., :3] * (1 - blue) + a[..., :3].mean(2, keepdims=True) * np.array([0.7, 0.85, 1.25]) * blue
    key = f'__blur_{name}_{radius}_{dim}_{blue}'
    R._IMGS[key] = Image.fromarray(a.clip(0, 255).astype(np.uint8))
    return key


def twinkles(f, pts, t, size=14, seed=0):
    for i, (x, y) in enumerate(pts):
        ph = (t * (0.5 + 0.4 * hashf(seed + i)) + hashf(seed + i * 3)) % 1
        P.sparkle(f, x, y, size * math.sin(math.pi * ph), 0.9 * math.sin(math.pi * ph))


def drop(d, x, y, r, al=230):
    """Капля: кружок с острым верхом и бликом."""
    d.polygon([(x, y - r * 2.1), (x + r * 0.95, y - r * 0.2), (x - r * 0.95, y - r * 0.2)], fill=(200, 230, 255, al))
    d.ellipse((x - r, y - r, x + r, y + r), fill=(200, 230, 255, al), outline=(90, 130, 170, al))
    d.ellipse((x - r * 0.45, y - r * 0.55, x - r * 0.05, y - r * 0.15), fill=(255, 255, 255, al))


# ------------------------------------------------------------------ кадры
# 1. Пещера, плед: холодный синий свет, Василиса свернулась в инее, Ксюша опускается на колени
@shot(0.0, 4.0)
def s01_cave(f, t):
    cam = Cam(f, 'v01_cave_plaid', 0.5, 0.56, lerp(1.12, 1.2, ease_io(seg(t, 0, 4))))
    cam.draw_bg()
    tint(f, (40, 70, 140), 0.22)
    bb = R.bbox('v02_vasilisa_curled')
    k = CAT_W / (bb[2] - bb[0])
    breath = 1 + 0.004 * math.sin(t * 1.2)
    blit(f, frozen_key('v02_vasilisa_curled'), *cam.pt(*CAT_ON_PLAID), cam.s * k, anchor=R.banchor('v02_vasilisa_curled', 0.5, 1.0),
         sy=breath)
    cx, cy = cam.pt(*CAT_ON_PLAID)
    twinkles(f, [(cx + (hashf(i) - 0.5) * CAT_W * cam.s * 0.8, cy - hashf(i * 2) * 240 * cam.s) for i in range(7)], t, 16)
    # Ксюша опускается на колени
    kin = ease_out(seg(t, 0.5, 1.4))
    kk = ease_io(seg(t, 1.2, 2.6))
    x, y = cam.pt(KSY_AT[0] - (1 - kin) * 700 - (1 - kk) * 40, KSY_AT[1] - (1 - kk) * 80)
    im = R.src('v03_ksyusha_kneel')
    blit(f, 'v03_ksyusha_kneel', x, y, cam.s * KSY_K, anchor=(KSY_HANDS[0] / im.width, KSY_HANDS[1] / im.height),
         alpha=1.0)
    tint(f, (30, 50, 110), 0.12)
    f.alpha_composite(Image.blend(Image.new('RGBA', f.size, (0, 0, 0, 0)), R.frost_overlay(W, H), 0.35))
    f.alpha_composite(vignette(W, H, 0.55))
    tint(f, (0, 0, 0), 1 - seg(t, 0, 0.6))


# 2–3. На руках: медленный наезд, глаза Ксюши блестят; слеза катится по щеке и падает на шерсть
T_DRIP = 2.55                  # от начала кадра 3: слеза отрывается от щеки
T_LAND = 2.9


def tear_pos(t):
    """Слеза по щеке: точки пути TEAR_PATH за 0.3–2.5 с, затем падение на шерсть."""
    pts = TEAR_PATH
    k = ease_in(seg(t, 0.4, T_DRIP)) * (len(pts) - 1)
    i = min(len(pts) - 2, int(k))
    a, b = pts[i], pts[i + 1]
    fr = k - i
    x, y = lerp(a[0], b[0], fr), lerp(a[1], b[1], fr)
    if t > T_DRIP:
        q = seg(t, T_DRIP, T_LAND)
        x, y = lerp(pts[-1][0], TEAR_LAND[0], q), lerp(pts[-1][1], TEAR_LAND[1], q * q)
    return x, y


@shot(4.0, 9.0)
def s02_hug(f, t):
    Cam(f, blurred('v01_cave_plaid', 12, 0.55, 0.5), 0.45, 0.5, 1.3).draw_bg()
    P.add_glow(f, (120, 160, 255), W * 0.3, H * 0.2, 900, 0.18)
    bb = R.bbox('v04_hug_close')
    # 4–9: медленный наезд на лица; 9–13: крупно лицо Ксюши
    k1 = ease_io(seg(t, 0, 5))
    k2 = ease_io(seg(t, 5.0, 5.8))
    s0 = H * 1.02 / (bb[3] - bb[1])
    s = lerp(lerp(s0, s0 * 1.25, k1), s0 * 2.4, k2)
    fx, fy = FACE4
    sx = lerp(W / 2, W * 0.5, k2)
    sy = lerp(lerp(H * 0.48, H * 0.42, k1), H * 0.5, k2)
    im = R.src('v04_hug_close')
    blit(f, frozen_cat_v04(), sx, sy, s, anchor=(fx / im.width, fy / im.height), sy=1 + 0.004 * math.sin(t * 1.4))

    def at(u, v):
        return sx + (u - fx) * s, sy + (v - fy) * s
    # блеск в глазах
    gl = math.sin(math.pi * seg(t, 2.8, 4.6))
    ex, ey = at(*EYE4)
    P.sparkle(f, ex, ey, 30 * s * gl, gl)
    # слеза
    tl = t - 5.0
    if tl > 0.2 and tl < T_LAND + 0.05:
        x, y = at(*tear_pos(tl))
        layer = Image.new('RGBA', f.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(layer)
        # мокрый след по щеке
        trail = [at(*p) for p in TEAR_PATH[:1 + min(len(TEAR_PATH) - 1, int(ease_in(seg(tl, 0.4, T_DRIP)) * 3) + 1)]]
        if len(trail) > 1 and tl < T_DRIP + 0.4:
            d.line(trail, fill=(230, 245, 255, 70), width=max(2, int(3 * s)), joint='curve')
        drop(d, x, y, 6 * s * (1 + 0.15 * seg(tl, 0.4, 1.5)))
        f.alpha_composite(layer)
    if tl >= T_LAND:
        lx, ly = at(*TEAR_LAND)
        ph = seg(tl, T_LAND, T_LAND + 0.6)
        layer = Image.new('RGBA', f.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(layer)
        rr = 20 * s * ease_out(ph)
        d.ellipse((lx - rr, ly - rr * 0.45, lx + rr, ly + rr * 0.45), outline=(220, 240, 255, int(220 * (1 - ph))), width=3)
        f.alpha_composite(layer)
        P.sparkle(f, lx, ly - 10, 40 * math.sin(math.pi * ph), math.sin(math.pi * ph))
        sc, al = pop(tl, T_LAND, 1.1)
        put_img(f, sfx_word('кап', 72, fill=(220, 236, 255)), lx - 170, ly - 120, sc, rot=-8, alpha=al)
    tint(f, (40, 70, 140), 0.12 * (1 - seg(t, 7, 9)))
    f.alpha_composite(vignette(W, H, 0.55))
    tint(f, (0, 0, 0), 1 - seg(t, 0, 0.3))


# 4. Иней тает: от места слезы круг расходится, мордочка теплеет, нос дрогнул, вдох
@shot(13.0, 5.0)
def s04_thaw(f, t):
    r = 1600 * ease_in(seg(t, 0.4, 4.2)) ** 0.8
    cam = Cam(f, 'v05_cat_face', 0.45, 0.42, lerp(1.08, 1.0, ease_io(seg(t, 0, 5))))
    twitch = math.sin(math.pi * seg(t, 3.6, 3.85)) * 0.012
    breath = math.sin(math.pi * seg(t, 4.1, 4.9)) * 0.01
    im = thawed('v05_cat_face', THAW_C, r)
    if twitch or breath:
        z = 1 + twitch + breath
        nx, ny = NOSE5
        cw, ch = im.width, im.height
        im = im.resize((round(cw * z), round(ch * z)), Image.Resampling.BICUBIC).crop(
            (round(nx * z - nx), round(ny * z - ny), round(nx * z - nx) + cw, round(ny * z - ny) + ch))
    put_dynamic(f, im, cam)
    # капли с тающего края
    if 0.6 < t < 4.6:
        layer = Image.new('RGBA', f.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(layer)
        for i in range(10):
            ph = (t * 0.9 + hashf(i)) % 1
            a = -math.pi / 2 + (hashf(i * 3) - 0.5) * 2.6
            ex = THAW_C[0] + math.cos(a) * r
            ey = THAW_C[1] + math.sin(a) * r + ph * 160
            x, y = cam.pt(ex, ey)
            drop(d, x, y, 7, int(200 * math.sin(math.pi * ph)))
        f.alpha_composite(layer)
    cx, cy = cam.pt(*THAW_C)
    P.add_glow(f, (255, 200, 140), cx, cy, max(60, r * cam.s * 0.9), 0.25 * seg(t, 0.4, 1.5) * (1 - seg(t, 4.2, 5)))
    nx, ny = cam.pt(*NOSE5)
    sc, al = pop(t, 4.1, 0.9)
    put_img(f, sfx_word('ф-ф…', 60, fill=(255, 230, 210)), W * 0.82, H * 0.62, sc, rot=6, alpha=al * 0.9)
    tint(f, (30, 50, 110), 0.15 * (1 - seg(t, 0.5, 4.5)))
    f.alpha_composite(vignette(W, H, 0.5))


# 5. Глаза открываются; шпиц в стороне вытирает лапой глаза, пузырь с сердечком
@shot(18.0, 3.0)
def s05_eyes(f, t):
    if t < 1.8:
        cam = Cam(f, 'v05_cat_face', 0.45, 0.42, 1.0 + 0.04 * seg(t, 0, 1.8))
        cam.draw_bg()
        op = ease_io(seg(t, 0.25, 0.5))
        blit(f, 'v06_cat_eyes_open', *cam.pt(0, 0), cam.s, anchor=(0, 0), alpha=op)
        for i, e in enumerate(CAT_EYES):
            ph = seg(t, 0.5 + i * 0.08, 1.3 + i * 0.08)
            x, y = cam.pt(*e)
            P.sparkle(f, x - 30, y - 40, 40 * math.sin(math.pi * ph), math.sin(math.pi * ph))
        sc, al = pop(t, 0.9, 0.9)
        put_img(f, sfx_word('мур…', 80, fill=(255, 220, 200)), W * 0.8, H * 0.2, sc, rot=8, alpha=al)
        f.alpha_composite(vignette(W, H, 0.45))
    else:
        tl = t - 1.8
        Cam(f, blurred('v01_cave_plaid', 10, 0.75), 0.3, 0.6, 1.4).draw_bg()
        P.add_glow(f, (255, 190, 120), W * 0.6, H * 0.6, 800, 0.3)
        bb = R.bbox('v07_spitz_teary')
        sniff = 1 + 0.015 * math.sin(tl * 9)
        blit(f, 'v07_spitz_teary', W * 0.42, H * 1.02, H * 0.92 / (bb[3] - bb[1]), anchor=R.banchor('v07_spitz_teary', 0.5, 1.0),
             sy=sniff)
        sc, al = pop(tl, 0.15, 9)
        P.bubble(f, W * 0.74, H * 0.26, 90, al, sc, lambda im, d, cx, cy, r: P.heart(d, cx, cy + 4, r * 0.62),
                 tail=(W * 0.55, H * 0.42))
        f.alpha_composite(vignette(W, H, 0.4))


# 6. Общий план, как в игре: Ксюша у пледа, Василиса рядом, шпиц слева; свет теплеет
@shot(21.0, 4.0)
def s06_final(f, t):
    cam = Cam(f, 'v08_cave_final', 0.5, 0.5, lerp(1.12, 1.0, ease_io(seg(t, 0, 2.6))))
    cam.draw_bg()
    warm = ease_io(seg(t, 0.2, 2.8))
    tint(f, (40, 70, 140), 0.25 * (1 - warm))
    px, py = cam.pt(*PLAID8)
    P.add_glow(f, (255, 180, 100), px, py, 700 * cam.s, 0.35 * warm)
    twinkles(f, [cam.pt(700 + 300 * hashf(i), 560 + 200 * hashf(i * 5)) for i in range(5)], t, 12, seed=4)
    f.alpha_composite(vignette(W, H, 0.3 * (1 - warm)))
    tint(f, (0, 0, 0), seg(t, 3.6, 4.0))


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
            print(f'[thaw] кадр {n}', flush=True)
    proc.stdin.close()
    proc.wait()
    if proc.returncode:
        raise RuntimeError(f'ffmpeg chunk {idx} failed')
    return path


# ------------------------------------------------------------------ звук
def purr(buf, t0, dur, gain=0.08):
    """Мурлыканье: низкий шум, пульсирующий ~24 раза в секунду, с вдохом-выдохом."""
    i0, n = int(t0 * SR), int(dur * SR)
    rng = np.random.default_rng(int(t0 * 10))
    x = rng.standard_normal(n).astype(np.float32)
    acc = 0.0
    out = np.empty(n, np.float32)
    for i in range(n):
        acc += 0.03 * (x[i] - acc)
        out[i] = acc
    tt = np.arange(n) / SR
    am = (0.5 + 0.5 * np.sin(2 * math.pi * 24 * tt)) * (0.6 + 0.4 * np.sin(2 * math.pi * 0.7 * tt))
    env = np.minimum(1, tt / 0.2) * np.clip((dur - tt) / 0.4, 0, 1)
    seg_ = out * am * env
    seg_ /= max(1e-6, np.abs(seg_).max())
    end = min(len(buf), i0 + n)
    buf[i0:end] += seg_[:end - i0] * gain


def build_audio(path: Path):
    n = int(DUR * SR)
    music = np.zeros(n, np.float32)
    fx = np.zeros(n, np.float32)
    mb, bell = R.music_box, R.bell
    # 0–4: ветер, тишина
    R.wind(fx, 0.0, 6.0, 0.05)
    # 4–13: тихая тема Василисы (ля минор), медленно
    theme = (69, 72, 76, 74, 72, 71, 69, None, 67, 69, 71, 72, 71, 69, 68, None, 69, 72, 76, 77, 76, 74, 72, 71)
    for i, m_ in enumerate(theme):
        tb = 4.2 + i * 0.6
        if tb > 13.0:
            break
        if m_:
            mb(music, tb, m_, 0.08, tau=0.9)
        if i % 4 == 0:
            mb(music, tb, (45, 41, 43, 40, 45, 41)[(i // 4) % 6], 0.09, tau=1.6)
    # слеза: «кап»
    bell(fx, 9.0 + T_LAND, 98, 0.1)
    bell(fx, 9.0 + T_LAND + 0.02, 103, 0.05)
    # 13–18: капель, шкатулка теплеет (до мажор)
    for j in range(16):
        bell(fx, 13.6 + j * 0.27 + hashf(j) * 0.12, 96 + (j * 7) % 10, 0.025)
    for i, m_ in enumerate((60, 64, 67, 72, 71, 67, 64, 67, 69, 72, 76, 72)):
        mb(music, 13.3 + i * 0.4, m_, 0.08, tau=1.0)
    for i, m_ in enumerate((48, 53, 55)):
        mb(music, 13.3 + i * 1.6, m_, 0.1, tau=2.0)
    R.noise_burst(fx, 17.1, 0.6, 0.03, lp=0.05)                     # вдох
    # 18–21: «мур», колокольчик сердечка
    purr(fx, 18.8, 2.4, 0.1)
    bell(fx, 18.35, 91, 0.05)
    bell(fx, 19.95, 103, 0.05)
    # 21–25: тёплый аккорд
    for m_, g in ((48, 0.1), (55, 0.09), (60, 0.09), (64, 0.08), (67, 0.07), (72, 0.06)):
        mb(music, 21.2, m_, g, tau=2.8)
    music = R.reverb(music)
    mix = music * 0.9 + fx
    tt = np.arange(n) / SR
    mix *= np.minimum(1, tt / 0.3) * np.clip((DUR - tt) / 0.8, 0, 1)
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
        outdir = Path(tempfile.gettempdir()) / 'thaw_stills'
        outdir.mkdir(exist_ok=True)
        for s in args.stills.split(','):
            p = outdir / f'still_{float(s):05.2f}.png'
            render(float(s)).save(p)
            print(p)
        return
    total = int(DUR * FPS)
    work = Path(tempfile.mkdtemp(prefix='thaw_'))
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
    print(f'[thaw] готово: {out} ({out.stat().st_size / 1e6:.1f} МБ)')


if __name__ == '__main__':
    main()
