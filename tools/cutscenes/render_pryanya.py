#!/usr/bin/env python3
"""Ролик «Первый выезд Пряни» (pryanya_ride.mp4): живой комикс из картинок docs/cutscenes/pryanya_ride/.

Раскадровка — docs/cutscenes/CUTSCENES.md §4, картинки — PRYANYA_RIDE_CHATGPT.md. Скорость, снежная пыль, искры,
осколки, пузыри, звуковые слова и звук делаются здесь; общие функции — render_intro.

Сани на картинках 2, 5, 7 смотрят влево (штурвал слева) и едут влево — из кармана переулка к выезду на площадь,
как в игре. Отражений нет.

    python3 tools/cutscenes/render_pryanya.py               # → public/assets/video/pryanya_ride.mp4
    python3 tools/cutscenes/render_pryanya.py --stills 1,5,9 # кадры PNG в /tmp/pryanya_stills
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
from PIL import Image, ImageChops, ImageDraw, ImageFilter

sys.path.insert(0, str(Path(__file__).resolve().parent))
import render_intro as R                                    # noqa: E402
from render_intro import (Cam, blit, clamp, lerp, seg, ease_io, ease_out, ease_in, hashf,  # noqa: E402
                          put_img, sfx_word, panel, pop, shake, tint, vignette, page_bg)

ROOT = R.ROOT
R.SRC = ROOT / 'docs/cutscenes/pryanya_ride'
OUT = ROOT / 'public/assets/video/pryanya_ride.mp4'
W, H, FPS = R.W, R.H, R.FPS
OUT_W, OUT_H = R.OUT_W, R.OUT_H
DUR = 35.0
SR = R.SR

SHOTS: list = []


def shot(start: float, dur: float):
    def reg(fn):
        SHOTS.append((start, dur, fn))
        return fn
    return reg


# ------------------------------------------------------------------ разметка картинок (пиксели исходников)
POCKET = (1265, 668)                    # r01: низ саней в кармане у стенки справа
ARCH = (1030, 455)                      # r01: арка фабрики в глубине — оттуда выходят Кондитер и Пряня
BELL_SEED = (800, 650)                  # r04: точка внутри бубенчика (маска — связная область от неё)
BELL_CUT_Y = 561                        # r04: ниже — два звена цепочки и бубенчик; выше — кольцо ключа
BELL_TOP = (802, 536, 832, 561)         # r04: верх звена, продетого в кольцо ключа (качается вместе с бубенчиком)
BELL_PIVOT = (817, 546)                 # r04: где звено продето в кольцо ключа — ось качания
KEY_SHINE = (520, 560)                  # r04: ключ в ладони
HEART_AT = (330, 300)                   # r04: пустое место над ладонью — пузырь с сердечком
KEY_LOCK = (472, 760)                   # r06: ключ в замке
R06_BELL = (630, 925)                   # r06: бубенчик
VP = (1000, 525)                        # r09: точка схода дороги; фонарь — правее
GUESTS = ((29, 487), (524, 966), (1000, 1496))   # r08: три гостя (столбцы)
LAMPS = ((124, 549), (637, 1144))       # r10: фонарь целый / погнутый (столбцы)
FLY = (34, 120, 680, 790)               # r11: Пряня в полёте
DRIFT = (782, 100, 1476, 850)           # r11: сугроб с ножками
LEGS_HIP = (1090, 600)                  # r11: где ножки уходят в снег
FLY_FACE = (85, 140, 565, 475)          # r11: испуганное лицо для вставки «!»
PRYANYA_R12 = (930, 830)                # r12: Пряня сидит в снегу


def _cols(name, cols, key):
    im = R.src(name)
    bb = []
    for i, (x0, x1) in enumerate(cols):
        part = im.crop((x0, 0, x1, im.height))
        b = part.getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()
        R._IMGS[f'{key}{i}'] = part.crop(b)
        bb.append(b)
    return bb


def _prep():
    _cols('r08_fair_guests', GUESTS, '__guest')
    _cols('r10_lamp', LAMPS, '__lamp')
    # бубенчик с колечком отдельно — по маске связной области (не прямоугольником: тот резал кольцо ключа и пальцы)
    a = np.array(R.src('r04_key_hands'))
    m = Image.fromarray(((a[..., 3] > 24) * 255).astype(np.uint8))
    m.paste(0, (0, 0, m.width, BELL_CUT_Y))
    ImageDraw.floodfill(m, BELL_SEED, 128)
    below = np.array(m) == 128
    bell_m = below.copy()
    tx0, ty0, tx1, ty1 = BELL_TOP
    bell_m[ty0:ty1, tx0:tx1] |= a[ty0:ty1, tx0:tx1, 3] > 24
    bell = a.copy()
    bell[~bell_m, 3] = 0
    ys, xs = np.nonzero(bell_m)
    global BELL
    BELL = (int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1)
    R._IMGS['__bell'] = Image.fromarray(bell[BELL[1]:BELL[3], BELL[0]:BELL[2]])
    a[below, 3] = 0
    R._IMGS['__hands'] = Image.fromarray(a)
    # Пряня закрывает кисть Кондитера на r03. Для погони берём целую кисть с другой руки и отражаем её.
    walk = R.src('r03_konditer_pryanya_walk')
    hand_box = (960, 565, 1220, 783)
    hand = walk.crop(hand_box)
    hand_outline = ((975, 596), (1035, 579), (1068, 604), (1170, 649), (1210, 680), (1219, 782),
                    (1015, 782), (1006, 720), (1007, 700), (992, 680), (987, 660), (990, 640))
    hand_mask = Image.new('L', hand.size)
    ImageDraw.Draw(hand_mask).polygon([(x - hand_box[0], y - hand_box[1]) for x, y in hand_outline], fill=255)
    hand.putalpha(ImageChops.multiply(hand.getchannel('A'), hand_mask.filter(ImageFilter.GaussianBlur(2))))
    R._IMGS['__waving_hand'] = hand
    konditer = Image.new('RGBA', walk.size)
    wrist = ((hand_box[2] - 1036) / hand.width, (618 - hand_box[1]) / hand.height)
    blit(konditer, '__waving_hand', 274, 897, 0.83, anchor=wrist, flip=True, rot=-10)
    alpha = walk.getchannel('A')
    ImageDraw.Draw(alpha).polygon(((0, 770), (260, 770), (263, 858), (251, 877), (301, 921), (298, 1190), (0, 1190)),
                                  fill=0)
    body = walk.copy()
    body.putalpha(alpha)
    konditer.alpha_composite(body)
    R._IMGS['__konditer'] = konditer
    # Пряня в полёте и сугроб; у сугроба ножки отдельно (по цвету: тесто тёплое, снег холодный)
    r11 = R.src('r11_pryanya_fly_drift')
    R._IMGS['__fly'] = r11.crop(FLY)
    R._IMGS['__flyface'] = r11.crop(FLY_FACE)
    d = np.array(r11.crop(DRIFT)).astype(np.int16)
    warm = (d[..., 0] - d[..., 2] > 40) & (d[..., 3] > 10)
    yy = np.arange(d.shape[0])[:, None] + DRIFT[1]
    legs_m = warm & (yy < LEGS_HIP[1] + 30)
    legs = d.copy()
    legs[~legs_m, 3] = 0
    snow = d.copy()
    snow[legs_m, 3] = 0
    R._IMGS['__legs'] = Image.fromarray(legs.astype(np.uint8))
    R._IMGS['__drift'] = Image.fromarray(snow.astype(np.uint8))


_prep()


# ------------------------------------------------------------------ процедурные слои
@lru_cache(maxsize=None)
def glow(color, r: int) -> Image.Image:
    s = r * 2
    yy, xx = np.mgrid[0:s, 0:s].astype(np.float32)
    d = np.sqrt((xx - r) ** 2 + (yy - r) ** 2) / r
    al = np.clip(1 - d, 0, 1) ** 2.2 * 255
    rgb = np.zeros((s, s, 3), np.float32) + np.array(color, np.float32)
    return Image.fromarray(np.dstack([rgb, al]).clip(0, 255).astype(np.uint8))


def add_glow(f, color, x, y, r, amount):
    if amount > 0.01:
        put_img(f, glow(tuple(color), 128), x, y, r / 128, alpha=clamp(amount))


@lru_cache(maxsize=None)
def blurred(name: str, radius: int, dim: float) -> str:
    im = R.src(name).filter(ImageFilter.GaussianBlur(radius))
    a = np.array(im).astype(np.float32)
    a[..., :3] *= dim
    key = f'__blur_{name}_{radius}_{dim}'
    R._IMGS[key] = Image.fromarray(a.clip(0, 255).astype(np.uint8))
    return key


def sparkle(f, x, y, size, alpha):
    if alpha <= 0.01 or size <= 0:
        return
    layer = Image.new('RGBA', f.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    al = int(255 * clamp(alpha))
    d.polygon([(x, y - size), (x + size * 0.18, y - size * 0.18), (x + size, y), (x + size * 0.18, y + size * 0.18),
               (x, y + size), (x - size * 0.18, y + size * 0.18), (x - size, y), (x - size * 0.18, y - size * 0.18)],
              fill=(255, 255, 255, al))
    f.alpha_composite(layer.filter(ImageFilter.GaussianBlur(0.8)))
    add_glow(f, (255, 240, 200), x, y, size * 1.6, alpha * 0.6)


def speed_lines(f, t, alpha, y0=0, y1=None, n=26, seed=1, length=420):
    """Горизонтальные линии скорости (сани едут влево — линии летят вправо)."""
    if alpha <= 0.01:
        return
    y1 = y1 if y1 is not None else f.height
    d = ImageDraw.Draw(f)
    for i in range(n):
        ph = (t * 2.2 + hashf(seed + i)) % 1
        y = lerp(y0, y1, hashf(seed + i * 3.1))
        x = lerp(-length, f.width + length, ph)
        ln = length * (0.4 + 0.6 * hashf(seed + i * 1.3))
        d.line((x, y, x + ln, y), fill=(255, 255, 255, int(110 * alpha)), width=3)


def snow_spray(f, x, y, t, t0, s=1.0, n=14, seed=2, dir_=1.0, amount=1.0):
    """Снежная пыль из-под полозьев: клубы летят назад (вправо, dir_=1) и вверх."""
    if amount <= 0.01:
        return
    layer = Image.new('RGBA', f.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for i in range(n):
        ph = ((t - t0) * 2.4 + hashf(seed + i)) % 1
        px = x + dir_ * ph * (180 + 120 * hashf(seed + i * 2)) * s
        py = y - ph * (60 + 80 * hashf(seed + i * 3)) * s
        r = (10 + 26 * ph) * s
        d.ellipse((px - r, py - r, px + r, py + r), fill=(235, 242, 255, int(200 * (1 - ph) * amount)))
    f.alpha_composite(layer.filter(ImageFilter.GaussianBlur(4)))


def burst_snow(f, x, y, t, t0, s=1.0, n=22, seed=5):
    """Снег разлетается от удара (сугроб)."""
    k = (t - t0) / 1.0
    if k <= 0 or k >= 1:
        return
    d = ImageDraw.Draw(f)
    for i in range(n):
        a = math.pi * (1.05 + 0.9 * hashf(seed + i))
        sp = (260 + 380 * hashf(seed + i * 2)) * s
        px = x + math.cos(a) * sp * k
        py = y + math.sin(a) * sp * k + 900 * s * k * k * 0.5
        r = (6 + 10 * hashf(seed + i * 3)) * s
        d.ellipse((px - r, py - r, px + r, py + r), fill=(240, 246, 255, int(255 * (1 - k))))


def shards(f, x, y, t, t0, s=1.0, n=16, seed=9):
    """Осколки стекла фонаря."""
    k = (t - t0) / 1.1
    if k <= 0 or k >= 1:
        return
    d = ImageDraw.Draw(f)
    for i in range(n):
        a = math.tau * hashf(seed + i)
        sp = (200 + 300 * hashf(seed + i * 2)) * s
        px = x + math.cos(a) * sp * k
        py = y + math.sin(a) * sp * k + 700 * s * k * k
        r = (8 + 10 * hashf(seed + i * 4)) * s
        rot = k * 9 + i
        pts = [(px + math.cos(rot + j * 2.1) * r, py + math.sin(rot + j * 2.1) * r * 0.6) for j in range(3)]
        d.polygon(pts, fill=(255, 236, 170, int(230 * (1 - k))), outline=(120, 80, 30, int(200 * (1 - k))))


def bubble(f, x, y, r, alpha, scale, draw_in, tail=None):
    """Круглый пузырь (речь/мысль) с картинкой внутри."""
    if alpha <= 0.01 or scale <= 0:
        return
    size = int(r * 2 + 40)
    im = Image.new('RGBA', (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    c = size / 2
    d.ellipse((c - r - 6, c - r - 6, c + r + 6, c + r + 6), fill=(40, 22, 30, 255))
    d.ellipse((c - r, c - r, c + r, c + r), fill=(255, 252, 240, 255))
    draw_in(im, d, c, c, r)
    put_img(f, im, x, y, scale, alpha=alpha)
    if tail:
        dd = ImageDraw.Draw(f)
        for j, rr in enumerate((16, 10, 6)):
            k = 0.55 + j * 0.15
            px, py = lerp(x, tail[0], k), lerp(y, tail[1], k)
            dd.ellipse((px - rr - 4, py - rr - 4, px + rr + 4, py + rr + 4), fill=(40, 22, 30, int(255 * alpha)))
            dd.ellipse((px - rr, py - rr, px + rr, py + rr), fill=(255, 252, 240, int(255 * alpha)))


def heart(d, cx, cy, r, fill=(226, 60, 80, 255)):
    pts = []
    for i in range(48):
        a = i / 48 * math.tau
        x = 16 * math.sin(a) ** 3
        y = -(13 * math.cos(a) - 5 * math.cos(2 * a) - 2 * math.cos(3 * a) - math.cos(4 * a))
        pts.append((cx + x / 17 * r, cy + y / 17 * r))
    d.polygon(pts, fill=fill, outline=(40, 22, 30, 255))


def falling_snow(f, t, n=60, seed=3, alpha=0.8):
    d = ImageDraw.Draw(f)
    for i in range(n):
        ph = (t * (0.08 + 0.05 * hashf(seed + i)) + hashf(seed + i * 2)) % 1
        x = hashf(seed + i * 5) * W + math.sin(t * 1.3 + i) * 20
        y = ph * (H + 40) - 20
        r = 2 + 3 * hashf(seed + i * 7)
        d.ellipse((x - r, y - r, x + r, y + r), fill=(255, 255, 255, int(200 * alpha)))


# ------------------------------------------------------------------ кадры
# 1. Переулок: из арки фабрики выходят Кондитер и Пряня; пустые сани ждут в кармане
SLEIGH_H = 200                          # r01: высота саней в кармане


@shot(0.0, 4.0)
def s01_alley(f, t):
    cam = Cam(f, 'r01_alley', 0.56, 0.55, lerp(1.12, 1.16, seg(t, 0, 4)))
    cam.draw_bg()
    # идут из арки к саням: к концу кадра стоят слева от них
    k = ease_io(seg(t, 0.0, 3.6))
    u, v = lerp(ARCH[0], 960, k), lerp(ARCH[1] + 40, 790, k)
    h = lerp(150, 440, k)
    bob = abs(math.sin(t * 7.5)) * 10 * (1 - seg(t, 3.3, 3.6))
    # порядок по глубине: пока герои дальше саней (выше по кадру), сани рисуются поверх них
    sleigh = lambda: cam.put('r02_sleigh_side', *POCKET, SLEIGH_H, anchor=(0.5, 1.0))
    if v >= POCKET[1]:
        sleigh()
    cam.put('r03_konditer_pryanya_walk', u, v - bob / cam.s, h, anchor=(0.5, 1.0))
    if v < POCKET[1]:
        sleigh()
    # Пряня не верит своему счастью: искорки над ним
    px, py = cam.pt(u - h * 0.36, v - h * 0.38)
    for i in range(3):
        ph = (t * 0.8 + i / 3) % 1
        sparkle(f, px + (i - 1) * 40 * cam.s * h / 520, py - ph * 60, 14 * math.sin(math.pi * ph) * h / 520 * 1.6,
                math.sin(math.pi * ph) * seg(t, 1.2, 1.8))
    falling_snow(f, t, 40, alpha=0.6)
    f.alpha_composite(vignette(W, H, 0.4))


# 2. Крупно: ключ ложится в пряничную ладонь; бубенчик звенит, глазурь-сердечко
@shot(4.0, 3.0)
def s02_key(f, t):
    Cam(f, blurred('r01_alley', 14, 0.7), 0.7, 0.55, 1.4).draw_bg()
    hands = R.src('__hands')
    s = W / hands.width * lerp(1.0, 1.03, ease_io(seg(t, 0, 3)))
    x, y = W * 0.5, H * 0.53 + lerp(-12, 0, ease_out(seg(t, 0, 0.9)))
    angle = 6  # ладони целиком в кадре, рукава уходят за бока
    cos_a, sin_a = math.cos(math.radians(angle)), math.sin(math.radians(angle))

    def hand_pt(px, py):
        dx, dy = (px - hands.width / 2) * s, (py - hands.height / 2) * s
        return x + dx * cos_a - dy * sin_a, y + dx * sin_a + dy * cos_a

    blit(f, '__hands', x, y, s, rot=angle)
    bx, by = hand_pt(*BELL_PIVOT)
    swing = 14 * math.sin((t - 0.8) * 9) * math.exp(-(t - 0.8) * 1.6) if t > 0.8 else 4 * math.sin(t * 6)
    bw, bh = BELL[2] - BELL[0], BELL[3] - BELL[1]
    blit(f, '__bell', bx, by, s, rot=angle + swing,
         anchor=((BELL_PIVOT[0] - BELL[0]) / bw, (BELL_PIVOT[1] - BELL[1]) / bh))
    kx, ky = hand_pt(*KEY_SHINE)
    sparkle(f, kx, ky, 40 * math.sin(math.pi * seg(t, 0.85, 1.6)), math.sin(math.pi * seg(t, 0.85, 1.6)))
    sc, al = pop(t, 0.85, 1.4)
    put_img(f, sfx_word('дзынь', 64, fill=(255, 236, 160)), bx + 270, by + 60, sc, rot=10, alpha=al)
    sc, al = pop(t, 1.5, 9.0)
    hx, hy = hand_pt(*HEART_AT)
    bubble(f, hx, hy, 85, al, sc, lambda im, d, cx, cy, r: heart(d, cx, cy + 4, r * 0.6),
           tail=(hx + 40, hy + 260))
    f.alpha_composite(vignette(W, H, 0.45))


# 3. Сани: Пряня карабкается на сиденье, Кондитер подсаживает — «у-ух!»
@shot(7.0, 3.0)
def s03_board(f, t):
    Cam(f, blurred('r01_alley', 6, 0.85), POCKET[0] / 1536, 0.5, 1.6).draw_bg()
    heave = math.sin(math.pi * seg(t, 0.4, 1.0)) + math.sin(math.pi * seg(t, 1.3, 1.9)) * 1.3
    s = W * 0.82 / 1610
    blit(f, 'r05_boarding', W * 0.5, H * 0.96 + heave * 6, s, anchor=(0.5, 905 / 977), sy=1 - 0.015 * heave)
    for a, w in ((0.45, 'у-ух!'), (1.35, 'и-и… раз!')):
        sc, al = pop(t, a, 1.1)
        put_img(f, sfx_word(w, 60), W * 0.78, H * 0.16 + (a - 0.45) * 90, sc, rot=8, alpha=al)
    # пыхтение Кондитера
    for j in range(3):
        ph = seg(t, 0.5 + j * 0.6, 1.1 + j * 0.6)
        if 0 < ph < 1:
            add_glow(f, (255, 255, 255), W * 0.83 + ph * 80, H * 0.3 - ph * 40, 50 + 40 * ph, 0.6 * (1 - ph))
    falling_snow(f, t + 7, 30, alpha=0.5)
    f.alpha_composite(vignette(W, H, 0.42))


# 4. Крупно: Пряня, зажмурившись, поворачивает ключ — «ДЗЫНЬ!»
@shot(10.0, 3.0)
def s04_turn(f, t):
    Cam(f, blurred('r01_alley', 12, 0.75), POCKET[0] / 1536, 0.45, 1.8).draw_bg()
    sh = shake(t, 1.3, 0.5, 14)
    s = H * 1.08 / 1024 * lerp(1.0, 1.08, ease_io(seg(t, 0, 3)))
    x, y = W * 0.52 + sh[0], H * 0.54 + sh[1]
    blit(f, 'r06_pryanya_key', x, y, s, rot=-1.5 * math.sin(math.pi * seg(t, 0.4, 1.3)))
    kx, ky = x + (KEY_LOCK[0] - 768) * s, y + (KEY_LOCK[1] - 512) * s
    bx, by = x + (R06_BELL[0] - 768) * s, y + (R06_BELL[1] - 512) * s
    add_glow(f, (255, 220, 120), bx, by, 120, 0.8 * math.sin(math.pi * seg(t, 1.3, 2.3)))
    for i in range(4):
        a = i / 4 * math.tau + 0.4
        sparkle(f, kx + math.cos(a) * 110, ky + math.sin(a) * 80, 26 * math.sin(math.pi * seg(t, 1.3 + i * 0.08, 2.1)),
                math.sin(math.pi * seg(t, 1.3 + i * 0.08, 2.1)))
    sc, al = pop(t, 0.5, 0.8)
    put_img(f, sfx_word('крк…', 46), kx + 160, ky - 200, sc, rot=-6, alpha=al)
    sc, al = pop(t, 1.3, 1.6)
    put_img(f, sfx_word('ДЗЫНЬ!', 120, fill=(255, 230, 140)), W * 0.74, H * 0.2, sc, rot=8, alpha=al)
    f.alpha_composite(vignette(W, H, 0.45))
    tint(f, (255, 255, 255), seg(t, 2.8, 3.0) * 0.6)


# 5. Страница из трёх панелей: поездка
def ride_alley(img, tl):
    cam = Cam(img, 'r01_alley', 0.66, 0.6, 1.25)
    cam.draw_bg()
    k = ease_in(seg(tl, 0.3, 1.8))
    u = lerp(POCKET[0], -700, k)
    x, y = cam.pt(u, POCKET[1] + 10)
    s = cam.s * SLEIGH_H * 1.12 / 899
    blit(img, 'r07_sleigh_ride', x, y + math.sin(tl * 30) * 3, s, anchor=(0.5, 908 / 977), rot=3 * k)
    snow_spray(img, x + 380 * s, y - 20 * s, tl, 0.3, s=cam.s * 0.4, amount=seg(tl, 0.3, 0.6))
    speed_lines(img, tl, seg(tl, 0.6, 1.0) * (1 - seg(tl, 2.0, 2.6)), 0, img.height, n=14)  # гаснут, когда сани скрылись
    # Кондитер бежит следом и машет
    kk = ease_out(seg(tl, 0.9, 2.6))
    ku = lerp(1280, 1080, kk)
    cam.put('__konditer', ku, 800, 400, anchor=(0.5, 1.0), rot=math.sin(tl * 9) * 4,
            sy=1 + 0.02 * math.sin(tl * 14))
    sc, al = pop(tl, 0.35, 1.6)
    put_img(img, sfx_word('ВЖУХ!', 80), img.width * 0.3, img.height * 0.25, sc, rot=-8, alpha=al)


def ride_fair(img, tl):
    cam = Cam(img, 'f07_entrance_lit', 0.42, 0.62, 1.55)
    cam.draw_bg()
    gs = img.height * 0.62
    for i, gx in enumerate((0.58, 0.74, 0.9)):
        g = R.src(f'__guest{i}')
        s = gs / g.height
        wave = math.sin(tl * 7 + i * 1.7) * 5
        blit(img, f'__guest{i}', img.width * gx, img.height * 0.98, s, anchor=(0.5, 1.0), rot=wave)
    k = seg(tl, 0.3, 2.7)
    x = lerp(img.width + 400, -500, k)
    s = img.height * 0.62 / 899
    blit(img, 'r07_sleigh_ride', x, img.height + 30 + math.sin(tl * 30) * 3, s, anchor=(0.5, 908 / 977))
    snow_spray(img, x + 360 * s, img.height - 20, tl, 0.3, s=0.5, amount=1.0)
    speed_lines(img, tl, 0.7 * (1 - seg(tl, 2.7, 3.2)), img.height * 0.55, img.height, n=10, seed=4)
    for i in range(3):
        sc, al = pop(tl, 0.9 + i * 0.35, 1.0)
        put_img(img, sfx_word('динь!', 40, fill=(255, 236, 160)), x + (i - 1) * 90, img.height * 0.3 - i * 20, sc,
                rot=(i - 1) * 10, alpha=al)




def _f07():
    R._IMGS['f07_entrance_lit'] = Image.open(ROOT / 'docs/cutscenes/fair_lights/f07_entrance_lit.png').convert('RGBA')


_f07()


def _src_patch():
    orig = R.src

    def src(name):
        if name in R._IMGS:
            return R._IMGS[name]
        return orig(name)
    R.src = src


_src_patch()


def ride_turn(img, tl):
    Cam(img, blurred('r09_square_run', 6, 0.85), 0.6, 0.55, 1.2).draw_bg()
    speed_lines(img, tl, 0.9, 0, img.height, n=20, seed=8, length=600)
    tilt = ease_out(seg(tl, 0.3, 0.9)) * (1 - ease_io(seg(tl, 2.0, 2.8)))
    k = seg(tl, 0.0, 3.0)
    x = lerp(img.width * 0.85, img.width * 0.2, k)
    s = img.height * 0.78 / 899
    # нос саней (слева внизу) — опора; корма задирается: сани встают на передний край полозьев
    blit(img, 'r07_sleigh_ride', x, img.height * 0.97, s, anchor=(170 / 1609, 900 / 977), rot=-14 * tilt)
    snow_spray(img, x + 40, img.height * 0.95, tl, 0, s=0.9, n=18, amount=tilt)
    d = ImageDraw.Draw(img)
    for i in range(int(10 * tilt)):
        a = math.pi * (1.1 + 0.6 * hashf(i + int(tl * 24)))
        r0 = 20 + 60 * hashf(i * 3 + int(tl * 24))
        d.line((x + math.cos(a) * r0, img.height * 0.96 + math.sin(a) * r0 * 0.5,
                x + math.cos(a) * (r0 + 50), img.height * 0.96 + math.sin(a) * (r0 + 50) * 0.5),
               fill=(255, 230, 150, 255), width=4)
    sc, al = pop(tl, 0.35, 2.0)
    put_img(img, sfx_word('ВЖУ-У-УХ!', 96), img.width * 0.62, img.height * 0.22, sc, rot=6, alpha=al)


PAGE = (((40, 40, 900, 480), 0.0, ride_alley, (-1, 0)), ((980, 40, 900, 480), 2.8, ride_fair, (1, 0)),
        ((40, 560, 1840, 480), 5.6, ride_turn, (0, 1)))


@shot(13.0, 9.0)
def s05_ride(f, t):
    f.alpha_composite(page_bg('warm'))
    for rect, at, fn, frm in PAGE:
        panel(f, rect, t, at, fn, frm=frm)
    tint(f, (255, 255, 255), 0.6 * (1 - seg(t, 0, 0.2)))
    tint(f, (0, 0, 0), seg(t, 8.75, 9.0))


# 6–7. Площадь: впереди фонарь — «!» — БУМ; Пряня вылетает и летит дугой
def lamp_at(cam, d):
    """Экранное положение основания фонаря и его высота при «расстоянии» d (1 — далеко, 0.27 — вплотную)."""
    vx, vy = cam.pt(*VP)
    p = (1 / d - 1) / (1 / 0.27 - 1)
    return lerp(vx + 70, W * 0.64, p), lerp(vy + 40, H * 1.02, p), lerp(170, 1020, p)


def approach(t):
    return lerp(1.0, 0.27, ease_in(seg(t, 0.0, 3.0)))


@shot(22.0, 3.0)
def s06_lamp(f, t):
    sh = (math.sin(t * 40) * 4, math.cos(t * 33) * 3)
    cam = Cam(f, 'r09_square_run', 0.62, 0.52, lerp(1.0, 1.22, ease_in(seg(t, 0, 3))), shake=sh)
    cam.draw_bg()
    x, y, h = lamp_at(cam, approach(t))
    blit(f, '__lamp0', x, y, h / R.src('__lamp0').height, anchor=(0.5, 1.0))
    add_glow(f, (255, 220, 140), x + h * 0.15, y - h * 0.8, h * 0.25, 0.7)
    # вставка: Пряня видит фонарь — «!»
    if t > 1.2:
        k = ease_out(seg(t, 1.2, 1.5))
        pw, ph = 520, 420
        px, py = 60 - (1 - k) * 600, H - ph - 60
        ins = Image.new('RGBA', (pw, ph), (60, 40, 70, 255))
        fc = R.src('__flyface')
        s = ph * 1.02 / fc.height          # обрез картинки уходит за рамку вставки, лицо целиком
        blit(ins, '__flyface', pw * 0.5 + 40, ph * 0.5 + 6, s, rot=math.sin(t * 30) * 3)
        dd = ImageDraw.Draw(ins)
        dd.rectangle((0, 0, pw - 1, ph - 1), outline=(250, 246, 232, 255), width=8)
        f.alpha_composite(ins, (int(px), int(py)))
        sc, al = pop(t, 1.45, 9.0)
        put_img(f, sfx_word('!', 150, fill=(255, 90, 80)), px + pw + 70, py + 60, sc, rot=10, alpha=al)
    f.alpha_composite(vignette(W, H, 0.4))


@shot(25.0, 3.0)
def s07_crash(f, t):
    sh = shake(t, 0.0, 0.7, 30)
    cam = Cam(f, 'r09_square_run', 0.62, 0.52, 1.22, shake=sh)
    cam.draw_bg()
    x, y, h = lamp_at(cam, approach(3.0))
    lamp = '__lamp1'
    blit(f, lamp, x, y, h / R.src('__lamp0').height, anchor=(0.5, 1.0), rot=math.sin(t * 20) * 3 * (1 - seg(t, 0, 0.8)))
    gx, gy = x + h * 0.18, y - h * 0.72
    add_glow(f, (255, 220, 140), gx, gy, h * 0.18, 0.35 + 0.35 * (math.sin(t * 37) > 0))
    shards(f, gx, gy, t, 0.02, s=1.0)
    sc, al = pop(t, 0.02, 1.5)
    put_img(f, sfx_word('БУМ!', 170, fill=(255, 210, 140)), W * 0.85, H * 0.45, sc, rot=-8, alpha=al)
    # Пряня вылетает из-за кадра снизу левее фонаря и улетает дугой влево-вверх, к ёлке (не сквозь фонарь)
    k = seg(t, 0.35, 2.3)
    if 0 < k < 1:
        px = lerp(W * 0.4, -300, k)
        py = H + 200 - math.sin(math.pi * k * 0.9) * (H + 120)
        fs = lerp(0.95, 0.5, k)
        blit(f, '__fly', px, py, fs, rot=-k * 540)
        for j in range(5):
            kk = k - j * 0.03
            if kk > 0:
                cx = lerp(W * 0.4, -300, kk)
                cy = H + 200 - math.sin(math.pi * kk * 0.9) * (H + 120)
                ImageDraw.Draw(f).ellipse((cx - 5, cy - 5, cx + 5, cy + 5), fill=(160, 90, 40, 200 - j * 35))
        sc, al = pop(t, 0.6, 1.6)
        put_img(f, sfx_word('у-и-и-и!', 72), W * 0.46, H * 0.12, sc, rot=10, alpha=al)
    tint(f, (255, 255, 255), 0.8 * (1 - seg(t, 0, 0.12)))
    f.alpha_composite(vignette(W, H, 0.42))
    tint(f, (0, 0, 0), seg(t, 2.8, 3.0))


# 8. Сугроб: Пряня втыкается вверх ногами — «ПЛЮХ», пауза, ножки радостно дрыгают
@shot(28.0, 3.0)
def s08_drift(f, t):
    Cam(f, blurred('r12_tree_final', 10, 0.8), 0.3, 0.45, 1.5).draw_bg()
    s = H * 0.95 / 750
    x, y = W * 0.5, H * 0.95
    land = 0.25
    if t < land:
        k = ease_in(seg(t, 0, land))
        blit(f, '__fly', x + 40, lerp(-300, y - 300 * s, k), s * 0.6, rot=180 + 40 * (1 - k))
    else:
        sq = 1 - 0.1 * math.sin(math.pi * seg(t, land, land + 0.25))
        kick = 0.0
        if t > 1.5:
            kick = math.sin((t - 1.5) * 14) * 14
        lw, lh = DRIFT[2] - DRIFT[0], DRIFT[3] - DRIFT[1]
        hip = ((LEGS_HIP[0] - DRIFT[0]) / lw, (LEGS_HIP[1] - DRIFT[1]) / lh)
        hx, hy = x + (LEGS_HIP[0] - DRIFT[0] - lw / 2) * s, y + (LEGS_HIP[1] - DRIFT[3]) * s * sq
        blit(f, '__legs', hx, hy, s, anchor=hip, rot=kick, sy=sq)
        blit(f, '__drift', x, y, s, anchor=(0.5, 1.0), sy=sq)
        burst_snow(f, x, y - 300 * s, t, land, s=1.0)
        sc, al = pop(t, land, 1.2)
        put_img(f, sfx_word('ПЛЮХ!', 130, fill=(230, 240, 255)), W * 0.26, H * 0.3, sc, rot=-8, alpha=al)
        if t > 1.5:
            sc, al = pop(t, 1.6, 1.4)
            put_img(f, sfx_word('дрыг-дрыг', 60), W * 0.76, H * 0.22, sc, rot=8, alpha=al)
    falling_snow(f, t + 28, 40, alpha=0.6)
    tint(f, (0, 0, 0), 1 - seg(t, 0, 0.15))
    f.alpha_composite(vignette(W, H, 0.42))


# 9. Ёлка, общий план: Пряня сидит в снегу, улыбка до ушей; Кондитер бежит — стоп-кадр
@shot(31.0, 4.0)
def s09_final(f, t):
    cam = Cam(f, 'r12_tree_final', 0.5, 0.5, lerp(1.12, 1.0, ease_out(seg(t, 0, 2.5))))
    cam.draw_bg()
    px, py = cam.pt(*PRYANYA_R12)
    for i in range(4):
        ph = (t * 0.7 + i / 4) % 1
        sparkle(f, px + (i - 1.5) * 50, py - 140 - ph * 90, 16 * math.sin(math.pi * ph), math.sin(math.pi * ph))
    falling_snow(f, t + 31, 70, alpha=0.7)
    f.alpha_composite(vignette(W, H, 0.35))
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
            print(f'[pryanya] кадр {n}', flush=True)
    proc.stdin.close()
    proc.wait()
    if proc.returncode:
        raise RuntimeError(f'ffmpeg chunk {idx} failed')
    return path


# ------------------------------------------------------------------ звук
def thump(buf, t0, gain=0.5, f0=90.0):
    n = int(0.6 * SR)
    i0 = int(t0 * SR)
    n = min(n, len(buf) - i0)
    tt = np.arange(n) / SR
    f = f0 * np.exp(-tt / 0.15) + 38
    buf[i0:i0 + n] += gain * np.exp(-tt / 0.18) * np.sin(2 * np.pi * np.cumsum(f) / SR)


def whistle(buf, t0, dur, f0, f1, gain=0.06):
    i0 = int(t0 * SR)
    m = min(int(dur * SR), len(buf) - i0)
    tt = np.arange(m) / SR
    fq = f0 + (f1 - f0) * tt / dur + 30 * np.sin(2 * np.pi * 6 * tt)
    env = np.sin(np.pi * tt / dur) ** 0.7
    buf[i0:i0 + m] += gain * env * np.sin(2 * np.pi * np.cumsum(fq) / SR)


def jingle(buf, t0, dur, gain=0.03, rate=8.0):
    t = t0
    i = 0
    while t < t0 + dur:
        R.bell(buf, t, 96 + (i % 3), gain)
        t += 1 / rate * (0.85 + 0.3 * hashf(i))
        i += 1


def build_audio(path: Path):
    n = int(DUR * SR)
    music = np.zeros(n, np.float32)
    fx = np.zeros(n, np.float32)
    mb, bell, burst = R.music_box, R.bell, R.noise_burst
    # тема Пряни «на цыпочках» (0–13): до мажор, стаккато
    mel = (72, 74, 76, None, 76, 77, 79, None, 79, 77, 76, 74, 72, None, 67, None)
    tb, i = 0.2, 0
    while tb < 12.8:
        m_ = mel[i % len(mel)]
        if m_:
            mb(music, tb, m_, 0.1, tau=0.25)
        if i % 4 == 0:
            mb(music, tb, (48, 53, 55, 48)[(i // 8) % 4], 0.12, tau=0.4)
        tb += 0.25
        i += 1
    # 0–4: шаги по снегу
    for k in range(10):
        burst(fx, 0.3 + k * 0.33, 0.07, 0.08, lp=0.2)
    # 4–7: дзынь бубенчика, сердечко
    bell(fx, 4.85, 93, 0.12)
    bell(fx, 5.05, 96, 0.07)
    for m_ in (72, 76, 79):
        mb(fx, 5.5, m_ + 12, 0.05, tau=1.0)
    # 7–10: скрип, пыхтение
    for a in (7.45, 8.35):
        burst(fx, a, 0.35, 0.08, lp=0.1)
        whistle(fx, a + 0.1, 0.3, 300, 220, 0.04)
    # 10–13: ключ, ДЗЫНЬ
    for k in range(3):
        burst(fx, 10.5 + k * 0.12, 0.04, 0.1, lp=0.6)
    bell(fx, 11.3, 91, 0.2)
    bell(fx, 11.32, 98, 0.12)
    # 13–22: быстрая ярмарочная тема, бубенцы
    mel2 = (79, 84, 83, 84, 79, 76, 79, 72, 74, 76, 77, 79, 81, 79, 77, 76)
    tb, i = 13.05, 0
    while tb < 22.0:
        mb(music, tb, mel2[i % len(mel2)], 0.1, tau=0.18)
        if i % 2 == 0:
            mb(music, tb, (48, 55, 53, 55)[(i // 8) % 4], 0.1, tau=0.25)
        tb += 0.16
        i += 1
    jingle(fx, 13.3, 8.6)
    for a in (13.35, 13 + 5.6 + 0.35):
        burst(fx, a, 0.6, 0.12, lp=0.3)
    # 22–25: впереди фонарь, музыка обрывается на вдохе
    mel3 = (79, 81, 83, 84, 86, 88)
    for j, m_ in enumerate(mel3):
        mb(music, 22.1 + j * 0.2, m_, 0.1, tau=0.2)
    mb(fx, 23.45, 96, 0.08, tau=0.3)
    whistle(fx, 23.5, 0.9, 900, 1600, 0.03)
    # 25–28: БУМ, звон стекла, свист полёта
    thump(fx, 25.02, 0.8)
    burst(fx, 25.02, 0.6, 0.22, lp=0.06)
    for j, m_ in enumerate((100, 103, 98, 105, 101)):
        bell(fx, 25.05 + j * 0.05, m_, 0.05)
    whistle(fx, 25.4, 1.8, 600, 1500, 0.06)
    # 28–31: ПЛЮХ, тишина, смешок трубы
    burst(fx, 28.25, 0.5, 0.25, lp=0.04)
    thump(fx, 28.25, 0.3, 60)
    for j, m_ in enumerate((67, 66, 65, 64)):
        mb(music, 29.6 + j * 0.22, m_, 0.12, tau=0.35)
    # 31–35: тёплый аккорд
    for m_, g in ((48, 0.1), (55, 0.1), (60, 0.09), (64, 0.08), (67, 0.07), (72, 0.06)):
        mb(music, 31.05, m_, g, tau=2.5)
    bell(fx, 31.6, 91, 0.06)
    music = R.reverb(music)
    mix = music * 0.9 + fx
    tt = np.arange(n) / SR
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
        outdir = Path(tempfile.gettempdir()) / 'pryanya_stills'
        outdir.mkdir(exist_ok=True)
        for s in args.stills.split(','):
            p = outdir / f'still_{float(s):05.2f}.png'
            render(float(s)).save(p)
            print(p)
        return
    total = int(DUR * FPS)
    work = Path(tempfile.mkdtemp(prefix='pryanya_'))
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
    print(f'[pryanya] готово: {out} ({out.stat().st_size / 1e6:.1f} МБ)')


if __name__ == '__main__':
    main()
