#!/usr/bin/env python3
"""Ролик «Подарки Брюзгину» (bryuzgin_gifts.mp4): живой комикс из картинок docs/cutscenes/bryuzgin_gifts/.

Раскадровка — docs/cutscenes/CUTSCENES.md §5, картинки — BRYUZGIN_GIFTS_CHATGPT.md. Иней на Брюзгине и его таяние,
капли, пар (и сердечко из пара), нотки, сахар, колёса тележки, пузыри и звук делаются здесь; общие функции — render_intro.

Брюзгин во всех кадрах сидит справа и смотрит влево (как на общем плане 11 и в игре), поэтому дарители и Ксюша
с картинок 6–8, нарисованные лицом влево, здесь отражены: они слева от него и смотрят на него.

    python3 tools/cutscenes/render_bryuzgin.py               # → public/assets/video/bryuzgin_gifts.mp4
    python3 tools/cutscenes/render_bryuzgin.py --stills 1,5,9 # кадры PNG в /tmp/bryuzgin_stills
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
from render_intro import (Cam, blit, clamp, lerp, seg, ease_io, ease_out, ease_in, back, hashf,  # noqa: E402
                          put_img, sfx_word, panel, pop, tint, vignette, page_bg)

ROOT = R.ROOT
R.SRC = ROOT / 'docs/cutscenes/bryuzgin_gifts'
OUT = ROOT / 'public/assets/video/bryuzgin_gifts.mp4'
W, H, FPS = R.W, R.H, R.FPS
OUT_W, OUT_H = R.OUT_W, R.OUT_H
DUR = 41.0
SR = R.SR

SHOTS: list = []


def shot(start: float, dur: float):
    def reg(fn):
        SHOTS.append((start, dur, fn))
        return fn
    return reg


# ------------------------------------------------------------------ разметка картинок (пиксели исходников)
WHEELS = ((717, 775), (1200, 775))      # e02: оси колёс тележки
SPOKES_R = 92                            # e02: радиус спиц (обод не трогаем)
LYING_CUT = (470, 598)                   # e02: Брюзгин — правее x и выше y (остальное — тележка и Самоварова)
SAM_LID = (215, 220)                     # e02: верх крышки Самоваровой — отсюда пар
HANDS = (212, 738)                       # e05: середина сложенных ковшиком ладоней
MUG_HALF = (350, 898, 439, 1097)         # e08: левая половина кружки до её середины (x=439)
MUG_OUTLINE = ((354, 898), (439, 898), (439, 1097), (372, 1097), (358, 1085), (354, 1040))   # e08: контур половины
STREAM = (424, 439, 932)                 # e08: струя какао над краем кружки (x0, x1, низ)
CUP_TOP = (440, 915)                     # e08: середина края кружки
TEAR = ((515, 585), (548, 668))          # e10: дорожка слезы
E11_MUG = (2046, 588)                    # e11: кружка в руках Брюзгина
CRACKER_BOX = (1090, 688, 1275, 770)     # e07: хлопушка целиком, между Пломбиром и ногами Леденчика

CUTS = {                                 # вырезки фигур: картинка, рамка, (необязательно) что стереть внутри
    '__fifa_wall': ('e03_passengers_wall', (74, 138, 416, 892), None),
    '__plombir_wall': ('e03_passengers_wall', (538, 160, 1001, 892), None),
    '__ledenchik_wall': ('e03_passengers_wall', (1146, 135, 1430, 892), None),
    '__samovarova': ('e06_gifts_samovarova_fifa', (63, 97, 780, 905), (110, 398, 168, 446)),   # без нарисованного кубика
    '__fifa_gift': ('e06_gifts_samovarova_fifa', (897, 201, 1475, 899), None),
    '__beloper': ('e07_gifts_beloper_plombir_ledenchik', (29, 293, 583, 774), None),
    '__plombir_gift': ('e07_gifts_beloper_plombir_ledenchik', (604, 273, 1064, 792), None),
    '__ledenchik_gift': ('e07_gifts_beloper_plombir_ledenchik', (1090, 262, 1501, 770), CRACKER_BOX),
    '__cracker': ('e07_gifts_beloper_plombir_ledenchik', CRACKER_BOX, None),
}
SUGAR_HAND = (205, 368)                  # e06: пальцы Самоваровой с сахаром
TEA_GLASS = (152, 500)                   # e06: середина стакана чая
BEAK = (80, 470)                         # e07: клюв Белопера
GIFT_BOX = (1010, 610)                   # e06: футляр с бантом у Фифы


def _cut(key, name, box, erase):
    im = R.src(name).crop(box)
    if erase:
        a = np.array(im)
        x0, y0, x1, y1 = erase
        a[max(0, y0 - box[1]):max(0, y1 - box[1]), max(0, x0 - box[0]):max(0, x1 - box[0]), 3] = 0
        im = Image.fromarray(a)
    R._IMGS[key] = im
    return box


BOXES = {k: _cut(k, *v) for k, v in CUTS.items()}


def _split_trolley():
    a = np.array(R.src('e02_trolley'))
    lying = a.copy()
    cart = a.copy()
    x0, y0 = LYING_CUT
    mask = np.zeros(a.shape[:2], bool)
    mask[:y0, x0:] = True
    lying[~mask, 3] = 0
    cart[mask, 3] = 0
    # спицы колёс — отдельными кругами, на тележке на их месте остаётся обод
    for i, (cx, cy) in enumerate(WHEELS):
        r = SPOKES_R
        sp = a[cy - r:cy + r, cx - r:cx + r].copy()
        yy, xx = np.mgrid[-r:r, -r:r]
        sp[..., 3] = np.where(xx ** 2 + yy ** 2 < r * r, sp[..., 3], 0)
        R._IMGS[f'__spokes{i}'] = Image.fromarray(sp)
    R._IMGS['__lying'] = Image.fromarray(lying)
    R._IMGS['__cart'] = Image.fromarray(cart)


_split_trolley()


def _mug() -> Image.Image:
    """Целая кружка из картинки 8: правую сторону там закрывает рука Ксюши, поэтому берём левую половину (до середины
    кружки), закрашиваем струю какао и дорисовываем правую половину зеркалом. Ручка остаётся «за ладонями»."""
    x0, y0, cx, y1 = MUG_HALF
    a = np.array(R.src('e08_ksyusha_cocoa').crop((x0, y0, cx, y1)))
    m = Image.new('L', (cx - x0, y1 - y0), 0)
    ImageDraw.Draw(m).polygon([(p[0] - x0, p[1] - y0) for p in MUG_OUTLINE], fill=255)
    a[..., 3] = np.minimum(a[..., 3], np.array(m))
    sx0, sx1, sy1 = STREAM
    a[:sy1 - y0, sx0 - x0:sx1 - x0, :3] = a[:sy1 - y0, sx0 - x0 - 18:sx1 - x0 - 18, :3]
    full = np.concatenate([a, a[:, ::-1]], axis=1)
    return Image.fromarray(full)


R._IMGS['__mug'] = _mug()


def img_pt(name, px, py, x, y, s, anchor, flip=False):
    """Где на экране окажется пиксель (px, py) картинки, положенной blit(name, x, y, s, anchor, flip)."""
    im = R.src(name)
    if flip:
        px = im.width - px
    return x + (px - anchor[0] * im.width) * s, y + (py - anchor[1] * im.height) * s


def cut_pt(key, px, py, x, y, s, anchor, flip=False):
    """То же для вырезки: (px, py) — в координатах исходной картинки."""
    b = BOXES[key]
    return img_pt(key, px - b[0], py - b[1], x, y, s, anchor, flip)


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
    key = f'__blur_{name}_{radius}'
    R._IMGS[key] = Image.fromarray(a.clip(0, 255).astype(np.uint8))
    return key


def blur_bg(f, name, radius, dim, cx, cy, zoom):
    """Размытый фон во весь кадр (камера не даёт выйти за край картинки)."""
    Cam(f, blurred(name, radius, dim), cx, cy, zoom).draw_bg()


def heart_pts(n: int):
    """Точки контура сердечка (−1..1)."""
    out = []
    for i in range(n):
        a = i / n * math.tau
        x = 16 * math.sin(a) ** 3
        y = -(13 * math.cos(a) - 5 * math.cos(2 * a) - 2 * math.cos(3 * a) - math.cos(4 * a))
        out.append((x / 17, y / 17))
    return out


def steam(f, x, y, t, seed, n=5, scale=1.0, alpha=1.0, heart=0.0, heart_at=None, heart_size=110):
    """Пар над кружкой; heart 0..1 — клубы собираются в сердечко над точкой heart_at."""
    if alpha <= 0.01:
        return
    layer = Image.new('RGBA', f.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for i in range(n):
        ph = (t * 0.45 + i / n + hashf(seed + i)) % 1
        px = x + math.sin(ph * 5 + i) * 18 * scale + (i - n / 2) * 12 * scale
        py = y - ph * 190 * scale
        r = (14 + ph * 26) * scale
        d.ellipse((px - r, py - r, px + r, py + r), fill=(255, 250, 240, int(110 * alpha * math.sin(math.pi * ph))))
    if heart > 0 and heart_at:
        hx, hy = heart_at
        for i, (ux, uy) in enumerate(heart_pts(28)):
            sx = x + (hashf(seed * 3 + i) - 0.5) * 80 * scale
            sy = y - hashf(seed * 5 + i) * 160 * scale
            px = lerp(sx, hx + ux * heart_size, heart)
            py = lerp(sy, hy + uy * heart_size, heart) + math.sin(t * 2 + i) * 3
            r = lerp(16, 15, heart) * scale
            d.ellipse((px - r, py - r, px + r, py + r), fill=(255, 250, 245, int(170 * alpha * heart)))
    f.alpha_composite(layer.filter(ImageFilter.GaussianBlur(7)))


def drips(f, area, t, amount, seed=1, n=16):
    """Капли талой воды."""
    if amount <= 0.01:
        return
    x0, y0, x1, y1 = area
    layer = Image.new('RGBA', f.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for i in range(n):
        ph = (t * 1.1 + hashf(seed + i * 3.3)) % 1
        px = lerp(x0, x1, hashf(seed + i * 7.1))
        py = lerp(y0, y1, hashf(seed + i * 5.7)) + ph * 110
        al = int(220 * (1 - ph) * amount)
        d.ellipse((px - 6, py - 10, px + 6, py + 8), fill=(205, 235, 255, al))
        d.ellipse((px - 2, py - 6, px + 1, py - 2), fill=(255, 255, 255, al))
    f.alpha_composite(layer)


def frost_rim(f, amount):
    if amount > 0.01:
        put_img(f, R.frost_overlay(W, H), W / 2, H / 2, 1.0, alpha=amount)


@lru_cache(maxsize=None)
def note_img(kind: int) -> Image.Image:
    """Нотка: ♪ (0) или ♫ (1), тёмная обводка, светлая заливка."""
    im = Image.new('RGBA', (120, 140), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    for col, g in (((40, 18, 30, 255), 6), ((255, 236, 170, 255), 0)):
        heads = ((30, 108),) if kind == 0 else ((24, 112), (84, 98))
        for hx, hy in heads:
            d.ellipse((hx - 20 - g, hy - 14 - g, hx + 20 + g, hy + 14 + g), fill=col)
            d.rectangle((hx + 14 - g, hy - 84 - g, hx + 20 + g, hy), fill=col)
        if kind == 0:
            d.polygon([(34 - g, 24 - g), (70 + g, 50), (64 + g, 64 + g), (34 - g, 44)], fill=col)
        else:
            d.polygon([(38 - g, 22 - g), (104 + g, 8 - g), (104 + g, 26 + g), (38 - g, 40 + g)], fill=col)
    return im


def notes(f, x, y, t, t0, scale=1.0, n=5):
    """Тихие нотки из клюва: плывут вверх-вправо, покачиваясь."""
    for i in range(n):
        ph = (t - t0) * 0.55 - i * 0.22
        if ph <= 0 or ph >= 1:
            continue
        px = x + ph * 160 * scale + math.sin(ph * 9 + i) * 16 * scale
        py = y - ph * 200 * scale
        put_img(f, note_img(i % 2), px, py, 0.42 * scale * (0.7 + 0.5 * ph), rot=math.sin(ph * 7 + i) * 12,
                alpha=math.sin(math.pi * ph))


def sparkle(f, x, y, size, alpha):
    if alpha <= 0.01:
        return
    layer = Image.new('RGBA', f.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    al = int(255 * clamp(alpha))
    d.polygon([(x, y - size), (x + size * 0.18, y - size * 0.18), (x + size, y), (x + size * 0.18, y + size * 0.18),
               (x, y + size), (x - size * 0.18, y + size * 0.18), (x - size, y), (x - size * 0.18, y - size * 0.18)],
              fill=(255, 255, 255, al))
    f.alpha_composite(layer.filter(ImageFilter.GaussianBlur(0.8)))
    add_glow(f, (255, 250, 220), x, y, size * 1.6, alpha * 0.6)


# ------------------------------------------------------------------ кадры
# 1. Коридор: Самоварова, пыхтя, катит тележку с застывшим Брюзгиным; пассажиры жмутся к стенам
TROLLEY_K = 0.5
WALL_V = 706
PASSENGERS = (('__fifa_wall', 590, 205), ('__plombir_wall', 930, 225), ('__ledenchik_wall', 1245, 245))


def draw_trolley(f, cam, u, v, t, speed):
    """Тележка: якорь — низ колёс (середина между ними), v — пол."""
    im = R.src('__cart')
    ax, ay = (WHEELS[0][0] + WHEELS[1][0]) / 2 / im.width, (WHEELS[0][1] + 125) / im.height
    x, y = cam.pt(u, v)
    s = cam.s * TROLLEY_K
    bob = math.sin(t * 22) * 1.5
    blit(f, '__cart', x, y + bob, s, anchor=(ax, ay))
    blit(f, '__lying', x, y + bob, s, anchor=(ax, ay), mode='frozen')
    ang = speed * 57.3 / 125                      # поворот колеса: путь / радиус
    for i, (wx, wy) in enumerate(WHEELS):
        sx, sy = img_pt('__cart', wx, wy, x, y + bob, s, (ax, ay))
        blit(f, f'__spokes{i}', sx, sy, s, rot=ang)
    return img_pt('__cart', *SAM_LID, x, y + bob, s, (ax, ay))


@shot(0.0, 5.0)
def s01_corridor(f, t):
    k = seg(t, 0.0, 5.0)
    u = lerp(-260, 1700, k)
    cam = Cam(f, 'e01_corridor', clamp(lerp(0.2, 0.82, ease_io(k))), 0.6, 1.15)
    cam.draw_bg()
    for i, (name, pu, h) in enumerate(PASSENGERS):
        # пассажир вздрагивает и вжимается в стену, когда тележка рядом
        near = clamp(1 - abs(u + 120 - pu) / 380)
        cam.put(name, pu, WALL_V, h, anchor=(0.5, 1.0), sx=1 - 0.05 * near, sy=1 + 0.02 * near)
    lid = draw_trolley(f, cam, u, 905, t, (u + 260) * TROLLEY_K)
    # пых-пых: клубы пара из-под крышки Самоваровой
    for j in range(5):
        ph = (t * 1.4 + j / 5) % 1
        r = (18 + ph * 45) * cam.s * 0.6
        px, py = lid[0] - ph * 120 * cam.s * 0.5, lid[1] - ph * 150 * cam.s * 0.5
        add_glow(f, (255, 250, 245), px, py, r * 1.6, 0.6 * math.sin(math.pi * ph))
    for a in (0.6, 2.4):
        sc, al = pop(t, a, 1.3)
        put_img(f, sfx_word('пых-пых', 70, fill=(250, 250, 255)), lid[0] - 40, lid[1] - 140, sc, rot=-8, alpha=al)
    f.alpha_composite(vignette(W, H, 0.45))
    tint(f, (0, 0, 0), seg(t, 4.75, 5.0))


# 2. Вагон-ресторан: Брюзгина опускают в кресло у столика, Белопер и Самоварова помогают
CHAIR = (1190, 985)                     # e04: ноги кресла на ковре
CHAIR_H = 520


@shot(5.0, 3.0)
def s02_chair(f, t):
    cam = Cam(f, 'e04_dining_table', 0.72, 0.62, lerp(1.15, 1.2, ease_io(seg(t, 0, 3))))
    cam.draw_bg()
    # Брюзгина только что усадили: он оседает в кресле, помощники отходят на шаг
    k = ease_out(seg(t, 0.25, 0.9))
    settle = math.sin(math.pi * seg(t, 0.25, 0.6))
    sq = 1 - 0.035 * settle
    cam.put('__samovarova', lerp(640, 560, k), 990, 360, anchor=(0.5, 1.0), flip=True)
    cam.put('__beloper', lerp(930, 860, k), 990, 300, anchor=(0.5, 1.0), flip=True, rot=-4 * (1 - k))
    cam.put('e05_bryuzgin_sit_frozen', CHAIR[0], CHAIR[1], CHAIR_H, anchor=(0.5, 1.0), mode='frozen', sy=sq)
    sc, al = pop(t, 0.35, 1.6)
    x, y = cam.pt(CHAIR[0] + 60, CHAIR[1] - 560)
    put_img(f, sfx_word('скри-и-ип', 78), x, y, sc, rot=8, alpha=al)
    f.alpha_composite(vignette(W, H, 0.42))


# 3. Страница: подарки по одному — 5 панелей
def gift_panel(img, tl, giver, gh, gx, extra=None, rot=0.0, dx=0.0, dy=0.0):
    """Фон ресторана, справа застывший Брюзгин лицом влево, слева даритель (отражён — лицом к нему)."""
    cam = Cam(img, blurred('e04_dining_table', 5, 0.85), 0.78, 0.62, 1.25 + tl * 0.01)
    cam.draw_bg()
    bs = img.height * 1.05 / 1358
    blit(img, 'e05_bryuzgin_sit_frozen', img.width * 0.8, img.height + 40, bs, anchor=(0.5, 1.0), mode='frozen')
    gs = img.height * gh / (BOXES[giver][3] - BOXES[giver][1])
    gxp, gyp = img.width * gx + dx, img.height - 10 + dy
    blit(img, giver, gxp, gyp, gs, anchor=(0.5, 1.0), flip=True, rot=rot)
    if extra:
        extra(img, tl, gxp, gyp, gs)
    frost_rim(img, 0.2)


def panel_a(img, tl):
    def sugar(img, tl, x, y, s):
        hx, hy = cut_pt('__samovarova', *SUGAR_HAND, x, y, s, (0.5, 1.0), True)
        gx, gy = cut_pt('__samovarova', *TEA_GLASS, x, y, s, (0.5, 1.0), True)
        for i in range(3):                                     # три кусочка, по одному
            k = seg(tl, 0.5 + i * 0.6, 0.9 + i * 0.6)
            if 0 < k < 1:
                cx, cy = lerp(hx, gx, k), lerp(hy, gy - 10, ease_in(k))
                d = ImageDraw.Draw(img)
                r = 11 * s / 0.6
                d.rectangle((cx - r, cy - r, cx + r, cy + r), fill=(255, 252, 240), outline=(60, 30, 30), width=3)
            sc, al = pop(tl, 0.9 + i * 0.6, 0.5)
            put_img(img, sfx_word('плюх', 40, fill=(255, 210, 160)), gx + 40 + i * 10, gy - 70 - i * 24, sc * 0.9,
                    alpha=al)
        steam(img, gx, gy - 30, tl, 7, n=3, scale=0.5)
    gift_panel(img, tl, '__samovarova', 0.85, 0.32, sugar)


def panel_b(img, tl):
    bow = math.sin(math.pi * seg(tl, 0.3, 1.6)) * 6
    def shine(img, tl, x, y, s):
        bx, by = cut_pt('__fifa_gift', *GIFT_BOX, x, y, s, (0.5, 1.0), True)
        for i in range(3):
            ph = (tl * 0.9 + i / 3) % 1
            sparkle(img, bx + (i - 1) * 30, by - 30 - ph * 20, 12 * math.sin(math.pi * ph), math.sin(math.pi * ph))
    gift_panel(img, tl, '__fifa_gift', 0.7, 0.34, shine, rot=bow)


def panel_c(img, tl):
    def sing(img, tl, x, y, s):
        bx, by = cut_pt('__beloper', *BEAK, x, y, s, (0.5, 1.0), True)
        notes(img, bx + 10, by - 10, tl, 0.3, scale=0.8, n=6)
    gift_panel(img, tl, '__beloper', 0.62, 0.42, sing, rot=math.sin(tl * 2.2) * 1.5)


def panel_d(img, tl):
    k = ease_out(seg(tl, 0.2, 1.2))
    gift_panel(img, tl, '__plombir_gift', 0.6, 0.45, dy=lerp(-30, 0, k))
    sc, al = pop(tl, 1.15, 1.3)
    put_img(img, sfx_word('топ-топ', 46, fill=(230, 240, 255)), img.width * 0.42, img.height * 0.2, sc, alpha=al)


def panel_e(img, tl):
    # хлопушка остаётся у кресла, Леденчик на цыпочках пятится прочь (влево)
    k = seg(tl, 0.4, 2.6)
    step = abs(math.sin(tl * 6)) * 14
    gift_panel(img, tl, '__ledenchik_gift', 0.72, 0.48, dx=-k * img.width * 0.3, dy=-step,
               rot=math.sin(tl * 6) * 3)
    cs = img.height * 0.12 / R.src('__cracker').height
    blit(img, '__cracker', img.width * 0.6, img.height - 24, cs, anchor=(0.5, 1.0), flip=True)
    sc, al = pop(tl, 1.0, 1.6)
    put_img(img, sfx_word('хи-хи', 50), img.width * 0.22, img.height * 0.18, sc, rot=-8, alpha=al)


PAGE = (('a', (40, 40, 600, 500), 0.0, panel_a, (-1, 0)), ('b', (660, 40, 600, 500), 2.8, panel_b, (0, -1)),
        ('c', (1280, 40, 600, 500), 5.6, panel_c, (1, 0)), ('d', (40, 570, 910, 470), 8.6, panel_d, (-1, 0)),
        ('e', (970, 570, 910, 470), 11.4, panel_e, (1, 0)))


@shot(8.0, 16.0)
def s03_page(f, t):
    f.alpha_composite(page_bg('warm'))
    for _, rect, at, fn, frm in PAGE:
        panel(f, rect, t, at, fn, frm=frm)
    tint(f, (0, 0, 0), seg(t, 15.6, 16.0))


# 4. Ксюша наливает какао, пар складывается в сердечко; кружка ложится в застывшие ладони Брюзгина
@shot(24.0, 6.0)
def s04_cocoa(f, t):
    if t < 3.4:
        blur_bg(f, 'e04_dining_table', 12, 0.8, 0.62, 0.55, 1.5)
        s = 1.25 * H / 1536 * lerp(1.0, 1.04, seg(t, 0, 3.4))
        x, y = W * 0.42, H + 260
        blit(f, 'e08_ksyusha_cocoa', x, y, s, anchor=(0.5, 1.0), flip=True)
        mx, my = img_pt('e08_ksyusha_cocoa', *CUP_TOP, x, y, s, (0.5, 1.0), True)
        hk = ease_io(seg(t, 1.5, 2.6))
        steam(f, mx, my, t, 3, n=4, scale=1.1, heart=hk, heart_at=(mx + 380, my - 330), heart_size=105)
        sc, al = pop(t, 0.3, 1.4)
        put_img(f, sfx_word('буль-буль', 72, fill=(225, 175, 130)), mx + 430, my - 20, sc, rot=8, alpha=al)
    else:
        tl = t - 3.4
        blur_bg(f, 'e04_dining_table', 8, 0.85, 0.78, 0.6, 1.45)
        s = 1.05
        x, y = W * 0.42, H * 0.64
        bx, by = x, y
        blit(f, 'e05_bryuzgin_sit_frozen', bx, by, s, anchor=(HANDS[0] / 1024, HANDS[1] / 1536), mode='frozen')
        k = ease_out(seg(tl, 0.2, 0.9))
        mug_s = s * 0.92
        # кружку подносят слева (оттуда, где стоит Ксюша) и бережно ставят в ладони
        mx = lerp(bx - 330, bx + 6, k)
        my = lerp(by - 30, by + 12, k) - math.sin(math.pi * k) * 18
        blit(f, '__mug', mx, my, mug_s, anchor=(0.5, 0.95), alpha=min(1.0, k * 4))
        if k >= 1:
            steam(f, bx + 6, by - 160 * mug_s, tl, 11, n=5, scale=1.0)
        sc, al = pop(tl, 0.9, 1.2)
        put_img(f, sfx_word('тук', 64), bx - 230, by - 120, sc, rot=-10, alpha=al)
        frost_rim(f, 0.4)
    f.alpha_composite(vignette(W, H, 0.42))
    tint(f, (0, 0, 0), 1 - seg(t, 0, 0.3))   # выход из затемнения страницы — весь кадр целиком


# 5–6. Крупно: лицо Брюзгина. Иней тает каплями, глаза оживают, слеза, первая улыбка
FACE_S = 0.95


def face(f, t, z, cross, melt):
    blur_bg(f, 'e04_dining_table', 14, 0.75, 0.78, 0.5, 1.6)
    ax, ay = 0.42, 0.52
    x, y = W * 0.5, H * 0.56
    blit(f, 'e09_bryuzgin_face', x, y, FACE_S * z, anchor=(ax, ay))
    if cross > 0:
        blit(f, 'e10_bryuzgin_tear', x, y, FACE_S * z, anchor=(ax, ay), alpha=cross)
    if melt < 1:
        blit(f, 'e09_bryuzgin_face', x, y, FACE_S * z, anchor=(ax, ay), mode='frozen', alpha=1 - melt)
    return x, y, (ax, ay)


@shot(30.0, 5.0)
def s05_face(f, t):
    melt = ease_io(seg(t, 0.8, 3.8))
    z = lerp(1.0, 1.05, ease_io(seg(t, 0, 5)))
    x, y, anc = face(f, t, z, 0.0, melt)
    steam(f, W * 0.25, H + 40, t, 21, n=6, scale=1.6, alpha=0.8)
    drips(f, (x - 380, y - 380, x + 320, y + 100), t, math.sin(math.pi * melt), seed=4)
    frost_rim(f, 0.55 * (1 - melt))
    sc, al = pop(t, 1.0, 2.2)
    put_img(f, sfx_word('кап… кап…', 60, fill=(205, 235, 255)), W * 0.82, H * 0.2, sc, rot=6, alpha=al)
    f.alpha_composite(vignette(W, H, 0.45))


@shot(35.0, 3.0)
def s06_tear(f, t):
    cross = ease_io(seg(t, 0.15, 1.0))
    z = lerp(1.05, 1.16, ease_io(seg(t, 0, 3)))
    x, y, anc = face(f, t, z, cross, 1.0)
    steam(f, W * 0.25, H + 40, t + 5, 21, n=6, scale=1.6, alpha=0.6)
    # блеск слезы скатывается по её дорожке
    k = seg(t, 1.1, 2.4)
    if 0 < k < 1:
        tx = lerp(TEAR[0][0], TEAR[1][0], k)
        ty = lerp(TEAR[0][1], TEAR[1][1], ease_in(k))
        sx, sy = img_pt('e10_bryuzgin_tear', tx, ty, x, y, FACE_S * z, anc)
        sparkle(f, sx, sy, 22, math.sin(math.pi * k))
    f.alpha_composite(vignette(W, H, 0.45))
    tint(f, (255, 245, 225), 0.6 * seg(t, 2.7, 3.0))


# 7. Общий план ресторана: все вокруг Брюзгина, стоп-кадр
@shot(38.0, 3.0)
def s07_all(f, t):
    cam = Cam(f, 'e11_dining_all_v2', 0.66, 0.5, lerp(1.0, 1.05, ease_io(seg(t, 0, 3))))
    cam.draw_bg()
    mx, my = cam.pt(*E11_MUG)
    steam(f, mx, my, t, 31, n=4, scale=0.55)
    f.alpha_composite(vignette(W, H, 0.35))
    tint(f, (255, 245, 225), 0.6 * (1 - seg(t, 0, 0.3)))   # продолжение вспышки из s06 — весь кадр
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
            print(f'[bryuzgin] кадр {n}', flush=True)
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
    # тихая тёплая тема: медленный вальс на всё до лица Брюзгина
    beat = 60 / 84
    mel = (72, 76, 79, 77, 76, 74, 72, 74, 76, 79, 81, 79, 77, 76, 74, 72)
    bass = (48, 45, 41, 43)
    tb = 0.3
    i = 0
    while tb < 29.5:
        if i % 3 == 0:
            mb(music, tb, mel[(i // 3) % len(mel)], 0.12, tau=1.2)
            mb(music, tb, bass[(i // 12) % 4] - 12, 0.12, tau=0.9)
        else:
            mb(music, tb, bass[(i // 12) % 4] + (4 if i % 3 == 1 else 7), 0.035, tau=0.4)
        tb += beat
        i += 1
    # 0–5: стук колёс тележки, пых-пых
    for k in range(18):
        burst(fx, 0.2 + k * 0.27, 0.04, 0.18, lp=0.5)
    for tp in (0.6, 1.0, 2.4, 2.8, 4.0):
        burst(fx, tp, 0.3, 0.2, lp=0.08)
    # 5–8: скрип кресла
    i0 = int(6.3 * SR)
    m = int(0.6 * SR)
    tt = np.arange(m) / SR
    fq = 520 + 180 * np.sin(2 * np.pi * 3 * tt)
    fx[i0:i0 + m] += 0.07 * np.sin(2 * np.pi * np.cumsum(fq) / SR) * np.sin(np.pi * tt / 0.6) * (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 23 * tt)))
    # 8–24: на каждую панель — своя нотка; сахар; колыбельная Белопера; «хи-хи»
    for (_, _, at, _, _), m_ in zip(PAGE, (84, 86, 88, 91, 93)):
        mb(fx, 8 + at + 0.1, m_, 0.12, tau=1.0)
    for i in range(3):
        mb(fx, 8 + 0.9 + i * 0.6, 96, 0.05, tau=0.15)
        burst(fx, 8 + 0.9 + i * 0.6, 0.08, 0.12, lp=0.3)
    for j, m_ in enumerate((79, 76, 72, 74, 76, 72, 71, 72)):
        mb(fx, 8 + 5.9 + j * 0.42, m_ + 12, 0.07, tau=0.9)                   # колыбельная
    for j in range(4):
        burst(fx, 8 + 8.9 + j * 0.3, 0.06, 0.1, lp=0.2)                      # топ-топ
    for j in range(3):
        mb(fx, 8 + 12.4 + j * 0.16, 98 - j * 2, 0.05, tau=0.2)                # хи-хи
    # 24–30: бульканье, мягкий аккорд, «тук»
    for j in range(9):
        burst(fx, 24.3 + j * 0.13 + hashf(j) * 0.05, 0.07, 0.14, lp=0.12)
    for m_, g in ((60, 0.08), (64, 0.07), (67, 0.07), (72, 0.06)):
        mb(music, 25.6, m_, g, tau=2.0)
    burst(fx, 28.0, 0.07, 0.3, lp=0.25)
    # 30–35: тающий иней, тишина
    burst(fx, 30.6, 3.2, 0.04, lp=0.95)
    for tc in (31.3, 32.1, 32.9, 33.6):
        mb(fx, tc, 100, 0.04, tau=0.12)
    # 35–38: одна нота колокольчика
    bell(fx, 36.2, 84, 0.12)
    # 38–41: тёплый аккорд
    for m_, g in ((53, 0.1), (60, 0.1), (65, 0.09), (69, 0.08), (72, 0.07), (77, 0.05)):
        mb(music, 38.05, m_, g, tau=2.4)
    music = R.reverb(music)
    mix = music * 0.9 + fx
    tt = np.arange(n) / SR
    mix *= np.minimum(1, tt / 0.15) * np.clip((DUR - tt) / 0.9, 0, 1)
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
        outdir = Path(tempfile.gettempdir()) / 'bryuzgin_stills'
        outdir.mkdir(exist_ok=True)
        for s in args.stills.split(','):
            p = outdir / f'still_{float(s):05.2f}.png'
            render(float(s)).save(p)
            print(p)
        return
    total = int(DUR * FPS)
    work = Path(tempfile.mkdtemp(prefix='bryuzgin_'))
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
    print(f'[bryuzgin] готово: {out} ({out.stat().st_size / 1e6:.1f} МБ)')


if __name__ == '__main__':
    main()
