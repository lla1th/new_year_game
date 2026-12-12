#!/usr/bin/env python3
"""Ролик «Свет на ярмарке» (fair_lights.mp4): живой комикс из картинок docs/cutscenes/fair_lights/.

Раскадровка — docs/cutscenes/CUTSCENES.md §2, картинки — FAIR_LIGHTS_CHATGPT.md. Свечение, искры, огонёк по проводу,
волна света, иней на Нике, пузыри и звук делаются здесь; общие функции берутся из render_intro.

    python3 tools/cutscenes/render_fair.py                # → public/assets/video/fair_lights.mp4
    python3 tools/cutscenes/render_fair.py --stills 1,5,9  # кадры PNG в /tmp/fair_stills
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
                          put_img, sfx_word, pop, shake, tint, vignette)

ROOT = R.ROOT
R.SRC = ROOT / 'docs/cutscenes/fair_lights'
OUT = ROOT / 'public/assets/video/fair_lights.mp4'
W, H, FPS = R.W, R.H, R.FPS
OUT_W, OUT_H = R.OUT_W, R.OUT_H
DUR = 21.0
SR = R.SR

SHOTS: list = []


def shot(start: float, dur: float):
    def reg(fn):
        SHOTS.append((start, dur, fn))
        return fn
    return reg


# ------------------------------------------------------------------ разметка картинок (пиксели исходников)
HOLE = (770, 455)               # f01: отверстие в пластине рубильника
RING = (768, 847)               # f02: центр кольца-оси рычага
SOCKETS = ((565, 480), (770, 480), (975, 480))   # f03: гнёзда генератора
SOCKET_R = 66                    # f03: радиус тёмной части гнезда
BULB_GLASS = ((405, 222), (1084, 222), (1763, 222))   # f04: центры колб
BULB_GLASS_R = 200
BULB_COLORS = ((255, 90, 70), (255, 196, 80), (110, 190, 255))
# f05: провод от генератора до щели в заборе
WIRE = [(262, 500), (256, 540), (290, 585), (400, 605), (550, 600), (700, 582), (800, 566), (875, 560), (960, 572),
        (1050, 588), (1150, 598), (1205, 562), (1300, 562), (1400, 590), (1500, 600), (1600, 586), (1700, 560),
        (1785, 538), (1880, 548), (1960, 540), (2040, 518), (2075, 503)]
SHED_LAMP = (72, 332)            # f05: лампа под жестяным абажуром на углу сарая
GEN5 = ((357, 446), (410, 446), (460, 446))      # f05: гнёзда генератора на общем плане


# ------------------------------------------------------------------ процедурные и подготовленные картинки
def _hand() -> Image.Image:
    """Рука с рычагом: обрез рукава справа уходит в темноту, чтобы не было видно края картинки."""
    a = np.array(R.src('f02_lever_hand')).astype(np.float32)
    xx = np.arange(a.shape[1], dtype=np.float32)
    ramp = np.clip((1330 - xx) / 220, 0, 1)[None, :]
    a[..., :3] *= (0.35 + 0.65 * ramp)[..., None]
    a[..., 3] *= np.clip((1400 - xx) / 140, 0, 1)[None, :]
    return Image.fromarray(a.clip(0, 255).astype(np.uint8))


def _bulb_disk(i: int, lit: bool) -> Image.Image:
    """Колба, видимая спереди из гнезда: круг из картинки f04; горящая — светлее, с белой нитью накала."""
    cx, cy = BULB_GLASS[i]
    r = BULB_GLASS_R
    im = R.src('f04_bulbs').crop((cx - r, cy - r, cx + r, cy + r))
    a = np.array(im).astype(np.float32)
    yy, xx = np.mgrid[0:2 * r, 0:2 * r].astype(np.float32)
    d = np.sqrt((xx - r) ** 2 + (yy - r) ** 2) / r
    a[..., 3] = np.where(d < 0.98, 255, 0)
    if lit:
        col = np.array(BULB_COLORS[i], np.float32)
        core = np.clip(1 - d / 0.55, 0, 1) ** 1.5
        a[..., :3] = lerp(a[..., :3] * 1.25 + col * 0.35, np.array([255, 250, 230], np.float32), core[..., None] * 0.9)
    return Image.fromarray(a.clip(0, 255).astype(np.uint8))


@lru_cache(maxsize=None)
def glow(color, r: int, strength: float = 1.0) -> Image.Image:
    """Мягкое сияние: радиальный градиент цвета."""
    s = r * 2
    yy, xx = np.mgrid[0:s, 0:s].astype(np.float32)
    d = np.sqrt((xx - r) ** 2 + (yy - r) ** 2) / r
    al = np.clip(1 - d, 0, 1) ** 2.2 * 255 * strength
    rgb = np.zeros((s, s, 3), np.float32) + np.array(color, np.float32)
    return Image.fromarray(np.dstack([rgb, al]).clip(0, 255).astype(np.uint8))


def add_glow(f, color, x, y, r, amount):
    """Сияние поверх кадра (почти сложение: светлое на тёмном)."""
    if amount <= 0.01:
        return
    put_img(f, glow(tuple(color), 128), x, y, r / 128, alpha=clamp(amount))


@lru_cache(maxsize=None)
def heart_balloon() -> Image.Image:
    w, h = 200, 175
    im = Image.new('RGBA', (w + 20, h + 60), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.polygon([(70, h - 10), (100, h - 10), (40, h + 48)], fill=(30, 16, 24, 255))
    d.ellipse((6, 6, w + 6, h + 4), fill=(30, 16, 24, 255))
    d.ellipse((14, 14, w - 2, h - 4), fill=(255, 252, 240, 255))
    d.polygon([(76, h - 16), (96, h - 16), (50, h + 32)], fill=(255, 252, 240, 255))
    hc = Image.new('RGBA', (400, 400), (0, 0, 0, 0))
    hd = ImageDraw.Draw(hc)
    for col, grow in (((40, 18, 30, 255), 14), ((235, 60, 80, 255), 0)):
        hd.ellipse((60 - grow, 70 - grow, 210 + grow, 220 + grow), fill=col)
        hd.ellipse((190 - grow, 70 - grow, 340 + grow, 220 + grow), fill=col)
        hd.polygon([(66 - grow, 170), (334 + grow, 170), (200, 345 + grow)], fill=col)
    hd.ellipse((100, 105, 150, 145), fill=(255, 180, 190, 255))
    hc = hc.resize((120, 120), Image.Resampling.LANCZOS)
    im.alpha_composite(hc, (int((w + 20 - 120) / 2) + 4, int((h - 120) / 2) + 2))
    return im


R._IMGS['__hand'] = _hand()
for _i in range(3):
    R._IMGS[f'__bulb{_i}'] = _bulb_disk(_i, False)
    R._IMGS[f'__bulb{_i}_lit'] = _bulb_disk(_i, True)


@lru_cache(maxsize=None)
def blurred_bg(name: str, radius: int, dim: float) -> str:
    im = R.src(name).filter(ImageFilter.GaussianBlur(radius))
    a = np.array(im).astype(np.float32)
    a[..., :3] *= dim
    key = f'__blur_{name}_{radius}'
    R._IMGS[key] = Image.fromarray(a.clip(0, 255).astype(np.uint8))
    return key


@lru_cache(maxsize=None)
def light_mask() -> np.ndarray:
    """Где картинка 7 отличается от 6 (свет), 0..1; волна света открывает 7 только там — остальное не дрожит."""
    a = np.asarray(R.src('f06_entrance_dark').convert('L')).astype(np.float32)
    b = np.asarray(R.src('f07_entrance_lit').convert('L')).astype(np.float32)
    m = np.clip((np.abs(b - a) - 4) / 30, 0, 1)
    im = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(6))
    return np.asarray(im).astype(np.float32) / 255


@lru_cache(maxsize=None)
def wire_path() -> tuple[np.ndarray, np.ndarray]:
    """Провод как ломаная с равным шагом: точки и накопленная длина."""
    pts = np.array(WIRE, np.float32)
    fine = []
    for (x0, y0), (x1, y1) in zip(pts[:-1], pts[1:]):
        n = max(2, int(math.hypot(x1 - x0, y1 - y0) / 6))
        for k in range(n):
            fine.append((lerp(x0, x1, k / n), lerp(y0, y1, k / n)))
    fine.append(tuple(pts[-1]))
    fine = np.array(fine, np.float32)
    seglen = np.sqrt(((fine[1:] - fine[:-1]) ** 2).sum(1))
    return fine, np.concatenate([[0], np.cumsum(seglen)])


def wire_at(k: float):
    pts, acc = wire_path()
    L = acc[-1] * clamp(k)
    i = int(np.searchsorted(acc, L))
    i = min(max(i, 1), len(pts) - 1)
    return pts[: i + 1], tuple(pts[i])


def sparks(f, x, y, t, t0, n, seed, spread=260, color=(255, 230, 140), size=1.0):
    """Искры разлетаются из точки и падают."""
    dt = t - t0
    if dt < 0 or dt > 1.2:
        return
    layer = Image.new('RGBA', f.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for i in range(n):
        ang = hashf(seed + i * 2.3) * math.tau
        sp = spread * (0.4 + 0.8 * hashf(seed + i * 4.1)) * size
        life = 0.45 + 0.6 * hashf(seed + i * 6.7)
        if dt > life:
            continue
        px = x + math.cos(ang) * sp * dt
        py = y + math.sin(ang) * sp * dt + 520 * dt * dt
        tx = px - math.cos(ang) * 22 * size
        ty = py - (math.sin(ang) * sp + 1040 * dt) * 0.05 * size
        al = int(255 * (1 - dt / life))
        d.line((tx, ty, px, py), fill=(*color, al), width=max(2, int(4 * size)))
        d.ellipse((px - 3 * size, py - 3 * size, px + 3 * size, py + 3 * size), fill=(255, 255, 230, al))
    f.alpha_composite(layer.filter(ImageFilter.GaussianBlur(0.8)))


def falling_snow(f, t, n, seed, start=None):
    """Снег: висит до start, потом снова падает (время пошло)."""
    tt = 0.0 if start is None else max(0.0, t - start)
    R.snow(f, tt, n, seed, speed=0.8)


# ------------------------------------------------------------------ кадры
# 1. Крупно: рука Ксюши на рубильнике — рывок вверх, искра, «ЩЁЛК!»
SNAP = 1.15


@shot(0.0, 3.0)
def s01_lever(f, t):
    sh = shake(t, SNAP, 0.45, 14)
    cam = Cam(f, 'f01_lever_wall', 0.5, 0.5, lerp(1.0, 1.06, ease_io(seg(t, 0, 3))), sh)
    cam.draw_bg()
    tint(f, (10, 14, 40), 0.25)
    # рычаг: внизу-справа, тянут вверх с усилием, рывок, отскок
    up = 30                                      # верхнее положение: наклон вправо, чтобы шарик ручки был в кадре
    # рука нарисована вместе с рычагом и поворачивается с ним: большой ход (было 140°) уводил плечо
    # из-под кадра слева вниз и потом вправо — Ксюша будто перепрыгивала. Низ — 100°: рука всё время справа внизу.
    down = 100
    if t < 0.35:
        rot = down
    elif t < SNAP - 0.1:
        rot = down - 8 * ease_io(seg(t, 0.35, SNAP - 0.1)) + math.sin(t * 60) * 1.2
    elif t < SNAP:
        rot = lerp(down - 8, up - 9, ease_in(seg(t, SNAP - 0.1, SNAP)))
    else:
        rot = up - 9 * (1 - ease_out(seg(t, SNAP, SNAP + 0.35))) + math.sin((t - SNAP) * 30) * 2 * (1 - seg(t, SNAP, SNAP + 0.5))
    hx, hy = cam.pt(*HOLE)
    s = cam.s * 0.72
    im = R.src('__hand')
    blit(f, '__hand', hx, hy, s, rot=rot, anchor=(RING[0] / im.width, RING[1] / im.height))
    # искра в оси и вспышка
    if t >= SNAP:
        k = seg(t, SNAP, SNAP + 0.5)
        add_glow(f, (255, 220, 150), hx, hy, 340 * (1 - k * 0.5), 1 - k)
        sparks(f, hx, hy, t, SNAP, 26, 3, spread=520)
        tint(f, (255, 240, 200), 0.35 * (1 - seg(t, SNAP, SNAP + 0.18)))
        # ток пошёл: тёплый отсвет на стене пульсирует
        add_glow(f, (255, 190, 110), hx, hy, 220, 0.25 * seg(t, SNAP + 0.4, SNAP + 0.9) * (0.7 + 0.3 * math.sin(t * 20)))
    sc, al = pop(t, SNAP + 0.03, 1.6)
    put_img(f, sfx_word('ЩЁЛК!', 150), W * 0.25, H * 0.3, sc, rot=-10, alpha=al)
    f.alpha_composite(vignette(W, H, 0.55))


# 2. Генератор: три лампочки вспыхивают по очереди, генератор вздрагивает и гудит
LIGHT_AT = (0.45, 1.0, 1.55)
HUM = 2.05


@shot(3.0, 3.0)
def s02_generator(f, t):
    hum = 0.0 if t < HUM else (6 * (1 - seg(t, HUM, HUM + 0.3)) + 1.6)
    sh = (math.sin(t * 83) * hum, math.cos(t * 71) * hum * 0.6)
    cam = Cam(f, 'f03_generator', 0.5, 0.47, lerp(1.02, 1.12, ease_io(seg(t, 0, 3))), sh)
    cam.draw_bg()
    tint(f, (10, 14, 40), 0.2 * (1 - seg(t, HUM, HUM + 0.6)))
    lit_n = sum(t >= a for a in LIGHT_AT)
    # тёплый отсвет на всём генераторе растёт с каждой лампой
    gx, gy = cam.pt(770, 520)
    add_glow(f, (255, 190, 120), gx, gy, 900, 0.12 * lit_n)
    for i, (u, v) in enumerate(SOCKETS):
        x, y = cam.pt(u, v)
        r = SOCKET_R * cam.s
        on = t >= LIGHT_AT[i]
        k = seg(t, LIGHT_AT[i], LIGHT_AT[i] + 0.25)
        sc = 1.0 + 0.12 * math.sin(math.pi * k) if on else 1.0
        blit(f, f'__bulb{i}', x, y, r / BULB_GLASS_R * sc)
        if on:
            flick = 0.92 + 0.08 * math.sin(t * 37 + i * 2)
            blit(f, f'__bulb{i}_lit', x, y, r / BULB_GLASS_R * sc, alpha=min(1.0, k * 3) * flick)
            add_glow(f, BULB_COLORS[i], x, y, r * (3.2 + 2.5 * (1 - k)), (0.55 + 0.6 * (1 - k)) * flick)
            add_glow(f, (255, 255, 240), x, y, r * 1.2, 0.5 * (1 - k))
            sparks(f, x, y, t, LIGHT_AT[i], 10, 11 + i * 7, spread=300, color=BULB_COLORS[i], size=0.8)
        sc2, al2 = pop(t, LIGHT_AT[i] + 0.02, 0.6 if i < 2 else 1.1)
        put_img(f, sfx_word('ДЗЫНЬ!', 80, fill=tuple(min(255, c + 60) for c in BULB_COLORS[i])),
                x, y - r - (170, 250, 170)[i], sc2, rot=(-8, 4, -4)[i], alpha=al2)
    # гул: дрожащие дуги по бокам
    if t >= HUM:
        layer = Image.new('RGBA', f.size, (0, 0, 0, 0))
        d = ImageDraw.Draw(layer)
        for side in (-1, 1):
            for j in range(3):
                ph = (t * 2.2 + j / 3) % 1
                cx = W / 2 + side * (560 + ph * 260)
                rr = 90 + ph * 80
                al = int(220 * (1 - ph) * seg(t, HUM, HUM + 0.2))
                a0 = -40 if side > 0 else 140
                d.arc((cx - rr, H * 0.5 - rr, cx + rr, H * 0.5 + rr), a0, a0 + 80, fill=(255, 238, 170, al), width=9)
        f.alpha_composite(layer)
        sc, al = pop(t, HUM + 0.05, 1.0)
        put_img(f, sfx_word('ВЖЖЖ…', 84), W * 0.5, H * 0.86, sc, alpha=al)
    f.alpha_composite(vignette(W, H, 0.5))


# 3. Огонёк бежит по проводу от сарая через двор к ярмарке; по пути загорается лампа на сарае
RUN = (0.35, 3.6)


@shot(6.0, 4.0)
def s03_wire(f, t):
    k = ease_io(seg(t, *RUN))
    _, (su, sv) = wire_at(k)
    cam = Cam(f, 'f05_backyard_wire', clamp(lerp(0.12, 1.0, seg(t, 0.2, 3.7)) ** 1.0), 0.5, 1.12)
    cam.draw_bg()
    tint(f, (8, 12, 36), 0.22)
    # генератор в сарае уже горит
    for i, (u, v) in enumerate(GEN5):
        x, y = cam.pt(u, v)
        add_glow(f, BULB_COLORS[i], x, y, 70 * cam.s, 0.8 + 0.1 * math.sin(t * 30 + i))
    # лампа на углу сарая загорается в начале пути
    lamp = seg(t, 0.25, 0.4)
    if lamp > 0:
        x, y = cam.pt(*SHED_LAMP)
        flick = 1 if t > 0.75 else (0.4 + 0.6 * (math.sin(t * 70) > -0.2))
        add_glow(f, (255, 210, 130), x, y + 10 * cam.s, 260 * cam.s, 0.9 * lamp * flick)
        add_glow(f, (255, 250, 220), x, y, 40 * cam.s, lamp * flick)
    # провод за огоньком тепло светится
    if t >= RUN[0]:
        pts, _ = wire_at(k)
        scr = [cam.pt(float(u), float(v)) for u, v in pts]
        if len(scr) > 1:
            layer = Image.new('RGBA', f.size, (0, 0, 0, 0))
            d = ImageDraw.Draw(layer)
            d.line(scr, fill=(255, 190, 90, 150), width=int(26 * cam.s), joint='curve')
            glow_l = layer.filter(ImageFilter.GaussianBlur(14))
            d2 = ImageDraw.Draw(glow_l)
            d2.line(scr, fill=(255, 225, 150, 200), width=max(3, int(5 * cam.s)), joint='curve')
            f.alpha_composite(glow_l)
        x, y = cam.pt(su, sv)
        if t < RUN[1] + 0.2:
            add_glow(f, (255, 200, 110), x, y, 170, 0.9)
            add_glow(f, (255, 255, 235), x, y, 46, 1.0)
            sparks(f, x, y, t, t - 0.25, 6, int(t * 12) * 13, spread=220, size=0.6)
        else:                                      # огонёк нырнул за забор — там вспыхивает
            kk = seg(t, RUN[1] + 0.2, 4.0)
            add_glow(f, (255, 210, 130), x + 120, y - 120, 700, 0.6 * kk)
    f.alpha_composite(vignette(W, H, 0.5))


# 4. Вход ярмарки: гирлянды загораются волной слева направо — 6 → 7, снег снова падает
WAVE = (0.35, 2.4)


@lru_cache(maxsize=None)
def _entrance_lit_layer(q: int) -> Image.Image:
    """Картинка 7 с альфой «волна дошла до x»: q — положение фронта в 1/64 ширины."""
    m = light_mask()
    w = m.shape[1]
    front = q / 64 * (w + 700) - 350
    xx = np.arange(w, dtype=np.float32)
    ramp = np.clip((front - xx) / 350, 0, 1)
    # всё, что не изменилось, тоже открываем плавно — чтобы не было швов
    al = np.clip(m * 1.0 + 0.0, 0, 1) * ramp[None, :]
    lit = np.array(R.src('f07_entrance_lit'))
    lit[..., 3] = (al * 255).astype(np.uint8)
    return Image.fromarray(lit)


@shot(10.0, 4.0)
def s04_entrance(f, t):
    k = seg(t, *WAVE)
    cam = Cam(f, 'f06_entrance_dark', lerp(0.32, 0.5, ease_io(seg(t, 0, 4))), 0.5, lerp(1.12, 1.0, ease_io(seg(t, 0, 4))))
    cam.draw_bg()
    q = int(round(ease_in(k) * 0.35 * 64 + k * 0.65 * 64))
    if q > 0:
        key = f'__lit{q}'
        if key not in R._IMGS:
            R._IMGS[key] = _entrance_lit_layer(q)
        blit(f, key, *cam.pt(0, 0), cam.s, anchor=(0, 0))
    # гребень волны: короткая тёплая вспышка там, где свет только что включился
    if 0 < k < 1:
        front = (ease_in(k) * 0.35 + k * 0.65) * (2880 + 700) - 350
        x, y = cam.pt(front - 120, 330)
        add_glow(f, (255, 220, 140), x, y, 420, 0.35)
    falling_snow(f, t, 90, 5, start=WAVE[0] + 1.2)
    sc, al = pop(t, WAVE[1] - 0.1, 1.7)
    put_img(f, sfx_word('ВЖУХ!', 110), W * 0.78, H * 0.2, sc, rot=8, alpha=al)
    tint(f, (10, 14, 40), 0.18 * (1 - k))
    f.alpha_composite(vignette(W, H, 0.42))


# 5. Крупно: Ника оттаивает — иней тает, какао плещет, Ника ловит кружку, моргает и улыбается
MELT = (0.2, 1.7)
SMILE = 2.6


def nika_bg(f, t, dx=0.0):
    bgk = blurred_bg('f07_entrance_lit', 12, 0.8)
    blit(f, bgk, W / 2 + dx, H / 2, 1.25, anchor=(0.3, 0.5))


def steam(f, x, y, t, seed, n=4, scale=1.0):
    layer = Image.new('RGBA', f.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for i in range(n):
        ph = (t * 0.45 + i / n + hashf(seed + i)) % 1
        px = x + math.sin(ph * 5 + i) * 18 * scale + (i - n / 2) * 14 * scale
        py = y - ph * 170 * scale
        r = (14 + ph * 26) * scale
        d.ellipse((px - r, py - r, px + r, py + r), fill=(255, 250, 240, int(110 * math.sin(math.pi * ph))))
    f.alpha_composite(layer.filter(ImageFilter.GaussianBlur(8)))


@shot(14.0, 4.0)
def s05_nika(f, t):
    nika_bg(f, t, -t * 12)
    falling_snow(f, t + 4, 60, 9, start=0)
    melt = ease_io(seg(t, *MELT))
    jolt = math.sin(math.pi * seg(t, 1.55, 1.85)) * 1.0
    z = lerp(1.0, 1.04, ease_io(seg(t, 0, 4)))
    if t < SMILE:
        x, y = 980, H + 20
        s = 0.86 * z
        blit(f, 'f08_nika_catch', x, y - jolt * 14, s, rot=jolt * 1.5, anchor=(0.5, 1.0))
        blit(f, 'f08_nika_catch', x, y - jolt * 14, s, rot=jolt * 1.5, anchor=(0.5, 1.0), mode='frozen', alpha=1 - melt)
        # капли талой воды
        if 0 < melt < 1:
            layer = Image.new('RGBA', f.size, (0, 0, 0, 0))
            d = ImageDraw.Draw(layer)
            for i in range(14):
                ph = (t * 1.3 + hashf(i * 3.3)) % 1
                px = 640 + hashf(i * 7.1) * 700
                py = 220 + hashf(i * 5.7) * 500 + ph * 120
                d.ellipse((px - 5, py - 8, px + 5, py + 8), fill=(200, 235, 255, int(200 * (1 - ph) * math.sin(math.pi * melt))))
            f.alpha_composite(layer)
        steam(f, 1270, 560, t, 3, n=3, scale=0.9 * melt)
        sc, al = pop(t, 0.35, 1.3)
        put_img(f, sfx_word('пшшш…', 80, fill=(200, 235, 255)), 380, 260, sc, rot=-8, alpha=al)
        sc, al = pop(t, 1.6, 1.0)
        put_img(f, sfx_word('ПЛЮХ!', 112, fill=(225, 160, 110)), 1520, 300, sc, rot=10, alpha=al)
    else:
        k = seg(t, SMILE, SMILE + 0.25)
        sq = 1 + 0.04 * math.sin(math.pi * k)
        blit(f, 'f09_nika_smile', 980, H + 20, 0.86 * z, anchor=(0.5, 1.0), sy=sq, sx=2 - sq)
        steam(f, 1080, 470, t, 5, n=4, scale=1.0)
        tint(f, (255, 255, 255), 0.4 * (1 - seg(t, SMILE, SMILE + 0.15)))
    if melt < 1:
        put_img(f, R.frost_overlay(W, H), W / 2, H / 2, 1.0, alpha=0.6 * (1 - melt))
    f.alpha_composite(vignette(W, H, 0.4))


# 6. Стоп-кадр «через плечо»: Ксюша со шпицем (со спины) идут вглубь к какао-бару и машут, Ника за стойкой
#    улыбается им навстречу, пузырь с сердечком
COUNTER = (190, 652, 860, 800)   # f07: низкая стойка какао-бара — перекрывает Нику по пояс


@shot(18.0, 3.0)
def s06_meet(f, t):
    cam = Cam(f, 'f07_entrance_lit', 0.214, 0.5, lerp(1.26, 1.32, ease_io(seg(t, 0, 3))))
    cam.draw_bg()
    # Ника за стойкой, лицом к Ксюше; стойку перерисовываем поверх
    nx, ny = cam.pt(330, COUNTER[1] + 4)
    blit(f, 'f09_nika_smile', nx, ny, 0.34 * cam.s, anchor=(0.5, 0.8))
    if '__counter' not in R._IMGS:
        R._IMGS['__counter'] = R.src('f07_entrance_lit').crop(COUNTER)
    blit(f, '__counter', *cam.pt(COUNTER[0], COUNTER[1]), cam.s, anchor=(0, 0))
    falling_snow(f, t + 8, 80, 13, start=0)
    # Ксюша со шпицем на переднем плане спиной к нам идут вглубь влево, к Нике (на картинке 10 они уже идут влево)
    k = ease_out(seg(t, 0, 1.4))
    x = lerp(W + 260, 1330, k)
    sc = lerp(0.84, 0.74, k)
    bob = -abs(math.sin(t * 8)) * 10 * (1 - seg(t, 1.2, 1.5))
    blit(f, 'f10_ksyusha_spitz_back', x, H + 60 + bob, sc, anchor=(0.5, 1.0))
    hx, hy = cam.pt(330, 330)
    sc2, al = pop(t, 1.15, 9)
    put_img(f, heart_balloon(), hx + 150, hy - 70 + math.sin(t * 3) * 6, sc2 * 0.95, alpha=al)
    f.alpha_composite(vignette(W, H, 0.35))
    tint(f, (0, 0, 0), seg(t, 2.65, 3.0))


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
            print(f'[fair] кадр {n}', flush=True)
    proc.stdin.close()
    proc.wait()
    if proc.returncode:
        raise RuntimeError(f'ffmpeg chunk {idx} failed')
    return path


# ------------------------------------------------------------------ звук
def hum(buf, t0, t1, gain):
    """Гул мотора генератора: низкая пила с биением."""
    i0, i1 = int(t0 * SR), min(len(buf), int(t1 * SR))
    tt = np.arange(i1 - i0) / SR
    f0 = 55
    s = sum(np.sin(2 * np.pi * f0 * h * tt) / h for h in range(1, 7))
    s *= 0.75 + 0.25 * np.sin(2 * np.pi * 7 * tt)
    env = np.minimum(1, tt / 0.25) * np.minimum(1, (tt[-1] - tt) / 0.6)
    buf[i0:i1] += gain * env * s


def build_audio(path: Path):
    n = int(DUR * SR)
    music = np.zeros(n, np.float32)
    fx = np.zeros(n, np.float32)
    mb, bell, burst, drone, wind = R.music_box, R.bell, R.noise_burst, R.drone, R.wind
    # 0–3: тишина замёрзшей ярмарки, усилие, щелчок и треск искры
    wind(fx, 0, 6.5, 0.03)
    drone(music, 0, 3.2, 38, 0.05)
    burst(fx, SNAP, 0.06, 0.7, lp=0.7)
    burst(fx, SNAP + 0.04, 0.5, 0.25, lp=0.5)
    for i in range(10):
        burst(fx, SNAP + 0.05 + hashf(i * 3.1) * 0.6, 0.03, 0.18, lp=0.9)       # треск
    # 3–6: «дзынь-дзынь-дзынь» — три лампы, потом гул мотора
    for i, a in enumerate(LIGHT_AT):
        mb(fx, 3 + a, (88, 91, 96)[i], 0.2, tau=0.8)
        mb(fx, 3 + a + 0.01, (100, 103, 108)[i], 0.06, tau=0.5)
    hum(fx, 3 + HUM, 10.2, 0.05)
    burst(fx, 3 + HUM, 0.3, 0.3, lp=0.15)
    # 6–10: нарастающий звон за огоньком
    for j in range(14):
        tb = 6.35 + j * 0.24
        mb(music, tb, 72 + (0, 4, 7, 12, 4, 7, 12, 16, 7, 12, 16, 19, 16, 24)[j], 0.06 + j * 0.006, tau=0.6)
    burst(fx, 9.8, 0.4, 0.25, lp=0.2)
    # 10–18: весёлая ярмарочная тема (вальс-карусель)
    beat = 60 / 150
    mel = (76, 79, 84, 83, 79, 76, 77, 81, 84, 83, 81, 77, 76, 79, 84, 88, 86, 84, 83, 79, 81, 83, 84, 84)
    bass = (48, 43, 41, 43, 48, 43, 41, 43)
    tb = 10.35
    i = 0
    while tb < 17.9:
        mb(music, tb, mel[i % len(mel)], 0.16, tau=0.7)
        if i % 3 == 0:
            mb(music, tb, bass[(i // 3) % 8] - 12, 0.2, tau=0.5)
        else:
            mb(music, tb, bass[(i // 3) % 8] + 7, 0.05, tau=0.3)
        tb += beat
        i += 1
    for tb in (10.6, 11.2, 11.8, 12.4):
        mb(fx, tb, 96 + (tb * 10) % 5, 0.05, tau=0.4)                         # огоньки
    # 14–18: шипение тающего инея, «плюх»
    burst(fx, 14.3, 1.5, 0.07, lp=0.95)
    burst(fx, 15.6, 0.18, 0.35, lp=0.08)
    # 18–21: тёплый аккорд
    for m, g in ((60, 0.14), (64, 0.12), (67, 0.12), (72, 0.1), (76, 0.08)):
        mb(music, 18.05, m, g, tau=2.2)
    mb(music, 19.2, 84, 0.08, tau=1.5)
    bell(fx, 18.3, 100, 0.04)
    music = R.reverb(music)
    mix = music * 0.9 + fx
    tt = np.arange(n) / SR
    mix *= np.minimum(1, tt / 0.15) * np.clip((DUR - tt) / 0.8, 0, 1)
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
        outdir = Path(tempfile.gettempdir()) / 'fair_stills'
        outdir.mkdir(exist_ok=True)
        for s in args.stills.split(','):
            p = outdir / f'still_{float(s):05.2f}.png'
            render(float(s)).save(p)
            print(p)
        return
    total = int(DUR * FPS)
    work = Path(tempfile.mkdtemp(prefix='fair_'))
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
    print(f'[fair] готово: {out} ({out.stat().st_size / 1e6:.1f} МБ)')


if __name__ == '__main__':
    main()
