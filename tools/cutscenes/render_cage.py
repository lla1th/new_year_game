#!/usr/bin/env python3
"""Ролик «План Тика и Така» (cage_trap.mp4): живой комикс из картинок docs/cutscenes/cage_trap/.

Раскадровка — docs/cutscenes/CUTSCENES.md §6, картинки — CAGE_TRAP_CHATGPT.md. Клетка собирается из игровых спрайтов
(prop_golden_cage_open — дверца открыта; prop_tower_cage_back/front — закрыта, как в игре), Маятник, Тик и Так в
общих планах — тоже игровые. Цепь, мел, пыль, пузыри с кошачьей мордой, прутья перед Ксюшей и звук делаются здесь.

Тик и Так на картинках смотрят вправо; Тика в кадре со стопором отражаем: он справа от привода и смотрит на брата.

    python3 tools/cutscenes/render_cage.py               # → public/assets/video/cage_trap.mp4
    python3 tools/cutscenes/render_cage.py --stills 1,5,9 # кадры PNG в /tmp/cage_stills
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
                          put_img, sfx_word, panel, pop, shake, tint, vignette, page_bg)

ROOT = R.ROOT
R.SRC = ROOT / 'docs/cutscenes/cage_trap'
OUT = ROOT / 'public/assets/video/cage_trap.mp4'
W, H, FPS = R.W, R.H, R.FPS
OUT_W, OUT_H = R.OUT_W, R.OUT_H
DUR = 40.0
SR = R.SR
IMG = ROOT / 'public/assets/img'

SHOTS: list = []


def shot(start: float, dur: float):
    def reg(fn):
        SHOTS.append((start, dur, fn))
        return fn
    return reg


def _load(key, rel, box=None):
    im = Image.open(IMG / rel).convert('RGBA')
    R._IMGS[key] = im.crop(box) if box else im


_load('__golden', 'props/prop_golden_cage_open.png')
_load('__tback', 'props/prop_tower_cage_back.png')
_load('__tfront', 'props/prop_tower_cage_front.png')
_load('__react', 'characters/ksyusha_cage_react.png')
_load('__pend', 'characters/pendulum.png')
_load('__tik', 'characters/tik.png')
_load('__tak', 'characters/tak.png')
_load('__stopper', 'props/prop_cage_stopper.png')

# ------------------------------------------------------------------ разметка (пиксели исходников)
HOOK = (497, 283)                       # c01: низ крюка
CAGE_U = 497                            # c01: клетка висит под крюком
CAGE_K = 0.7                            # c01: пикселей фона на пиксель клетки (клетка ~420 px высотой)
V_HUNG, V_LOWERED, V_FLOOR = 700, 850, 905   # c01: низ клетки на крюке / опущенной / на полу (там, где стоит Ксюша)
SOCKET = (942, 658)                     # c01: гнездо-шестерёнка привода
SLOT = (1076, 632, 678)                 # c01: правая прорезь на панели привода (x, верх, низ) — по ней едет ручка
TWINS_C01 = ((770, 262), (1152, 442))   # c01: шестерёнки механизма, на которых крутятся близнецы

# клетка: всё в координатах prop_golden_cage_open; спрайты башни лежат в ней со сдвигом (29, 7)
TOWER_OFF = (29, 7)
CAGE_ANCHOR = (235, 615)                # середина низа основания
CAGE_TOP = (237, 18)                    # шпиль — за него держится цепь
CAGE_FLOOR = (225, 530)                 # пол клетки, куда встаёт Ксюша
CAGE_LATCH = (318, 398)                 # щеколда на закрытой дверце
KS_IN = 335                             # рост Ксюши в клетке (пиксели клетки): голова не уходит под купол
DOOR_HOLE = (301, 232, 391, 512)        # проём дверцы: на открытой клетке здесь видны задние прутья

STOPPER_PT = (1335, 350)                # c05: стопор в руке Така
CHALK = (                               # c04: пять рисунков мелом → (рамка, середина на доске c03)
    ((87, 21, 365, 494), (385, 350)),           # клетка на крюке, стрелка вниз
    ((505, 21, 1048, 494), (765, 305)),         # «кошка» заходит в клетку
    ((1145, 21, 1449, 494), (1130, 350)),       # Маятник — сигнал
    ((140, 627, 525, 947), (470, 610)),         # стопор «НОВАЯ!» на щеколде
    ((739, 627, 1364, 947), (925, 612)),        # близнецы пляшут
)
CHALK_K = 0.72
HAT_BOX = (218, 25, 756, 430)           # c06: шапка с ушками и глаза
FACE_BOX = (330, 40, 680, 470)          # c09: голова Ксюши для пузыря
LATCH_C08 = (767, 425)                  # c08: стопор в щеколде


def _chalk():
    src = R.src('c04_plan_chalk')
    for i, (box, _) in enumerate(CHALK):
        R._IMGS[f'__chalk{i}'] = src.crop(box)


def _front_open():
    """Передние прутья открытой клетки: маска передних прутьев закрытой клетки (prop_tower_cage_front) без проёма
    дверцы плюс сама распахнутая дверца — так Ксюша оказывается между задними и передними прутьями."""
    g = np.array(R.src('__golden'))
    tf = np.array(R.src('__tfront'))[..., 3]
    m = np.zeros(g.shape[:2], np.uint8)
    ox, oy = TOWER_OFF
    h, w = tf.shape
    m[oy:oy + h, ox:ox + w] = tf
    x0, y0, x1, y1 = DOOR_HOLE
    m[y0:y1, x0:x1] = 0
    m[:, 402:] = 255
    g[..., 3] = np.minimum(g[..., 3], m)
    R._IMGS['__frontopen'] = Image.fromarray(g)


_chalk()
_front_open()
R._IMGS['__hat'] = R.src('c06_ksyusha_look_up').crop(HAT_BOX)
R._IMGS['__kface'] = R.src('c09_ksyusha_hands_on_hips').crop(FACE_BOX)


# ------------------------------------------------------------------ клетка, цепь и прочие процедурные слои
def cage_pt(x, y, s, gx, gy, sy=1.0):
    """Экранная точка пикселя (gx, gy) клетки, если её низ (CAGE_ANCHOR) стоит в (x, y), масштаб s."""
    return x + (gx - CAGE_ANCHOR[0]) * s, y + (gy - CAGE_ANCHOR[1]) * s * sy


def draw_cage(f, x, y, s, closed, inner=None, sy=1.0):
    """Клетка: задние прутья → inner(x, y, s) (кто внутри) → передние прутья."""
    g = R.src('__golden')
    if closed:
        tb = R.src('__tback')
        anc = ((CAGE_ANCHOR[0] - TOWER_OFF[0]) / tb.width, (CAGE_ANCHOR[1] - TOWER_OFF[1]) / tb.height)
        blit(f, '__tback', x, y, s, anchor=anc, sy=sy)
        if inner:
            inner(x, y, s)
        blit(f, '__tfront', x, y, s, anchor=anc, sy=sy)
    else:
        anc = (CAGE_ANCHOR[0] / g.width, CAGE_ANCHOR[1] / g.height)
        blit(f, '__golden', x, y, s, anchor=anc, sy=sy)
        if inner:
            inner(x, y, s)
        blit(f, '__frontopen', x, y, s, anchor=anc, sy=sy)


def chain(f, p0, p1, s, broken=0.0, t=0.0):
    """Цепь из звеньев от крюка p0 до шпиля p1; broken > 0 — разорвалась: нижний кусок падает, звенья разлетаются."""
    d = ImageDraw.Draw(f)
    n = max(2, int(math.dist(p0, p1) / (16 * s)))
    for i in range(n):
        k = (i + 0.5) / n
        x, y = lerp(p0[0], p1[0], k), lerp(p0[1], p1[1], k)
        if broken > 0:
            if k > 0.45:
                ph = broken
                side = 1 if i % 2 else -1
                x += side * (40 + 60 * hashf(i)) * ph * s * 3
                y += (-80 * ph + 900 * ph * ph) * s * (0.6 + hashf(i + 3))
            else:
                x += math.sin(t * 25 + i) * 6 * s * (1 - k) * max(0.0, 1 - broken * 2)
        r1, r2 = (5 * s, 9 * s) if i % 2 == 0 else (3 * s, 8 * s)
        d.ellipse((x - r1 - 2, y - r2 - 2, x + r1 + 2, y + r2 + 2), outline=(60, 30, 14, 255), width=max(3, int(5 * s)))
        d.ellipse((x - r1, y - r2, x + r1, y + r2), outline=(236, 176, 72, 255), width=max(2, int(3 * s)))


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


def dust(f, x, y, t, t0, s, n=14, spread=260, color=(176, 132, 96), seed=1):
    """Клубы пыли от удара: разлетаются в стороны и тают."""
    k = (t - t0) / 1.6
    if k <= 0 or k >= 1:
        return
    layer = Image.new('RGBA', f.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for i in range(n):
        side = -1 if i % 2 else 1
        e = ease_out(k)
        px = x + side * (0.2 + 0.8 * hashf(seed + i)) * spread * s * e
        py = y - (10 + 90 * hashf(seed + i * 2.3)) * s * e
        r = (20 + 34 * hashf(seed + i * 1.7)) * s * (0.6 + 0.8 * e)
        al = int(150 * (1 - k) ** 1.3)
        d.ellipse((px - r, py - r * 0.8, px + r, py + r * 0.8), fill=(*color, al))
    f.alpha_composite(layer.filter(ImageFilter.GaussianBlur(9)))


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
    add_glow(f, (255, 240, 200), x, y, size * 1.6, alpha * 0.6)


def sparks(f, x, y, t, t0, s=1.0, n=10, seed=3):
    k = (t - t0) / 0.5
    if k <= 0 or k >= 1:
        return
    d = ImageDraw.Draw(f)
    for i in range(n):
        a = hashf(seed + i) * math.tau
        r0, r1 = 20 * s + 140 * s * k, 40 * s + 190 * s * k
        d.line((x + math.cos(a) * r0, y + math.sin(a) * r0, x + math.cos(a) * r1, y + math.sin(a) * r1),
               fill=(255, 236, 150, int(255 * (1 - k))), width=max(2, int(5 * s)))


def cat_face(d, cx, cy, r, ink=(40, 22, 30, 255)):
    """Кошачья морда для пузырей: кружок, ушки, глазки, усы."""
    w = max(3, int(r * 0.09))
    for ex in (-1, 1):
        d.polygon([(cx + ex * r * 0.85, cy - r * 0.35), (cx + ex * r * 0.75, cy - r * 1.25), (cx + ex * r * 0.2, cy - r * 0.8)],
                  fill=(236, 150, 70, 255), outline=ink, width=w)
    d.ellipse((cx - r, cy - r * 0.9, cx + r, cy + r * 0.85), fill=(236, 150, 70, 255), outline=ink, width=w)
    for ex in (-1, 1):
        d.ellipse((cx + ex * r * 0.38 - r * 0.13, cy - r * 0.3, cx + ex * r * 0.38 + r * 0.13, cy + r * 0.02), fill=ink)
        for k in (-1, 0, 1):
            d.line((cx + ex * r * 0.3, cy + r * 0.25, cx + ex * r * 1.25, cy + r * (0.2 + 0.2 * k)), fill=ink, width=max(2, w // 2))
    d.polygon([(cx - r * 0.12, cy + r * 0.12), (cx + r * 0.12, cy + r * 0.12), (cx, cy + r * 0.28)], fill=(200, 70, 80, 255))


def thought(f, x, y, rw, rh, tail, alpha, draw_in=None, scale=1.0):
    """Пузырь-мысль (облачко с кружками к голове tail) — рисуется в свой слой и всплывает с масштабом scale."""
    if alpha <= 0.01 or scale <= 0:
        return
    pad = 40
    lw, lh = int(rw * 2 + pad * 2), int(rh * 2 + pad * 2)
    im = Image.new('RGBA', (lw, lh), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    cx, cy = lw / 2, lh / 2
    bumps = 11
    for ink, grow in (((40, 22, 30, 255), 6), ((255, 252, 240, 255), 0)):
        for i in range(bumps):
            a = i / bumps * math.tau
            bx, by = cx + math.cos(a) * rw * 0.82, cy + math.sin(a) * rh * 0.78
            br = min(rw, rh) * 0.34 + grow
            d.ellipse((bx - br, by - br, bx + br, by + br), fill=ink)
        d.ellipse((cx - rw * 0.86 - grow, cy - rh * 0.82 - grow, cx + rw * 0.86 + grow, cy + rh * 0.82 + grow), fill=ink)
    if draw_in:
        draw_in(im, d, cx, cy)
    put_img(f, im, x, y, scale, alpha=alpha)
    dd = ImageDraw.Draw(f)
    for j, rr in enumerate((22, 14, 9)):
        k = 0.45 + j * 0.2
        px, py = lerp(x, tail[0], k), lerp(y + rh * 0.6 * scale, tail[1], k)
        rr *= scale
        a = int(255 * alpha)
        dd.ellipse((px - rr - 4, py - rr - 4, px + rr + 4, py + rr + 4), fill=(40, 22, 30, a))
        dd.ellipse((px - rr, py - rr, px + rr, py + rr), fill=(255, 252, 240, a))


@lru_cache(maxsize=None)
def bars_layer() -> Image.Image:
    """Золотые прутья клетки перед Ксюшей (кадр 9): лицо остаётся между прутьями."""
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    a = np.zeros((H, W, 4), np.float32)
    bw = 50
    for bx in (W / 2 - 235, W / 2 + 235, W / 2 - 560, W / 2 + 560, W / 2 - 880, W / 2 + 880):
        x0 = int(bx - bw / 2)
        u = (np.arange(bw) - bw / 2) / (bw / 2)
        shade = np.clip(0.55 + 0.6 * np.cos(u * 1.4 - 0.5), 0, 1.25)
        col = np.stack([236 * shade, 168 * shade, 70 * shade], 1)
        xs = slice(max(0, x0), min(W, x0 + bw))
        a[:, xs, :3] = col[max(0, -x0):max(0, -x0) + (xs.stop - xs.start)][None]
        a[:, xs, 3] = 255
        a[:, max(0, x0 - 3):x0, :] = (50, 24, 12, 255)
        a[:, x0 + bw:x0 + bw + 3, :] = (50, 24, 12, 255)
    for y0, hh in ((0, 46), (H - 70, 70)):                   # верхний и нижний обод
        v = (np.arange(hh) - hh / 2) / (hh / 2)
        shade = np.clip(0.55 + 0.6 * np.cos(v * 1.4 - 0.5), 0, 1.25)
        a[y0:y0 + hh, :, :3] = np.stack([236 * shade, 168 * shade, 70 * shade], 1)[:, None]
        a[y0:y0 + hh, :, 3] = 255
    im = Image.fromarray(a.clip(0, 255).astype(np.uint8))
    return im


# ------------------------------------------------------------------ кадры
# 1. Механизм башни: Тик и Так выглядывают; по лестнице поднимается шапка с кошачьими ушками
def peek_panel(img, tl):
    cam = Cam(img, 'c01_tower_bg', 0.6, 0.36, 1.9 + 0.02 * tl)
    cam.draw_bg()
    k = ease_out(seg(tl, 0.15, 0.8))
    s = img.height * 1.0 / 1536
    x = img.width + lerp(420, 30, k)
    blit(img, 'c02_twins_peek', x, img.height * 0.5 + 10, s, anchor=(1.0, 0.5), rot=math.sin(tl * 2.4) * 1.2)
    # оба думают одно и то же: «кошка!»
    for i, (hx, hy) in enumerate(((520, 380), (470, 1000))):
        px, py = x + (hx - 1024) * s, img.height * 0.5 + 10 + (hy - 768) * s
        sc, al = pop(tl, 2.0 + i * 0.25, 9.0)
        def face(im, d, cx, cy):
            cat_face(d, cx, cy + 6, 62)
        thought(img, px - 300, py - 130, 120, 95, (px - 90, py - 40), al, face, sc)


def stairs_panel(img, tl):
    cam = Cam(img, 'c01_tower_bg', 0.07, 0.62, 2.1)
    cam.draw_bg()
    # Ксюша поднимается по лестнице: шаг за шагом показывается из-за нижнего края панели, к концу — по пояс
    k = ease_out(seg(tl, 0.15, 1.6))
    step = abs(math.sin(tl * 6.5)) * 14 * (1 - seg(tl, 1.4, 1.7))
    bb = R.bbox('c06_ksyusha_look_up')
    s = img.height * 1.55 / (bb[3] - bb[1])
    top = lerp(img.height + 20, img.height * 0.08, k) + step
    blit(img, 'c06_ksyusha_look_up', img.width * 0.5, top, s, anchor=R.banchor('c06_ksyusha_look_up', 0.5, 0.0),
         rot=math.sin(tl * 2.0) * 1.0)
    sc, al = pop(tl, 0.3, 3.0)
    put_img(img, sfx_word('топ… топ…', 48, fill=(240, 225, 255)), img.width * 0.3, img.height * 0.06, sc * 0.9, rot=-6,
            alpha=al)


@shot(0.0, 4.0)
def s01_peek(f, t):
    f.alpha_composite(page_bg('warm'))
    panel(f, (40, 40, 1120, 1000), t, 0.0, peek_panel, frm=(-1, 0))
    panel(f, (1200, 40, 680, 1000), t, 0.25, stairs_panel, frm=(1, 0))
    tint(f, (255, 246, 220), seg(t, 3.7, 4.0))


# 2. Вспышка-план: чертёж мелом на большой шестерёнке, пункты появляются по одному, Маятник отбивает такт
PLAN_AT = (0.6, 2.4, 4.2, 6.0, 7.8)
BEAT = 0.6


def chalk_item(f, cam, i, tl):
    k = seg(tl, PLAN_AT[i], PLAN_AT[i] + 0.9)
    if k <= 0:
        return
    box, (u, v) = CHALK[i]
    x, y = cam.pt(u, v)
    s = cam.s * CHALK_K
    bob = 0.0
    if i == 4 and k >= 1:
        bob = math.sin((tl - PLAN_AT[4]) * math.pi / BEAT * 2) * 4
    layer = Image.new('RGBA', f.size, (0, 0, 0, 0))
    blit(layer, f'__chalk{i}', x, y, s, rot=bob)
    iw, ih = (box[2] - box[0]) * s, (box[3] - box[1]) * s
    x0, x1 = int(max(0, x - iw / 2 - 40)), int(min(W, x + iw / 2 + 40))
    y0, y1 = int(max(0, y - ih / 2 - 40)), int(min(H, y + ih / 2 + 40))
    if k < 1:
        edge = lerp(x - iw / 2 - 30, x + iw / 2 + 30, k)
        reg = np.array(layer.crop((x0, y0, x1, y1)))
        xs = np.arange(x0, x1, dtype=np.float32)
        m = np.clip((edge - xs) / 36, 0, 1)
        reg[..., 3] = (reg[..., 3] * m[None, :]).astype(np.uint8)
        layer.paste(Image.fromarray(reg), (x0, y0))
        # мел крошится у кромки
        d = ImageDraw.Draw(f)
        for j in range(6):
            px = edge + (hashf(i * 31 + j + int(tl * 24)) - 0.5) * 20
            py = y + (hashf(i * 17 + j * 3 + int(tl * 24)) - 0.5) * ih * 0.8
            d.ellipse((px - 3, py - 3, px + 3, py + 3), fill=(245, 240, 220, 200))
    f.alpha_composite(layer.crop((x0, y0, x1, y1)), (x0, y0))


@shot(4.0, 10.0)
def s02_plan(f, t):
    # камера подъезжает к пункту, который сейчас рисуется (плавно, без состояния между кадрами)
    cu, cv, cz = 0.5, 0.48, 1.0
    for a, (box, (u, v)) in zip(PLAN_AT, CHALK):
        k = ease_io(seg(t, a - 0.45, a + 0.35))
        cu, cv, cz = lerp(cu, lerp(0.5, u / 1536, 0.35), k), lerp(cv, lerp(0.48, v / 1024, 0.35), k), lerp(cz, 1.1, k)
    k = ease_io(seg(t, 9.0, 9.7))
    cam_u, cam_v, cam_z = lerp(cu, 0.5, k), lerp(cv, 0.47, k), lerp(cz, 1.0, k)
    cam = Cam(f, 'c03_plan_board', cam_u, cam_v, cam_z)
    cam.draw_bg()
    for i in range(5):
        chalk_item(f, cam, i, t)
    # Маятник-метроном справа
    sw = math.sin(t * math.pi / BEAT) * 16
    blit(f, '__pend', W - 150, -40, 0.95, anchor=(0.5, 0.02), rot=sw)
    ph = (t % BEAT) / BEAT
    if ph < 0.25:
        put_img(f, sfx_word('тик' if int(t / BEAT) % 2 == 0 else 'так', 44, fill=(255, 236, 170)),
                W - 150 + (60 if int(t / BEAT) % 2 == 0 else -60), 600, 1.0, alpha=1 - ph * 4)
    for i, a in enumerate(PLAN_AT):
        sc, al = pop(t, a + 0.05, 0.6)
        box, (u, v) = CHALK[i]
        x, y = cam.pt(u, v)
        put_img(f, sfx_word(f'{i + 1}', 64, fill=(250, 246, 225)), x - (box[2] - box[0]) * cam.s * CHALK_K / 2 - 10,
                y - (box[3] - box[1]) * cam.s * CHALK_K / 2, sc, alpha=al)
    tint(f, (120, 80, 30), 0.12)                              # сепия «воспоминания»
    f.alpha_composite(vignette(W, H, 0.5))
    tint(f, (255, 246, 220), 1 - seg(t, 0, 0.35))
    tint(f, (0, 0, 0), seg(t, 9.75, 10.0))


# 3. Тик и Так жмут друг другу ручки; Так сдувает пылинку со стопора — «тинь»
@shot(14.0, 4.0)
def s03_deal(f, t):
    Cam(f, blurred('c01_tower_bg', 9, 0.8), 0.62, 0.4, 1.6).draw_bg()
    tint(f, (0, 0, 0), 1 - seg(t, 0, 0.25))
    shakehand = abs(math.sin(t * 10)) * 12 * (seg(t, 0.2, 0.4) - seg(t, 1.3, 1.5))
    s = H * 0.92 / 1024
    x, y = W * 0.5, H * 0.52 - shakehand
    blit(f, 'c05_twins_stopper', x, y, s * lerp(1.0, 1.03, seg(t, 0, 4)))
    sx, sy = x + (STOPPER_PT[0] - 768) * s, y + (STOPPER_PT[1] - 512) * s
    sc, al = pop(t, 0.35, 1.2)
    put_img(f, sfx_word('по рукам!', 66), W * 0.5, H * 0.12, sc, rot=-4, alpha=al)
    # пылинка с шестерёнки — облачком вправо
    k = seg(t, 1.8, 2.7)
    if 0 < k < 1:
        d = ImageDraw.Draw(f)
        for i in range(9):
            px = sx + 30 + k * (140 + 90 * hashf(i)) + math.sin(k * 6 + i) * 8
            py = sy - 20 - k * (40 + 60 * hashf(i + 9)) + (hashf(i + 4) - 0.5) * 40
            r = 4 + 4 * hashf(i + 2)
            d.ellipse((px - r, py - r, px + r, py + r), fill=(215, 200, 180, int(220 * (1 - k))))
        sc, al = pop(t, 1.85, 0.9)
        put_img(f, sfx_word('фф-ф', 46, fill=(240, 240, 250)), sx + 210, sy - 120, sc, rot=8, alpha=al)
    sparkle(f, sx + 40, sy - 70, 34 * math.sin(math.pi * seg(t, 2.6, 3.4)), math.sin(math.pi * seg(t, 2.6, 3.4)))
    sc, al = pop(t, 2.65, 1.2)
    put_img(f, sfx_word('тинь!', 60, fill=(255, 250, 220)), sx + 60, sy - 190, sc, rot=6, alpha=al)
    f.alpha_composite(vignette(W, H, 0.45))
    tint(f, (0, 0, 0), seg(t, 3.75, 4.0))


# 4. Близнецы крутят привод — клетка спускается почти до пола, дверца открыта; Ксюша смотрит снизу
def wide_cam(f, zoom=1.15, cx=0.42, cy=0.55, sh=(0.0, 0.0)):
    return Cam(f, 'c01_tower_bg', cx, cy, zoom, shake=sh)


def twins_cranking(f, cam, t, spin):
    for i, (name, (u, v)) in enumerate(zip(('__tik', '__tak'), TWINS_C01)):
        x, y = cam.pt(u, v)
        s = cam.s * 120 / 325
        blit(f, name, x, y, s, rot=(1 if i == 0 else -1) * spin)


@shot(18.0, 4.0)
def s04_lower(f, t):
    cam = wide_cam(f, lerp(1.45, 1.5, seg(t, 0, 4)), 0.42, 0.62)
    cam.draw_bg()
    tint(f, (0, 0, 0), 1 - seg(t, 0, 0.25))
    k = ease_io(seg(t, 0.2, 2.4))
    v = lerp(V_HUNG, V_LOWERED, k)
    x, y = cam.pt(CAGE_U, v)
    s = cam.s * CAGE_K
    chain(f, cam.pt(*HOOK), cage_pt(x, y, s, *CAGE_TOP), s, t=t)
    draw_cage(f, x, y, s, closed=False)
    twins_cranking(f, cam, t, 140 * t * (1 - seg(t, 2.4, 2.8)) + 140 * 2.6 * seg(t, 2.4, 2.8))
    # Ксюша справа от клетки смотрит вверх, как клетка опускается (картинка отражена: на ней она смотрит вправо),
    # потом идёт к открытой дверце
    w = ease_io(seg(t, 2.5, 3.9))
    u = lerp(790, 640, w)
    bob = abs(math.sin(t * 9)) * 8 * (w > 0) * (w < 1)
    cam.put('c06_ksyusha_look_up', u, 922 - bob, 300, anchor=(0.5, 1.0), flip=True,
            rot=math.sin(t * 2.2) * 1.2 * (1 - w))
    for a in (0.4, 1.6):
        sc, al = pop(t, a, 1.1)
        cx, cy = cam.pt(CAGE_U - 150, HOOK[1] + 120)
        put_img(f, sfx_word('скри-и-ип', 54), cx, cy + (a - 0.4) * 50, sc, rot=-8, alpha=al)
    f.alpha_composite(vignette(W, H, 0.4))


# 5. Ксюша в клетке разглядывает щеколду изнутри; над прутьями начинает качаться Маятник
@shot(22.0, 4.0)
def s05_inside(f, t):
    cam = Cam(f, blurred('c01_tower_bg', 3, 0.85), CAGE_U / 1536, 665 / 1024, 1.75)
    cam.draw_bg()
    x, y = cam.pt(CAGE_U, V_LOWERED)
    s = cam.s * CAGE_K
    chain(f, cam.pt(*HOOK), cage_pt(x, y, s, *CAGE_TOP), s, t=t)
    lean = math.sin(t * 1.8) * 1.5

    def ksyusha(x, y, s):
        px, py = cage_pt(x, y, s, *CAGE_FLOOR)
        bb = R.bbox('c07_ksyusha_latch')
        blit(f, 'c07_ksyusha_latch', px, py, s * KS_IN / (bb[3] - bb[1]), anchor=R.banchor('c07_ksyusha_latch', 0.42, 1.0),
             rot=lean)
    draw_cage(f, x, y, s, closed=False, inner=ksyusha)
    # Маятник над клеткой раскачивается всё сильнее, тиканье ускоряется
    amp = lerp(3, 24, seg(t, 0.4, 3.8))
    sw = math.sin(t * lerp(2.0, 5.0, seg(t, 0, 4)) * math.pi * 0.5) * amp
    blit(f, '__pend', W * 0.83, -60, 0.95, anchor=(0.5, 0.02), rot=sw)
    tk = [0.5, 1.4, 2.1, 2.6, 3.0, 3.3, 3.55, 3.8]
    for j, a in enumerate(tk):
        sc, al = pop(t, a, 0.4)
        put_img(f, sfx_word('тик' if j % 2 == 0 else 'так', 40 + j * 4), W * 0.83 + (-90 if j % 2 else 90), 560 - j * 8,
                sc, alpha=al)
    f.alpha_composite(vignette(W, H, 0.42))


# 6. Крупно: привод. Так держит наготове стопор, Тик повисает на ручке в прорези и тянет её вниз — «ЩЁЛК!»
def slot_handle(f, cam, k):
    """Ручка в правой прорези панели: k = 0 вверху, 1 внизу."""
    x, y = cam.pt(SLOT[0], lerp(SLOT[1], SLOT[2], k))
    d = ImageDraw.Draw(f)
    sw, r = 7 * cam.s, 11 * cam.s
    d.rectangle((x - sw / 2 - 2, y - 2, x + sw / 2 + 2, y + 26 * cam.s), fill=(50, 24, 12, 255))
    d.rectangle((x - sw / 2, y, x + sw / 2, y + 24 * cam.s), fill=(214, 150, 60, 255))
    d.ellipse((x - r - 3, y - r - 3, x + r + 3, y + r + 3), fill=(50, 24, 12, 255))
    d.ellipse((x - r, y - r, x + r, y + r), fill=(205, 62, 50, 255))
    d.ellipse((x - r * 0.45, y - r * 0.6, x - r * 0.05, y - r * 0.2), fill=(255, 190, 170, 255))
    return x, y


@shot(26.0, 3.0)
def s06_click(f, t):
    sh = shake(t, 1.6, 0.45, 16)
    cam = Cam(f, blurred('c01_tower_bg', 1, 0.95), 1000 / 1536, 630 / 1024, 2.1, shake=sh)
    cam.draw_bg()
    tint(f, (0, 0, 0), 1 - seg(t, 0, 0.2))
    # Так у гнезда-шестерёнки держит стопор над головой — наготове для щеколды
    tx, ty = cam.pt(SOCKET[0] - 10, SOCKET[1] + 12)
    hop = abs(math.sin(t * 5)) * 10 * cam.s / 2.6
    ts = cam.s * 120 / 325
    blit(f, '__tak', tx, ty - hop, ts, rot=math.sin(t * 5) * 4)
    blit(f, '__stopper', tx + 40 * cam.s, ty - hop - 70 * cam.s, cam.s * 70 / 102, rot=-25 + math.sin(t * 5) * 6)
    # Тик запрыгивает на ручку и повисает на ней: ручка уезжает вниз по прорези
    j = ease_out(seg(t, 0.2, 0.8))
    pull = ease_in(seg(t, 1.1, 1.6))
    hx, hy = cam.pt(SLOT[0], lerp(SLOT[1], SLOT[2], pull))
    jx, jy = cam.pt(SLOT[0] + 110, SLOT[2] + 40)
    px = lerp(jx, hx, j)
    py = lerp(jy, hy, j) - math.sin(math.pi * j) * 60 * cam.s
    dangle = math.sin((t - 1.6) * 14) * 8 * (1 - seg(t, 1.6, 2.4)) if t > 1.6 else 0
    blit(f, '__tik', px, py + 6 * cam.s, cam.s * 105 / 325, anchor=(0.5, 0.05), flip=True, rot=dangle)
    slot_handle(f, cam, pull)                                 # ручка поверх Тика: он висит, держась за неё
    if t > 0.8:
        sc, al = pop(t, 0.85, 0.8)
        put_img(f, sfx_word('хоп!', 50), hx + 90 * cam.s, hy - 40 * cam.s, sc, rot=10, alpha=al)
    sparks(f, hx, hy + 30 * cam.s, t, 1.6, s=0.8, n=12)
    sc, al = pop(t, 1.6, 1.3)
    put_img(f, sfx_word('ЩЁЛК!', 120), W * 0.5, H * 0.15, sc, rot=-6, alpha=al)
    f.alpha_composite(vignette(W, H, 0.45))


# 7. Клетка срывается с крюка, бьётся об пол, подпрыгивает, дверца захлопывается
T_SNAP, T_HIT = 0.45, 0.68


def cage_fall(t):
    """(низ клетки в пикселях фона, сплющивание, закрыта ли дверца)."""
    if t < T_SNAP:
        return V_LOWERED + math.sin(t * 40) * 2 * seg(t, 0.2, T_SNAP), 1.0, False
    if t < T_HIT:
        return lerp(V_LOWERED, V_FLOOR, ease_in(seg(t, T_SNAP, T_HIT))), 1.0, False
    b = seg(t, T_HIT, T_HIT + 0.4)
    v = V_FLOOR - math.sin(math.pi * b) * 28 * (1 if b < 1 else 0)
    sq = 1 - 0.08 * math.sin(math.pi * seg(t, T_HIT, T_HIT + 0.12)) - 0.04 * math.sin(math.pi * seg(t, T_HIT + 0.4, T_HIT + 0.5))
    return v, sq, t >= T_HIT + 0.12


@shot(29.0, 3.0)
def s07_fall(f, t):
    sh = shake(t, T_HIT, 0.6, 26)
    cam = wide_cam(f, 1.5, CAGE_U / 1536, 0.64, sh)
    cam.draw_bg()
    v, sq, closed = cage_fall(t)
    x, y = cam.pt(CAGE_U, v)
    s = cam.s * CAGE_K
    hook = cam.pt(*HOOK)
    top = cage_pt(x, y, s, *CAGE_TOP, sy=sq)
    chain(f, hook, top if t < T_SNAP else cage_pt(*cam.pt(CAGE_U, V_LOWERED), s, *CAGE_TOP), s,
          broken=seg(t, T_SNAP, T_SNAP + 0.8), t=t)

    def ksyusha(x, y, s):
        px, py = cage_pt(x, y, s, *CAGE_FLOOR, sy=sq)
        if t < T_HIT:
            bb = R.bbox('c07_ksyusha_latch')
            blit(f, 'c07_ksyusha_latch', px, py, s * KS_IN / (bb[3] - bb[1]),
                 anchor=R.banchor('c07_ksyusha_latch', 0.42, 1.0))
        else:
            bb = R.bbox('__react')
            jump = math.sin(math.pi * seg(t, T_HIT, T_HIT + 0.35)) * 18 * s
            blit(f, '__react', px, py - jump, s * 343 / (bb[3] - bb[1]), anchor=R.banchor('__react', 0.5, 1.0), sy=sq)
    draw_cage(f, x, y, s, closed=closed, inner=ksyusha, sy=sq)
    if T_SNAP <= t < T_SNAP + 0.6:
        sc, al = pop(t, T_SNAP, 0.6)
        put_img(f, sfx_word('дзынь', 50), hook[0] + 110, hook[1] + 40, sc, rot=10, alpha=al)
    # близнецы прыгают справа на захлопнутую дверцу: Так вставляет стопор в щеколду — «щёлк»
    for i, (name, dx, dy, h_, t0) in enumerate((('__tak', 45, 20, 110, T_HIT + 0.45), ('__tik', -45, 10, 105, T_HIT + 0.7))):
        j = ease_out(seg(t, t0, t0 + 0.5))
        if j <= 0:
            continue
        lx, ly = cage_pt(x, y, s, CAGE_LATCH[0] + dx, CAGE_LATCH[1] + dy, sq)
        sx0, sy0 = cam.pt(1000, 700)
        px, py = lerp(sx0, lx, j), lerp(sy0, ly, j) - math.sin(math.pi * j) * 120 * cam.s
        blit(f, name, px, py, s * h_ / 325, rot=(1 - j) * 360 * (1 if i else -1))
        if name == '__tak':
            blit(f, '__stopper', px - 30 * s, py + 10 * s, s * 60 / 102, rot=-20 * (1 - j))
    sc, al = pop(t, T_HIT + 0.95, 1.0)
    lx, ly = cage_pt(x, y, s, *CAGE_LATCH)
    put_img(f, sfx_word('щёлк', 54), lx + 160, ly - 120, sc, rot=8, alpha=al)
    fx_, fy_ = cam.pt(CAGE_U, V_FLOOR)
    dust(f, fx_, fy_ - 10 * cam.s, t, T_HIT, cam.s, spread=300)
    sc, al = pop(t, T_HIT, 1.6)
    put_img(f, sfx_word('БДЫЩ!', 140, fill=(255, 220, 150)), W * 0.73, H * 0.24, sc, rot=8, alpha=al)
    sc, al = pop(t, T_HIT + 0.15, 1.4)
    put_img(f, sfx_word('хлоп!', 64), W * 0.26, H * 0.36, sc, rot=-10, alpha=al)
    f.alpha_composite(vignette(W, H, 0.42))
    tint(f, (255, 250, 235), 0.25 * (1 - seg(t, T_HIT, T_HIT + 0.15)) * (t >= T_HIT))


# 8. Крупно: щеколда — близнецы висят на стопоре снаружи и пляшут, как на чертеже
@shot(32.0, 3.0)
def s08_latch(f, t):
    pulse = abs(math.sin(t * math.pi / 0.375)) ** 4
    cam = Cam(f, 'c08_latch_closeup', 0.5, 0.48, 1.0 + 0.025 * pulse + 0.03 * seg(t, 0, 3), shake=(0, -pulse * 6))
    cam.draw_bg()
    tint(f, (0, 0, 0), 1 - seg(t, 0, 0.2))
    lx, ly = cam.pt(*LATCH_C08)
    sparkle(f, lx + 60, ly - 80, 30 * (0.5 + 0.5 * pulse), 0.5 + 0.5 * pulse)
    words = (('тик!', -1), ('тик!', 1), ('так!', -1), ('тик!', 1), ('тик!', -1), ('так!', 1))
    for j, (w, side) in enumerate(words):
        sc, al = pop(t, 0.2 + j * 0.42, 0.6)
        put_img(f, sfx_word(w, 70 if 'так' in w else 58), lx + side * (480 + 40 * (j % 2)), ly - 200 + (j % 3) * 60,
                sc, rot=side * 8, alpha=al)
    for i in range(5):                                          # нотки дразнилки
        ph = (t * 0.6 + i / 5) % 1
        px = lx + (i - 2) * 200 + math.sin(ph * 8 + i) * 20
        py = ly + 160 - ph * 560
        put_img(f, note_img(i % 2), px, py, 0.55, rot=math.sin(ph * 7 + i) * 12, alpha=math.sin(math.pi * ph))
    f.alpha_composite(vignette(W, H, 0.45))


# 9. Ксюша за прутьями, руки в боки; близнецы присматриваются — и сомневаются
@shot(35.0, 3.0)
def s09_doubt(f, t):
    Cam(f, blurred('c01_tower_bg', 12, 0.55), CAGE_U / 1536, 0.62, 2.2).draw_bg()
    tint(f, (0, 0, 0), 1 - seg(t, 0, 0.2))
    bb = R.bbox('c09_ksyusha_hands_on_hips')
    ks = H * 1.08 / (bb[3] - bb[1])
    blit(f, 'c09_ksyusha_hands_on_hips', W * 0.5, H + 160, ks * lerp(1.0, 1.03, seg(t, 0, 3)),
         anchor=R.banchor('c09_ksyusha_hands_on_hips', 0.5, 1.0))
    f.alpha_composite(bars_layer())
    # близнецы снаружи, на переднем плане: наклоняют головы, присматриваясь
    tilt = ease_io(seg(t, 0.4, 1.0))
    blit(f, '__tik', 260, H + 10, 1.3, anchor=(0.5, 0.62), rot=-16 * tilt)
    blit(f, '__tak', W - 260, H + 10, 1.3, anchor=(0.5, 0.62), flip=True, rot=16 * tilt)
    sc, al = pop(t, 1.1, 9.0)

    def doubt(im, d, cx, cy):
        cat_face(d, cx - 150, cy + 10, 62)
        qf = R.font(110, 800)
        d.text((cx - 28, cy - 70), '?', font=qf, fill=(40, 22, 30, 255))
        fc = R.src('__kface')
        fs = 150 / fc.height
        small = fc.resize((int(fc.width * fs), int(fc.height * fs)), Image.Resampling.LANCZOS)
        im.alpha_composite(small, (int(cx + 150 - small.width / 2), int(cy - small.height / 2 + 6)))
    thought(f, W * 0.24, 230, 290, 120, (300, H - 330), al, doubt, sc)
    f.alpha_composite(vignette(W, H, 0.45))


# 10. В дверь влетает шпиц, тормозит у клетки, шерсть дыбом — стоп-кадр, начало эпизода за шпица
@shot(38.0, 2.0)
def s10_spitz(f, t):
    cam = wide_cam(f, lerp(1.35, 1.42, ease_io(seg(t, 1.0, 2.0))), 0.3, 0.68)
    cam.draw_bg()
    x, y = cam.pt(CAGE_U, V_FLOOR)
    s = cam.s * CAGE_K

    def inside(x, y, s):
        px, py = cage_pt(x, y, s, *CAGE_FLOOR)
        bb = R.bbox('__react')
        blit(f, '__react', px, py, s * 343 / (bb[3] - bb[1]), anchor=R.banchor('__react', 0.5, 1.0))
    draw_cage(f, x, y, s, closed=True, inner=inside)
    # близнецы, как в игре, — на ободе у дверцы
    for name, (gx, gy), h_ in (('__tik', (CAGE_LATCH[0] - 45, CAGE_LATCH[1] + 10), 105), ('__tak', (CAGE_LATCH[0] + 45, CAGE_LATCH[1] + 20), 110)):
        px, py = cage_pt(x, y, s, gx, gy)
        blit(f, name, px, py + math.sin(t * 9 + gx) * 3, s * h_ / 325)
    k = ease_out(seg(t, 0.0, 0.7))
    u = lerp(-180, 255, k)
    bristle = math.sin(math.pi * seg(t, 0.75, 1.05))
    cam.put('c10_spitz_burst', u, 935, 175, anchor=(0.6, 1.0), sx=1 + 0.06 * bristle, sy=1 + 0.1 * bristle)
    fx_, fy_ = cam.pt(u + 40, 932)
    if 0.35 < t < 1.6:
        dust(f, fx_, fy_, t, 0.4, cam.s * 0.6, n=8, spread=160, seed=7)
    sc, al = pop(t, 0.85, 2.0)
    put_img(f, sfx_word('Р-Р-Р!', 110, fill=(255, 210, 160)), fx_ - 40, fy_ - 330, sc, rot=-8, alpha=al)
    f.alpha_composite(vignette(W, H, 0.4))
    tint(f, (0, 0, 0), seg(t, 1.7, 2.0))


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
            print(f'[cage] кадр {n}', flush=True)
    proc.stdin.close()
    proc.wait()
    if proc.returncode:
        raise RuntimeError(f'ffmpeg chunk {idx} failed')
    return path


# ------------------------------------------------------------------ звук
def click(buf, t0, gain=0.2, f0=2400.0):
    """Сухой щелчок: короткий затухающий тон с шумом."""
    n = int(0.05 * SR)
    i0 = int(t0 * SR)
    n = min(n, len(buf) - i0)
    tt = np.arange(n) / SR
    rng = np.random.default_rng(int(t0 * 1000))
    buf[i0:i0 + n] += gain * np.exp(-tt / 0.008) * (np.sin(2 * np.pi * f0 * tt) + 0.6 * rng.standard_normal(n))


def thump(buf, t0, gain=0.5):
    n = int(0.6 * SR)
    i0 = int(t0 * SR)
    n = min(n, len(buf) - i0)
    tt = np.arange(n) / SR
    f = 90 * np.exp(-tt / 0.15) + 38
    buf[i0:i0 + n] += gain * np.exp(-tt / 0.18) * np.sin(2 * np.pi * np.cumsum(f) / SR)


def creak(buf, t0, dur, gain=0.06):
    i0 = int(t0 * SR)
    m = int(dur * SR)
    tt = np.arange(m) / SR
    fq = 430 + 140 * np.sin(2 * np.pi * 2.5 * tt)
    buf[i0:i0 + m] += gain * np.sin(2 * np.pi * np.cumsum(fq) / SR) * np.sin(np.pi * tt / dur) * \
        (0.6 + 0.4 * np.sign(np.sin(2 * np.pi * 27 * tt)))


def growl(buf, t0, dur, gain=0.12):
    i0 = int(t0 * SR)
    m = min(int(dur * SR), len(buf) - i0)
    tt = np.arange(m) / SR
    rng = np.random.default_rng(11)
    x = rng.standard_normal(m)
    k = np.exp(-np.arange(0, 60) / 12.0)
    y = np.convolve(x, k / k.sum(), mode='same')
    am = 0.5 + 0.5 * np.sign(np.sin(2 * np.pi * 28 * tt))
    tone = np.sin(2 * np.pi * np.cumsum(140 + 20 * np.sin(2 * np.pi * 3 * tt)) / SR)
    env = np.minimum(1, tt / 0.05) * np.clip((dur - tt) / 0.2, 0, 1)
    buf[i0:i0 + m] += gain * env * am * (0.6 * y / (np.abs(y).max() + 1e-9) + 0.5 * tone)


def build_audio(path: Path):
    n = int(DUR * SR)
    music = np.zeros(n, np.float32)
    fx = np.zeros(n, np.float32)
    mb, bell, burst = R.music_box, R.bell, R.noise_burst
    # «шпионы на цыпочках»: пиццикато в ля миноре, 0–29 с
    beat = 0.3
    mel = (57, None, 60, None, 64, 63, 64, None, 57, None, 60, None, 65, 64, 62, None,
           57, None, 60, None, 64, 63, 64, 67, 69, None, 67, 64, 62, 60, 59, None)
    bass = (45, 45, 41, 40)
    tb, i = 0.15, 0
    while tb < 28.8:
        if 4.0 <= tb < 14.0:                     # на чертеже — только метроном и мел
            tb += beat
            i += 1
            continue
        m_ = mel[i % len(mel)]
        if m_:
            mb(music, tb, m_ + 12, 0.09, tau=0.18)
        if i % 4 == 0:
            mb(music, tb, bass[(i // 8) % 4], 0.12, tau=0.3)
        tb += beat
        i += 1
    # 0–4: тиканье механизма, шаги по лестнице
    for k in range(13):
        click(fx, 0.2 + k * 0.3, 0.05, 1800 if k % 2 else 2300)
    for tp in (1.3, 2.0, 2.7):
        burst(fx, tp, 0.08, 0.12, lp=0.15)
    mb(fx, 2.0, 79, 0.06, tau=0.4)
    mb(fx, 2.25, 83, 0.06, tau=0.4)
    # 4–14: метроном Маятника и мел на каждый пункт
    tb = 4.0
    j = 0
    while tb < 13.8:
        click(fx, tb, 0.09, 2100 if j % 2 == 0 else 1600)
        tb += BEAT
        j += 1
    for a in PLAN_AT:
        for q in range(5):
            burst(fx, 4 + a + q * 0.17, 0.06, 0.11, lp=0.6)
        mb(fx, 4 + a + 0.05, 76, 0.07, tau=0.25)
    for m_ in (69, 72, 76, 81):
        mb(fx, 4 + PLAN_AT[4] + 0.95, m_, 0.06, tau=0.8)
    # 14–18: хлопок ладоней, «фф-ф», «тинь»
    for k in range(3):
        burst(fx, 14.35 + k * 0.32, 0.05, 0.14, lp=0.4)
    burst(fx, 15.8, 0.6, 0.06, lp=0.9)
    bell(fx, 16.65, 96, 0.08)
    # 18–22: скрип цепи, клетка спускается
    creak(fx, 18.4, 1.3)
    creak(fx, 19.9, 1.3, 0.05)
    for k in range(8):
        click(fx, 18.4 + k * 0.38, 0.03, 900)
    # 22–26: тиканье ускоряется
    for a in (0.5, 1.4, 2.1, 2.6, 3.0, 3.3, 3.55, 3.8):
        click(fx, 22 + a, 0.1, 2200)
    # 26–29: стопор входит в гнездо, рычаг — ЩЁЛК
    burst(fx, 26.85, 0.08, 0.12, lp=0.4)                       # хоп — Тик на ручке
    creak(fx, 27.1, 0.5, 0.05)
    click(fx, 27.6, 0.35, 1100)
    thump(fx, 27.6, 0.2)
    # 29–32: цепь рвётся, БДЫЩ, звон прутьев, хлоп дверцы
    for k in range(5):
        mb(fx, 29 + T_SNAP + k * 0.05, 96 - k, 0.05, tau=0.2)
    thump(fx, 29 + T_HIT, 0.7)
    burst(fx, 29 + T_HIT, 0.9, 0.18, lp=0.05)
    for m_, g in ((74, 0.12), (81, 0.09), (86, 0.07), (91, 0.05)):
        bell(fx, 29 + T_HIT + 0.02, m_, g)
    click(fx, 29 + T_HIT + 0.15, 0.3, 700)
    click(fx, 29 + T_HIT + 0.95, 0.25, 1500)                    # стопор в щеколде
    # 32–35: «тик-тик-так!» дразнилкой
    for j, m_ in enumerate((84, 84, 79, 84, 84, 79)):
        mb(fx, 32.2 + j * 0.42, m_, 0.13, tau=0.25)
    # 35–38: пауза, вопросительная нотка
    mb(fx, 36.1, 72, 0.06, tau=0.8)
    mb(fx, 36.5, 75, 0.06, tau=0.9)
    # 38–40: бубенец, торможение, «Р-Р-Р»
    for k in range(4):
        bell(fx, 38.05 + k * 0.12, 93, 0.05)
    burst(fx, 38.4, 0.5, 0.1, lp=0.25)
    growl(fx, 38.85, 0.9)
    music = R.reverb(music)
    mix = music * 0.9 + fx
    tt = np.arange(n) / SR
    mix *= np.minimum(1, tt / 0.1) * np.clip((DUR - tt) / 0.5, 0, 1)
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
        outdir = Path(tempfile.gettempdir()) / 'cage_stills'
        outdir.mkdir(exist_ok=True)
        for s in args.stills.split(','):
            p = outdir / f'still_{float(s):05.2f}.png'
            render(float(s)).save(p)
            print(p)
        return
    total = int(DUR * FPS)
    work = Path(tempfile.mkdtemp(prefix='cage_'))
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
    print(f'[cage] готово: {out} ({out.stat().st_size / 1e6:.1f} МБ)')


if __name__ == '__main__':
    main()
