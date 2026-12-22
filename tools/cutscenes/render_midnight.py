#!/usr/bin/env python3
"""Ролик «Полночь» (midnight.mp4): живой комикс из картинок docs/cutscenes/midnight/.

Раскадровка — docs/cutscenes/CUTSCENES.md §10, картинки — MIDNIGHT_CHATGPT.md. Искры, тик-так, волны «БОМ!», снег,
зажигание окон, салют и звук делаются здесь; общие функции — render_intro и render_pryanya.

Последний кадр — фон игры bg_square_midnight_t23 (панорама 4320×1080) ровно в том окне, которое игра покажет после
ролика: Ксюша появляется у башни в (2365, 891), камера следует за ней → видна полоса x 1165–3085.

    python3 tools/cutscenes/render_midnight.py               # → public/assets/video/midnight.mp4
    python3 tools/cutscenes/render_midnight.py --stills 1,5,9 # кадры PNG в /tmp/midnight_stills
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
from render_intro import (Cam, blit, clamp, lerp, seg, ease_io, ease_out, ease_in, hashf,  # noqa: E402
                          put_img, sfx_word, pop, tint, vignette)

ROOT = R.ROOT
R.SRC = ROOT / 'docs/cutscenes/midnight'
OUT = ROOT / 'public/assets/video/midnight.mp4'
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


# ------------------------------------------------------------------ картинки и разметка (пиксели исходников)
PANO = 'bg_mid'
R._IMGS[PANO] = Image.open(ROOT / 'public/assets/img/backgrounds/bg_square_midnight_t23.webp').convert('RGBA')
GAME_CX = 2125                 # панорама: центр окна игры после ролика (scrollX 1165 + 960)
TREE_X = 2010                  # панорама: ёлка
CLOCK_X = 3250                 # панорама: циферблат на фасаде Часовни

# m02: три детали; (рамка, якорь в пикселях m02)
PARTS = {
    'spring': ((78, 104, 621, 648), (350, 648)),        # якорь — низ пружины
    'gear': ((786, 92, 1340, 643), (1063, 368)),        # центр шестерёнки
    'hands': ((1501, 77, 2063, 606), (1537, 540)),      # общий штифт стрелок
}
# m01: гнёзда, куда встают детали, и размер детали там (ширина в пикселях m01)
SOCKET = {'spring': ((517, 668), 190), 'gear': ((840, 560), 235), 'hands': ((1160, 557), 250)}
ORDER = ('spring', 'gear', 'hands')
KSY_HANDS = (1290, 520)        # m03: точка ладоней
# m06: стрелки по отдельности, оси вращения (центры колец)
HANDS6 = {'hour': ((392, 0, 617, 1006), (504, 901)), 'minute': ((918, 0, 1120, 1006), (1018, 901))}
DIAL_C, DIAL_R = (768, 509), 365   # m05: центр и радиус циферблата
TREE7 = (780, 560)             # m07/m08: ёлка — отсюда разбегается свет
KEY4 = (750, 395)              # m04: «бабочка» ключа


def _crops():
    m02 = R.src('m02_parts')
    for name, (box, anc) in PARTS.items():
        R._IMGS[f'__part_{name}'] = m02.crop(box)
    m06 = R.src('m06_clock_hands')
    for name, (box, anc) in HANDS6.items():
        R._IMGS[f'__hand_{name}'] = m06.crop(box)


_crops()


def part_anchor(name):
    (x0, y0, x1, y1), (ax, ay) = PARTS[name]
    return ((ax - x0) / (x1 - x0), (ay - y0) / (y1 - y0))


def hand_anchor(name):
    (x0, y0, x1, y1), (ax, ay) = HANDS6[name]
    return ((ax - x0) / (x1 - x0), (ay - y0) / (y1 - y0))


@lru_cache(maxsize=None)
def blurred(name: str, radius: int, dim: float) -> str:
    im = R.src(name).filter(ImageFilter.GaussianBlur(radius))
    a = np.array(im).astype(np.float32)
    a[..., :3] *= dim
    key = f'__blur_{name}_{radius}_{dim}'
    R._IMGS[key] = Image.fromarray(a.clip(0, 255).astype(np.uint8))
    return key


@lru_cache(maxsize=None)
def light_order() -> np.ndarray:
    """m07→m08: когда зажигается каждый пиксель (0…1). От ёлки к окраинам, окна — каждое со своей задержкой."""
    h, w = 1024, 1536
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    d = np.hypot((xx - TREE7[0]) * 0.8, (yy - TREE7[1]) * 1.4)
    d /= d.max()
    cell = (np.floor(xx / 28) * 131 + np.floor(yy / 28) * 71) % 97 / 97.0      # «окно» — клетка 28×28
    return np.clip(d * 0.8 + cell * 0.2, 0, 1)


def town_lit(k: float) -> Image.Image:
    """Город из окна при доле зажжённых k (0…1+)."""
    a = np.array(R.src('m07_town_window')).astype(np.float32)
    b = np.array(R.src('m08_town_window_lit')).astype(np.float32)
    m = np.clip((k * 1.15 - light_order()) / 0.06, 0, 1)[..., None]
    return Image.fromarray((a + (b - a) * m).clip(0, 255).astype(np.uint8))


def snow_time(t, t0):
    """Снег висел в воздухе и трогается в t0: время снега стоит, потом разгоняется до обычного хода."""
    k = max(0.0, t - t0)
    return 3.0 + (k * k / 2 if k < 1 else k - 0.5)


def ring_wave(f, x, y, age, r_max=1100, width=26, color=(255, 236, 190), amount=1.0):
    """Волна удара: расходящееся светлое кольцо."""
    if not 0 <= age <= 1.0 or amount <= 0:
        return
    r = r_max * ease_out(age)
    layer = Image.new('RGBA', f.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    al = int(150 * (1 - age) * amount)
    d.ellipse((x - r, y - r, x + r, y + r), outline=(*color, al), width=int(width * (1 - age * 0.6)) + 2)
    f.alpha_composite(layer.filter(ImageFilter.GaussianBlur(5)))


FW_COLORS = ((255, 214, 110), (255, 110, 120), (140, 220, 255), (190, 255, 160), (255, 160, 230))


def firework(layer, d, x, y, age, color, r=230, n=56, seed=0):
    """Салют в (x, y) экрана: ракета (age < 0) и разлёт искр с хвостами и падением."""
    if age < -0.7 or age > 1.9:
        return
    if age < 0:
        k = (age + 0.7) / 0.7
        lx = x + (hashf(seed) - 0.5) * 120
        px, py = lerp(lx, x, ease_out(k)), lerp(y + 520, y, ease_out(k))
        qx, qy = lerp(lx, x, ease_out(max(0, k - 0.12))), lerp(y + 520, y, ease_out(max(0, k - 0.12)))
        d.line((qx, qy, px, py), fill=(255, 230, 190, 200), width=4)
        d.ellipse((px - 5, py - 5, px + 5, py + 5), fill=(255, 250, 230, 255))
        return
    fade = 1 - seg(age, 0.5, 1.9)
    for i in range(n):
        a = 2 * math.pi * i / n + hashf(seed * 7 + i) * 0.2
        sp = r * ((0.75 + 0.35 * hashf(seed * 3 + i)) if i % 2 else (0.35 + 0.3 * hashf(seed * 5 + i)))
        def at(tt):
            e = ease_out(min(1.0, tt / 1.1))
            return x + math.cos(a) * sp * e, y + math.sin(a) * sp * e + 70 * tt * tt
        c = color if i % 3 else (255, 250, 235)
        al = 255 * fade * (0.55 + 0.45 * (math.sin(age * 30 + i * 1.7) > -0.4))
        for j in range(5):                       # хвост: гаснущие точки по пройденному пути
            px, py = at(max(0.0, age - j * 0.035))
            rr = 5.5 * (1 - 0.35 * age / 1.9) * (1 - j * 0.17)
            d.ellipse((px - rr, py - rr, px + rr, py + rr), fill=(*c, int(al * (1 - j * 0.2))))


def fireworks(f, cam, t, shots, glow=True):
    """shots: (время взрыва, x, y панорамы, цвет, радиус)."""
    layer = Image.new('RGBA', f.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for i, (tb, u, v, ci, r) in enumerate(shots):
        x, y = cam.pt(u, v)
        age = t - tb
        firework(layer, d, x, y, age, FW_COLORS[ci], r * 1.35 * cam.s, seed=i + 1)
        if glow and 0 <= age < 0.6:
            P.add_glow(f, FW_COLORS[ci], x, y, 360 * cam.s, 0.55 * (1 - age / 0.6))
    f.alpha_composite(layer.filter(ImageFilter.GaussianBlur(7)))
    f.alpha_composite(layer.filter(ImageFilter.GaussianBlur(1.2)))
    f.alpha_composite(layer)


# ------------------------------------------------------------------ кадры
# 1. Механизм крупно: Ксюша вставляет пружину, шестерёнку и стрелки — щёлк, щёлк, щёлк
INSERT_AT = (0.5, 2.3, 4.1)    # начало вставки каждой детали; щелчок — через 0.85 с
M01_ZOOM = 1.3


def m01_center(name):
    (sx, sy), _ = SOCKET[name]
    s = 1.25 * M01_ZOOM
    return (sx - 160 / s) / 1536, (sy - 20 / s) / 1024


def part_scale(cam, name):
    (x0, _, x1, _), _ = PARTS[name]
    return cam.s * SOCKET[name][1] / (x1 - x0)


@shot(0.0, 6.0)
def s01_parts(f, t):
    # куда смотрит камера: перелёт от гнезда к гнезду
    i = sum(t >= a - 0.6 for a in INSERT_AT[1:])
    k = ease_io(seg(t, INSERT_AT[i] - 0.6, INSERT_AT[i] + 0.05)) if i else 1.0
    c0, c1 = m01_center(ORDER[max(0, i - 1)]), m01_center(ORDER[i])
    pull = ease_io(seg(t, 5.2, 6.0))
    cx, cy = lerp(c0[0], c1[0], k), lerp(c0[1], c1[1], k)
    cam = Cam(f, 'm01_mechanism', lerp(cx, 0.55, pull), lerp(cy, 0.5, pull), lerp(M01_ZOOM, 1.12, pull))
    cam.draw_bg()
    # уже вставленные детали
    for j, name in enumerate(ORDER):
        click = INSERT_AT[j] + 0.85
        if t >= click:
            bump = 1 + 0.12 * math.sin(math.pi * seg(t, click, click + 0.2))
            blit(f, f'__part_{name}', *cam.pt(*SOCKET[name][0]), part_scale(cam, name) * bump, anchor=part_anchor(name))
    # Ксюша: ладони у текущего гнезда, на щелчке — толчок вперёд
    p0, p1 = cam.pt(*SOCKET[ORDER[max(0, i - 1)]][0]), cam.pt(*SOCKET[ORDER[i]][0])
    hx, hy = lerp(p0[0], p1[0], k) - 190, lerp(p0[1], p1[1], k)
    a = INSERT_AT[i]
    push = math.sin(math.pi * seg(t, a + 0.3, a + 1.0)) * 45
    leave = ease_in(seg(t, 5.0, 5.6))
    ksy_x = hx + push - leave * 900
    ksy_y = clamp(hy, 470, 600) + math.sin(t * 2.2) * 4
    # деталь в руках → летит в гнездо
    name = ORDER[i]
    if t < a + 0.85 and t > a - 0.3:
        tk = ease_in(seg(t, a + 0.35, a + 0.85))
        sx_, sy_ = cam.pt(*SOCKET[name][0])
        px, py = lerp(ksy_x + 40, sx_, tk), lerp(ksy_y + 10, sy_, tk)
        al = seg(t, a - 0.3, a)
        blit(f, f'__part_{name}', px, py, part_scale(cam, name), anchor=part_anchor(name), alpha=al,
             rot=(1 - tk) * -12)
    blit(f, 'm03_ksyusha_insert', ksy_x, ksy_y, 1.08, anchor=(KSY_HANDS[0] / 1536, KSY_HANDS[1] / 1024),
         alpha=1 - seg(t, 5.4, 5.7))
    # щелчки
    for j, aj in enumerate(INSERT_AT):
        click = aj + 0.85
        sx_, sy_ = cam.pt(*SOCKET[ORDER[j]][0])
        ph = seg(t, click, click + 0.45)
        if 0 < ph < 1:
            P.sparkle(f, sx_ + 20, sy_ - 70, 70 * math.sin(math.pi * ph), math.sin(math.pi * ph))
            P.sparkle(f, sx_ - 70, sy_ + 10, 40 * math.sin(math.pi * ph), math.sin(math.pi * ph))
        sc, al = pop(t, click, 0.9)
        put_img(f, sfx_word('щёлк!', 70), sx_ + 120, sy_ - 170, sc, rot=(-8, 6, -4)[j], alpha=al)
    f.alpha_composite(vignette(W, H, 0.45))


# 2. Заводной ключ: шпиц и Василиса налегают — раз… два… три! Шестерни оживают
PUSH_AT = (6.5, 7.6, 8.7)


def gear_spin(t):
    """Угол шестерён фона: стоят, на «три!» срываются и крутятся."""
    k = max(0.0, t - (PUSH_AT[2] - 6.0) - 0.15)
    return k * k * 60 if k < 1 else 60 + (k - 1) * 120


@shot(6.0, 5.0)
def s02_key(f, t):
    Cam(f, blurred('m01_mechanism', 8, 0.55), 0.55, 0.42, 1.1).draw_bg()
    ang = gear_spin(t)
    for gx, gy, gs, dirn in ((260, 240, 0.9, 1), (1650, 300, 1.1, -1), (1500, 900, 0.7, 1), (420, 930, 0.6, -1)):
        blit(f, blurred('__part_gear', 3, 0.6), gx, gy, gs, rot=ang * dirn * (1.2 if gs < 0.8 else 1), alpha=0.85)
    f.alpha_composite(vignette(W, H, 0.5))
    # усилие: каждое «раз-два-три» — рывок и отдача; на «три» ключ проворачивается
    strain = sum(math.sin(math.pi * seg(t, a - 6.0, a - 6.0 + 0.55)) for a in PUSH_AT)
    turned = seg(t, PUSH_AT[2] - 6.0 + 0.1, PUSH_AT[2] - 6.0 + 0.5)
    bb = R.bbox('m04_wind_key')
    s = 1500 / (bb[2] - bb[0]) * lerp(0.92, 1.0, ease_out(seg(t, 0, 1.0)))
    cx, cy = W / 2, H / 2 + 40 + strain * 10
    blit(f, 'm04_wind_key', cx + math.sin(t * 40) * strain * 3, cy, s, anchor=(0.5, 0.5),
         sx=1 + strain * 0.025, sy=1 - strain * 0.02, rot=math.sin(math.pi * turned) * 4)
    kx, ky = cx + (KEY4[0] - 768) * s, cy + (KEY4[1] - 512) * s
    # дуги поворота ключа
    if 0 < turned:
        layer = Image.new('RGBA', f.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(layer)
        al = int(230 * (1 - seg(t, PUSH_AT[2] - 6.0 + 0.6, PUSH_AT[2] - 6.0 + 1.3)))
        for j, rr in enumerate((330, 380, 430)):
            st = -160 + 40 * j
            d.arc((kx - rr, ky - rr, kx + rr, ky + rr), st, st + 110 * ease_out(turned), fill=(255, 240, 200, al), width=9)
        f.alpha_composite(layer)
    for j, (word, a) in enumerate(zip(('раз…', 'два…', 'ТРИ!'), PUSH_AT)):
        sc, al = pop(t, a - 6.0, 0.95 if j < 2 else 1.6)
        put_img(f, sfx_word(word, 84 if j < 2 else 140), (420, 1500, W / 2)[j], (230, 230, 150)[j], sc,
                rot=(-8, 8, -4)[j], alpha=al)
    # тик-так набирает ход
    t0 = PUSH_AT[2] - 6.0 + 0.6
    if t > t0:
        n = int((t - t0) / 0.42)
        for m in range(max(0, n - 2), n + 1):
            at = t0 + m * 0.42
            sc, al = pop(t, at, 0.5)
            word = 'тик' if m % 2 == 0 else 'так'
            put_img(f, sfx_word(word, 60), (300 if m % 2 == 0 else W - 300), 900 - (m % 3) * 40, sc,
                    rot=(-10 if m % 2 == 0 else 10), alpha=al)
    if 0 < turned < 1:
        P.add_glow(f, (255, 220, 150), kx, ky, 520, 0.4 * math.sin(math.pi * turned))


# 3. Циферблат: стрелки прыгают к XII… тишина… БОМ!
BOM1 = 2.25                    # от начала кадра


def hands_angles(t):
    """Минутная — с 11:55 (−30°) рывками к XII; часовая — вслед. Последний рывок с отскоком."""
    steps = 5
    jumps = [0.25 + j * 0.3 for j in range(steps)]
    minute = -30.0
    for j, a in enumerate(jumps):
        k = seg(t, a, a + 0.12)
        over = math.sin(math.pi * seg(t, a + 0.12, a + 0.3)) * (2.0 if j == steps - 1 else 1.0)
        minute += 6 * k + (over if k >= 1 and t < a + 0.3 else 0)
    return minute / 12, minute


@shot(11.0, 4.0)
def s03_dial(f, t):
    hit = t - BOM1
    shake = (math.sin(t * 60) * 4 * max(0, 1 - hit / 0.5), math.cos(t * 53) * 3 * max(0, 1 - hit / 0.5)) if hit > 0 else (0, 0)
    cam = Cam(f, 'm05_clock_face', DIAL_C[0] / 1536, DIAL_C[1] / 1024, lerp(1.05, 1.18, ease_io(seg(t, 0, BOM1))), shake=shake)
    cam.draw_bg()
    cx, cy = cam.pt(*DIAL_C)
    hour, minute = hands_angles(t)
    hs = cam.s * 0.375
    blit(f, '__hand_hour', cx, cy, hs, rot=hour, anchor=hand_anchor('hour'))
    blit(f, '__hand_minute', cx, cy, hs, rot=minute, anchor=hand_anchor('minute'))
    # тишина перед ударом: чуть темнеет
    tint(f, (20, 8, 20), 0.25 * math.sin(math.pi * seg(t, 1.7, BOM1)))
    if hit > 0:
        P.add_glow(f, (255, 230, 160), cx, cy, 900, 0.7 * (1 - seg(hit, 0, 1.2)))
        ring_wave(f, cx, cy, hit / 1.1, r_max=1300, width=40)
        ring_wave(f, cx, cy, (hit - 0.18) / 1.1, r_max=1300, width=20, amount=0.7)
        sc, al = pop(t, BOM1, 1.75)
        put_img(f, sfx_word('БОМ!', 220, fill=(255, 236, 160)), cx + 20, cy - 20, sc * (1 + 0.04 * math.sin(hit * 30) * max(0, 1 - hit)),
                rot=-6, alpha=al)
        tint(f, (255, 245, 225), 0.18 * (1 - seg(hit, 0, 0.5)))
    for j in range(5):
        a = 0.25 + j * 0.3
        sc, al = pop(t, a, 0.35)
        if al:
            put_img(f, sfx_word('тик' if j % 2 == 0 else 'так', 52), (380 if j % 2 == 0 else W - 380), 220, sc, alpha=al)
    f.alpha_composite(vignette(W, H, 0.4))


# 4. Из окна башни: снег трогается, окна загораются от ёлки к окраинам; ещё два «БОМ!»
BOMS4 = (0.3, 2.6)


@shot(15.0, 6.0)
def s04_town(f, t):
    k = seg(t, 0.6, 4.6)
    key = '__town'
    R._IMGS[key] = town_lit(ease_io(k))
    cam = Cam(f, 'm07_town_window', 0.5, 0.5, lerp(1.0, 1.08, ease_io(seg(t, 0, 6))))
    # town_lit меняется каждый кадр — рисуем мимо кэша масштабов
    im = R._IMGS[key].resize((round(1536 * cam.s), round(1024 * cam.s)), Image.Resampling.BICUBIC)
    x0, y0 = cam.pt(0, 0)
    f.alpha_composite(im.convert('RGBA'), (round(x0), round(y0)))
    tx, ty = cam.pt(*TREE7)
    P.add_glow(f, (255, 210, 130), tx, ty, 260 * (0.3 + k), 0.45 * ease_out(seg(t, 0.6, 1.4)))
    # снег за окном: висел — и пошёл
    layer = Image.new('RGBA', f.size, (0, 0, 0, 0))
    P.falling_snow(layer, snow_time(t, 0.5), 90, alpha=0.9)
    win = Image.new('L', f.size, 0)
    wx0, wy0 = cam.pt(150, 110)
    wx1, wy1 = cam.pt(1386, 860)
    ImageDraw.Draw(win).rectangle((wx0, wy0, wx1, wy1), fill=255)
    layer.putalpha(Image.fromarray(np.minimum(np.array(layer.getchannel('A')), np.array(win))))
    f.alpha_composite(layer)
    for j, a in enumerate(BOMS4):
        ring_wave(f, W / 2, H * 0.35, (t - a) / 1.3, r_max=1400, width=22, amount=0.6)
        sc, al = pop(t, a, 1.5)
        put_img(f, sfx_word('БОМ!', 150, fill=(255, 236, 160)), (W * 0.36, W * 0.64)[j], H * 0.2, sc,
                rot=(-7, 7)[j], alpha=al)
    sc, al = pop(t, 3.4, 2.4)
    put_img(f, sfx_word('дзинь-дзинь', 64), W * 0.5, H * 0.86, sc, rot=-3, alpha=al)
    f.alpha_composite(vignette(W, H, 0.35))


# 5. Подруги бегут к Ксюше; Ксюша смеётся со шпицем на руках
@shot(21.0, 6.0)
def s05_friends(f, t):
    if t < 3.0:
        Cam(f, blurred(PANO, 10, 0.7), TREE_X / 4320, 0.55, 1.6).draw_bg()
        k = ease_in(seg(t, 0, 3.0))
        bb = R.bbox('m09_friends_run')
        s = lerp(0.55, 1.25, k) * 1700 / (bb[2] - bb[0])
        bob = abs(math.sin(t * 9)) * 26
        blit(f, 'm09_friends_run', W / 2, H * 0.98 - bob + k * 160, s, anchor=R.banchor('m09_friends_run', 0.5, 1.0),
             rot=math.sin(t * 9) * 1.5)
        P.falling_snow(f, t + 21, 70, alpha=0.7)
        sc, al = pop(t, 0.4, 2.4)
        put_img(f, sfx_word('топ-топ-топ', 70), W * 0.34, H * 0.2, sc, rot=-8, alpha=al)
    else:
        tl = t - 3.0
        Cam(f, blurred(PANO, 10, 0.7), (TREE_X + 300) / 4320, 0.5, 1.5).draw_bg()
        P.add_glow(f, (255, 210, 140), W * 0.5, H * 0.35, 900, 0.5)
        bb = R.bbox('m10_ksyusha_laugh')
        z = lerp(1.0, 1.06, seg(tl, 0, 3))
        laugh = abs(math.sin(tl * 7)) * 14
        blit(f, 'm10_ksyusha_laugh', W / 2, H + 40 - laugh, (H * 1.0) / (bb[3] - bb[1]) * z,
             anchor=R.banchor('m10_ksyusha_laugh', 0.5, 1.0), rot=math.sin(tl * 3.5) * 2)
        layer = Image.new('RGBA', f.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(layer)
        for j in range(7):
            ph = (tl * 0.45 + j / 7) % 1
            x = W * (0.12 + 0.76 * hashf(j * 5.1)) + math.sin(tl * 2 + j) * 30
            y = H * (0.9 - 0.8 * ph)
            P.heart(d, x, y, 22 + 10 * hashf(j), fill=(226, 60, 80, int(230 * math.sin(math.pi * ph))))
        f.alpha_composite(layer)
        for j in range(4):
            ph = (tl * 0.7 + j / 4) % 1
            P.sparkle(f, W * (0.25 + 0.17 * j), H * (0.25 + 0.1 * (j % 2)), 26 * math.sin(math.pi * ph), math.sin(math.pi * ph))
        sc, al = pop(tl, 0.2, 2.6)
        put_img(f, sfx_word('ха-ха!', 96), W * 0.74, H * 0.2, sc, rot=8, alpha=al)
        sc, al = pop(tl, 0.8, 2.0)
        put_img(f, sfx_word('тяв!', 70), W * 0.28, H * 0.3, sc, rot=-8, alpha=al)
    f.alpha_composite(vignette(W, H, 0.35))


# 6–7. Салют над ёлкой: камера плывёт по панораме от часов Часовни к ёлке и встаёт на кадр игры
SALUTE = ((0.4, 2300, 230, 0, 260), (0.9, 3350, 170, 1, 220), (1.6, 2850, 250, 2, 240), (2.3, 1650, 200, 3, 250),
          (2.9, 2500, 150, 4, 280), (3.5, 2050, 260, 0, 300), (4.1, 1450, 170, 1, 230), (4.6, 2700, 180, 2, 250),
          (5.2, 2150, 120, 3, 320), (5.8, 1750, 230, 4, 260), (6.4, 2450, 220, 0, 270), (7.1, 2000, 180, 2, 300),
          (8.0, 2600, 240, 1, 240), (9.0, 1600, 210, 4, 250), (10.2, 2200, 160, 0, 220), (2.6, 3050, 190, 0, 230), (4.8, 1900, 130, 4, 260),
          (6.7, 1700, 150, 1, 280), (7.6, 2350, 130, 3, 300), (7.75, 1550, 240, 0, 240), (8.6, 2050, 140, 4, 320),
          (9.5, 2500, 170, 2, 290), (9.65, 1800, 160, 3, 260), (10.8, 1650, 180, 1, 240))


@shot(27.0, 13.0)
def s06_salute(f, t):
    k = ease_io(seg(t, 0, 7.0))
    cx = lerp(CLOCK_X, GAME_CX, k)
    zoom = lerp(1.18, 1.0, k)
    cy = lerp(0.42, 0.5, k)
    cam = Cam(f, PANO, cx / 4320, cy, zoom)
    cam.draw_bg()
    tw = 0.5 + 0.5 * math.sin(t * 2.4)
    tx, ty = cam.pt(TREE_X, 60)
    P.add_glow(f, (255, 214, 120), tx, ty, 150 * cam.s, 0.35 + 0.2 * tw)
    # вспышка каждого залпа подкрашивает небо, крыши и снег
    for tb, u, v, ci, r in SALUTE:
        if 0 <= t - tb < 0.8:
            x, y = cam.pt(u, v)
            P.add_glow(f, FW_COLORS[ci], x, y + 260, 1100 * cam.s, 0.34 * (1 - (t - tb) / 0.8) ** 1.5)
    fireworks(f, cam, t, SALUTE)
    for tb, u, v, ci, r in SALUTE[:9]:
        sc, al = pop(t, tb, 0.8)
        if al and tb in (0.4, 1.6, 3.5, 5.2):
            x, y = cam.pt(u, v)
            put_img(f, sfx_word('БУМ!', 90, fill=FW_COLORS[ci]), x + 160, y + 120, sc * 0.9, rot=8, alpha=al)
    P.falling_snow(f, t + 27, 60, alpha=0.6)
    f.alpha_composite(vignette(W, H, 0.25 * (1 - seg(t, 7, 8))))
    tint(f, (0, 0, 0), ease_io(seg(t, 12.2, 12.95)))


# ------------------------------------------------------------------ звук
def big_bom(buf, t0, gain=0.5):
    """Удар больших часов: низкий колокол, гул и толчок."""
    R.bell(buf, t0, 45, gain * 0.9)
    R.bell(buf, t0 + 0.01, 57, gain * 0.5)
    R.bell(buf, t0 + 0.02, 64, gain * 0.25)
    P.thump(buf, t0, gain * 0.9, 55.0)


# музыка игры: (трек, с какой секунды трека, начало, конец, громкость, нарастание, затухание)
# Часовня медленно стихает к последней секунде года; после первого удара из тишины вырастает финальная тема
SCORE = [('mus_chapel', 0.0, 0.0, 12.9, 0.85, 1.0, 4.0), ('mus_finale', 17.6, 14.5, DUR, 1.05, 5.0, 1.8)]
LEVEL = [(0, 1.0), (DUR, 1.0)]
ICE = None
SAMPLES = [('voice_spitz', 24.4, 0.6, 1.0), ('voice_spitz', 24.7, 0.6, 1.06), ('voice_grunt', 6.4, 0.2, 1.4)]   # (звук, момент, громкость, скорость)


def build_audio(path: Path):
    n = int(DUR * SR)
    music = np.zeros(n, np.float32)
    fx = np.zeros(n, np.float32)
    mb, bell, burst = C.in_key(R.music_box, 'mus_finale'), C.in_key(R.bell, 'mus_finale'), R.noise_burst
    # 0–6: тихая настороженная тема, три «щёлк» в ритм
    for i, m_ in enumerate((64, 67, 71, 67, 64, 67, 72, 71, 69, 67, 64, 62, 64, 67, 71, 74)):
        mb(music, 0.15 + i * 0.36, m_, 0.08, tau=0.45)
        if i % 4 == 0:
            mb(music, 0.15 + i * 0.36, 40 + (0, 3, 5, 7)[(i // 4) % 4], 0.1, tau=0.9)
    for a in INSERT_AT:
        burst(fx, a + 0.85, 0.035, 0.2, lp=0.7)
        bell(fx, a + 0.86, 96, 0.05)
        P.whistle(fx, a + 0.35, 0.45, 500, 900, 0.015)
    # 6–11: натуга «раз-два-три», скрип ключа, тик-так набирает ход
    for j, a in enumerate(PUSH_AT):
        burst(fx, a, 0.3, 0.08, lp=0.1)
        P.whistle(fx, a + 0.05, 0.35, 260 + j * 30, 200 + j * 30, 0.035)
    P.thump(fx, PUSH_AT[2] + 0.15, 0.4, 70.0)
    burst(fx, PUSH_AT[2] + 0.12, 0.25, 0.12, lp=0.25)
    t0 = PUSH_AT[2] + 0.6
    m = 0
    while t0 + m * 0.42 < 11.0:
        burst(fx, t0 + m * 0.42, 0.02, 0.14 if m % 2 == 0 else 0.1, lp=0.9 if m % 2 == 0 else 0.5)
        m += 1
    # 11–15: рывки стрелок, тишина, БОМ
    for j in range(5):
        burst(fx, 11.25 + j * 0.3, 0.02, 0.16, lp=0.9 if j % 2 == 0 else 0.5)
    big_bom(fx, 11.0 + BOM1, 0.55)
    # 15–21: ещё два БОМ, колокольчики, окна загораются
    for a in BOMS4:
        big_bom(fx, 15.0 + a, 0.45)
    for j in range(14):
        bell(fx, 15.8 + j * 0.27 + hashf(j) * 0.1, 91 + (j * 5) % 12, 0.03)
    for j, m_ in enumerate((60, 64, 67, 72)):
        mb(music, 18.4 + j * 0.25, m_, 0.08, tau=1.4)
    # 21–34: праздничная тема (до мажор), колокольчики
    theme = (67, 72, 72, 74, 72, 71, 69, 69, 69, 74, 74, 76, 74, 72, 71, 67, 67, 76, 76, 77, 76, 74, 72, 69, 67, 67, 69, 74, 71, 72, None, None)
    bass = (48, 53, 50, 43, 48, 53, 43, 48)
    for i, m_ in enumerate(theme * 2):
        tb = 21.0 + i * 0.3
        if tb > 36.0:
            break
        if m_:
            mb(music, tb, m_, 0.1, tau=0.5)
            mb(music, tb, m_ - 12, 0.04, tau=0.4)
        if i % 4 == 0:
            mb(music, tb, bass[(i // 4) % len(bass)], 0.14, tau=1.0)
        if i % 2 == 1:
            P.jingle(fx, tb, 0.12, 0.012)
    for j in range(10):
        burst(fx, 21.2 + j * 0.27, 0.05, 0.05, lp=0.2)           # шаги по снегу
    # 27–40: салют — свист ракеты, хлопок, треск
    for i, (tb, u, v, ci, r) in enumerate(SALUTE):
        tb += 27.0
        P.whistle(fx, tb - 0.7, 0.65, 700 + 300 * hashf(i), 1500 + 400 * hashf(i + 1), 0.02)
        P.thump(fx, tb, 0.2, 60.0 + 20 * hashf(i))
        burst(fx, tb, 0.08, 0.12, lp=0.35)
        for c in range(6):
            burst(fx, tb + 0.35 + c * 0.13 + hashf(i * 9 + c) * 0.08, 0.015, 0.05, lp=0.9)
    # 34–40: бой часов затихает, тёплый аккорд
    for j, a in enumerate((34.2, 36.0, 37.8)):
        big_bom(fx, a, 0.22 * (0.7 ** j))
    for m_, g in ((48, 0.1), (55, 0.09), (60, 0.09), (64, 0.08), (67, 0.07), (72, 0.06)):
        mb(music, 36.2, m_, g, tau=2.6)
    music = R.reverb(music)
    for name, at_, gain, rate in SAMPLES:
        C.sample(fx, name, at_, gain, rate)
    C.mixdown(path, np.zeros(n, np.float32), fx, SCORE, level=LEVEL, ice=ICE, duck_by=0.25, fade_out=1.0)


# ------------------------------------------------------------------ режиссура
T_SKY, T_FACES, T_FINAL = 27.0, 30.0, 33.4      # страница салюта и общий план (салют и звук идут от T_SKY)


def watch_sky(img, t):
    """Друзья со спины смотрят на салют."""
    cam = Cam(img, PANO, 0.49, 0.2, 1.0)
    cam.draw_bg()
    for tb, u, v, ci, r in SALUTE:
        if 0 <= t - tb < 0.8:
            x, y = cam.pt(u, v)
            P.add_glow(img, FW_COLORS[ci], x, y + 160, 700 * cam.s, 0.3 * (1 - (t - tb) / 0.8) ** 1.5)
    fireworks(img, cam, t, SALUTE)
    P.falling_snow(img, t + 27, 50, alpha=0.6)
    bb = R.bbox('m11_friends_watch_sky')
    s = img.width * 1.0 / (bb[2] - bb[0])
    blit(img, 'm11_friends_watch_sky', img.width * 0.5, img.height + 6, s, anchor=R.banchor('m11_friends_watch_sky', 0.5, 1.0))
    img.alpha_composite(vignette(*img.size, 0.3))


def faces(img, t):
    """Лица подсвечены залпами."""
    Cam(img, blurred(PANO, 10, 0.6), 0.55, 0.3, 1.6).draw_bg()
    bb = R.bbox('m12_faces_firework')
    s = img.height * 0.86 / (bb[3] - bb[1]) * lerp(1.0, 1.03, ease_io(seg(t, 0, 3.4)))
    blit(img, 'm12_faces_firework', img.width * 0.5, img.height + 4, s, anchor=R.banchor('m12_faces_firework', 0.5, 1.0))
    for tb, u, v, ci, r in SALUTE:
        dt = t + T_FACES - T_SKY - tb
        if 0 <= dt < 0.9:
            P.add_glow(img, FW_COLORS[ci], img.width * (0.2 + 0.6 * hashf(tb)), 0, img.height * 0.8, 0.28 * (1 - dt / 0.9))
    img.alpha_composite(vignette(*img.size, 0.3))


SHOTS[:] = C.comic([
    (0.0, 'warm', [((60, 50, 900, 480), 0.0, C.view(s01_parts), 4.9),
                   ((60, 550, 900, 480), 6.0, C.view(s02_key), 4.6),
                   ((990, 50, 870, 980), 11.0, C.view(s03_dial), 3.6)]),
    (15.0, 'warm', [((60, 50, 1130, 980), 15.0, C.view(s04_town), 5.8),
                    ((1220, 50, 640, 480), 21.0, C.view(s05_friends, 0.5, 0.6), 2.5),
                    ((1220, 550, 640, 480), 23.6, C.view(lambda f, t: s05_friends(f, t + 3.0), 0.52), 99)]),
    (T_SKY, 'cold', [((60, 50, 1080, 980), T_SKY, C.native(watch_sky), 99),
                     ((1170, 50, 690, 980), T_FACES, C.native(faces), 99)]),
], (T_FINAL, lambda f, t: s06_salute(f, t + T_FINAL - T_SKY)), DUR)

FILM = C.Film('midnight', OUT, DUR, SHOTS, build_audio, settle=2.0,
              hits=((11 + BOM1, 0.4), (15 + BOMS4[0], 0.2), (15 + BOMS4[1], 0.2)),
              live={'m03_ksyusha_insert': (0.5, 0), 'm09_friends_run': (0.6, 0), 'm10_ksyusha_laugh': (0.9, 0),
                    'm12_faces_firework': (0.4, 1)})
render = FILM.render

if __name__ == '__main__':
    FILM.main()
