#!/usr/bin/env python3
"""Тизер «23:59» (output/teaser.mp4, 30 с): живой комикс из 8 картинок docs/trailer/teaser/t01…t08.

Раскадровка — docs/trailer/TEASER.md. Без спойлеров: ни Духа, ни кота, ни экспресса, ни финала.
Надписи, иней, висящий снег, свет окна, «!», затемнения и звук — кодом; общие функции — из render_intro.
Музыка — mus_menu («Wintery Loop», CC0).

    python3 tools/trailer/render_teaser.py                 # → output/teaser.mp4
    python3 tools/trailer/render_teaser.py --stills 2,12,23 # кадры PNG в /tmp/teaser_stills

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
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'tools/cutscenes'))
import render_intro as R                                    # noqa: E402
from render_intro import (Cam, blit, clamp, lerp, seg, ease_io, ease_out, back, hashf,  # noqa: E402
                          put_img, sfx_word, pop, shake, tint, vignette, caption_plate)

R.SRC = ROOT / 'docs/trailer/teaser'
OUT = ROOT / 'output/teaser.mp4'
MUSIC = ROOT / 'public/assets/audio/music/mus_menu.ogg'
W, H, FPS = R.W, R.H, R.FPS
OUT_W, OUT_H = R.OUT_W, R.OUT_H
DUR = 30.0
SR = R.SR

SHOTS: list = []


def shot(start: float, dur: float):
    def reg(fn):
        SHOTS.append((start, dur, fn))
        return fn
    return reg


# ------------------------------------------------------------------ точки на картинках (пиксели исходников)
CLOCK_C = (768, 483)                 # t01: центр циферблата
TICKS = (0.7, 1.5, 2.3, 3.1, 3.9)    # t01: удары секунд; последний — гулкий, стрелка замирает
WINDOW = (878, 443, 1083, 652)       # t03: большое окно Ксюши (арка)
WIN_C = (980, 548)
LAMP_HIDE = (880, 430, 1092, 860)    # t06: фонарный столб — за ним прячется Призрак М.
M_FEET = 842                         # t06: мостовая у столба
TITLE_AT = 21.2                      # с от начала ролика: «Операция: Новый год»


R._IMGS['__m'] = Image.open(ROOT / 'public/assets/img/characters/m_shadow_peek.png').convert('RGBA')


@lru_cache(maxsize=None)
def glow(color: tuple, size: int) -> Image.Image:
    yy, xx = np.mgrid[0:size * 2, 0:size * 2].astype(np.float32)
    r = np.sqrt((xx - size) ** 2 + (yy - size) ** 2) / size
    a = np.clip(1 - r, 0, 1) ** 2.2 * 255
    return Image.fromarray(np.dstack([np.full_like(a, color[0]), np.full_like(a, color[1]),
                                      np.full_like(a, color[2]), a]).astype(np.uint8))


def add_glow(f, color, x, y, r, amount):
    if amount > 0.01:
        put_img(f, glow(tuple(color), 128), x, y, r / 128, alpha=clamp(amount))


@lru_cache(maxsize=None)
def blurred(name: str, radius: int, dim: float, warm: bool = False) -> str:
    a = np.array(R.src(name).filter(ImageFilter.GaussianBlur(radius))).astype(np.float32)
    a[..., :3] *= dim
    if warm:
        a[..., :3] = a[..., :3] * np.array([1.1, 0.95, 0.8]) + np.array([18, 6, 0])
    key = f'__blur_{name}_{radius}_{dim}_{warm}'
    R._IMGS[key] = Image.fromarray(a.clip(0, 255).astype(np.uint8))
    return key


@lru_cache(maxsize=None)
def cold(name: str) -> str:
    """Город замер: обесцвеченный, сине-серый и темнее."""
    a = np.array(R.src(name)).astype(np.float32)
    rgb = a[..., :3]
    lum = rgb @ np.array([0.3, 0.55, 0.15])
    a[..., :3] = lum[..., None] * np.array([0.62, 0.72, 0.95]) + np.array([8, 14, 34])
    key = f'__cold_{name}'
    R._IMGS[key] = Image.fromarray(a.clip(0, 255).astype(np.uint8))
    return key


def hanging_snow(f, cam, n, seed, area, t, size=1.0):
    """Снежинки висят в воздухе (время стоит): привязаны к фону, только мерцают."""
    u0, v0, u1, v1 = area
    layer = Image.new('RGBA', f.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for i in range(n):
        x, y = cam.pt(lerp(u0, u1, hashf(seed + i * 3.7)), lerp(v0, v1, hashf(seed + i * 5.3)))
        if not (-20 < x < f.width + 20 and -20 < y < f.height + 20):
            continue
        r = (1.6 + 3.4 * hashf(seed + i * 1.3)) * size * cam.s / 1.2
        tw = 0.6 + 0.4 * math.sin(t * 2.2 + i * 1.7) ** 2
        d.ellipse((x - r, y - r, x + r, y + r), fill=(235, 245, 255, int(225 * tw)))
    f.alpha_composite(layer.filter(ImageFilter.GaussianBlur(0.7)))


def frost_rim(f, amount):
    if amount > 0.01:
        put_img(f, R.frost_overlay(W, H), W / 2, H / 2, 1.0, alpha=amount)


def plate(f, text, t, a, b, x=90, y=H - 90):
    """Плашка рассказчика внизу слева: выезжает и уходит."""
    if not (a <= t < b):
        return
    k = ease_out(seg(t, a, a + 0.35))
    out = seg(t, b - 0.3, b)
    put_img(f, caption_plate(text), x - (1 - k) * 60, y, 1.0, alpha=min(k * 1.6, 1) * (1 - out), anchor=(0, 1))


@lru_cache(maxsize=None)
def balloon(sym: str) -> Image.Image:
    w, h = 190, 170
    im = Image.new('RGBA', (w + 20, h + 60), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.polygon([(70, h - 10), (100, h - 10), (52, h + 48)], fill=(30, 16, 24, 255))
    d.ellipse((6, 6, w + 6, h + 4), fill=(30, 16, 24, 255))
    d.ellipse((14, 14, w - 2, h - 4), fill=(255, 252, 240, 255))
    d.polygon([(76, h - 16), (96, h - 16), (60, h + 32)], fill=(255, 252, 240, 255))
    word = sfx_word(sym, 120, fill=(250, 90, 60))
    im.alpha_composite(word, (int((w + 20 - word.width) / 2), int((h - word.height) / 2) + 4))
    return im


@lru_cache(maxsize=None)
def speed_lines(seed: int) -> Image.Image:
    """Лучи комикса от центра — удар в такт."""
    im = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    cx, cy = W / 2, H / 2
    for i in range(70):
        a = 2 * math.pi * hashf(seed + i * 2.3)
        r0 = 520 + 260 * hashf(seed + i * 4.1)
        w = 0.012 + 0.02 * hashf(seed + i * 1.7)
        pts = [(cx + math.cos(a) * r0, cy + math.sin(a) * r0),
               (cx + math.cos(a - w) * 1800, cy + math.sin(a - w) * 1800),
               (cx + math.cos(a + w) * 1800, cy + math.sin(a + w) * 1800)]
        d.polygon(pts, fill=(255, 246, 220, 110))
    return im


def kick(t, at, amp=1.0):
    """Короткий «удар камеры» в такт: масштаб 1 → 1+amp*0.06 → 1."""
    if t < at:
        return 0.0
    k = t - at
    return amp * 0.06 * math.exp(-k * 9) * (1 if k < 0.6 else 0)


# ------------------------------------------------------------------ кадры
@shot(0.0, 5.0)
def s01_clock(f, t):
    jolt = sum(math.exp(-(t - a) * 18) * (1 if t >= a else 0) for a in TICKS)
    z = lerp(1.0, 1.55, ease_io(seg(t, 0, 5.0))) * (1 + 0.006 * jolt)
    sh = shake(t, TICKS[-1], 0.6, 7)
    cam = Cam(f, 't01_clock_face', CLOCK_C[0] / 1536, lerp(0.5, CLOCK_C[1] / 1024, seg(t, 0, 3)), z, sh)
    cam.draw_bg()
    for a in TICKS[:-1]:
        sc, al = pop(t, a, 0.55)
        x, y = cam.pt(CLOCK_C[0] + 330, CLOCK_C[1] - 250)
        put_img(f, sfx_word('тик', 64, fill=(230, 240, 255)), x, y, sc * 0.8, rot=10, alpha=al * 0.9)
    sc, al = pop(t, TICKS[-1], 1.05)
    put_img(f, sfx_word('ТИК!', 120, fill=(200, 230, 255)), W * 0.78, H * 0.26, sc, rot=-8, alpha=al)
    frost_rim(f, 0.5 * ease_io(seg(t, 0.4, 4.6)))
    tint(f, (40, 70, 140), 0.18 * seg(t, TICKS[-1], 4.6))
    f.alpha_composite(vignette(W, H, 0.55))
    plate(f, '31 декабря. 23:59', t, 1.0, 4.85)
    tint(f, (0, 0, 0), 1 - seg(t, 0, 0.7))


@shot(5.0, 5.5)
def s02_square(f, t):
    k = ease_io(seg(t, 0, 5.5))
    cam = Cam(f, 't02_square_frozen', lerp(0.33, 0.67, k), 0.56, 1.22)
    cam.draw_bg()
    hanging_snow(f, cam, 220, 11, (0, 0, 1536, 900), t)
    tint(f, (40, 70, 140), 0.14)
    frost_rim(f, 0.35)
    f.alpha_composite(vignette(W, H, 0.5))
    plate(f, 'Время остановилось', t, 0.6, 5.3)
    tint(f, (0, 0, 0), 1 - seg(t, 0, 0.25))


@lru_cache(maxsize=None)
def window_mask() -> Image.Image:
    """Стекло окна t03 (прямоугольник с полукруглым верхом) — для тёплого света."""
    x0, y0, x1, y1 = WINDOW
    m = Image.new('L', (1536, 1024), 0)
    d = ImageDraw.Draw(m)
    r = (x1 - x0) / 2
    d.ellipse((x0, y0, x1, y0 + 2 * r), fill=255)
    d.rectangle((x0, y0 + r, x1, y1), fill=255)
    return m.filter(ImageFilter.GaussianBlur(3))


@lru_cache(maxsize=None)
def lit_house() -> str:
    """t03 с зажжённым окном: тёплый свет за стеклом, рама остаётся тёмной."""
    im = R.src('t03_house_window')
    a = np.array(im).astype(np.float32)
    m = np.array(window_mask()).astype(np.float32)[..., None] / 255
    lum = a[..., :3] @ np.array([0.3, 0.55, 0.15])
    # светится синее стекло; коричневые рамы и переплёт остаются
    glass = np.clip((a[..., 2] - a[..., 0] - 4) / 24, 0, 1)[..., None]
    yy = np.linspace(0, 1, a.shape[0])[:, None, None]
    warm = np.array([255, 196, 96]) * (0.9 + 0.1 * yy) + np.array([0, -20, -30]) * yy
    tex = (lum[..., None] / 60).clip(0.75, 1.15)               # фактура стекла (отражения) сохраняется
    a[..., :3] = a[..., :3] * (1 - m * glass * 0.92) + warm * tex * m * glass * 0.92
    R._IMGS['__lit_house'] = Image.fromarray(a.clip(0, 255).astype(np.uint8))
    return '__lit_house'


@lru_cache(maxsize=None)
def reveal_mask(radius: int) -> Image.Image:
    yy, xx = np.mgrid[0:1024, 0:1536].astype(np.float32)
    d = np.sqrt((xx - WIN_C[0]) ** 2 + (yy - WIN_C[1]) ** 2)
    a = np.clip((radius - d) / 180, 0, 1) * 255
    return Image.fromarray(a.astype(np.uint8))


@shot(10.5, 4.0)
def s03_window(f, t):
    on = 0.6                                                  # окно вспыхивает
    r = int(lerp(0, 1900, ease_out(seg(t, on + 0.15, on + 2.2))) // 20 * 20)
    base = R.src(cold('t03_house_window')).copy()
    if t >= on:
        base.paste(R.src(lit_house()), (0, 0), reveal_mask(r))
        flick = 1 if t > on + 0.25 else (0.4 + 0.6 * (math.sin(t * 90) > 0))
        win = Image.new('RGBA', base.size, (255, 200, 110, 0))
        win.putalpha(window_mask().point(lambda v: int(v * 0.25 * flick)))
        base.alpha_composite(win)
    cam = Cam(f, 't03_house_window', 0.58, 0.5, lerp(1.12, 1.2, ease_io(seg(t, 0, 4))))
    _blit_uncached(f, base, cam)
    if t >= on:
        x, y = cam.pt(*WIN_C)
        add_glow(f, (255, 190, 100), x, y, 420 * cam.s, 0.55 * seg(t, on, on + 0.3))
    frost_rim(f, 0.35 * (1 - seg(t, on, on + 2.0)))
    f.alpha_composite(vignette(W, H, 0.5))
    plate(f, 'Почти для всех', t, 1.3, 3.95)


def _blit_uncached(f, im, cam):
    """Картинка меняется каждый кадр — кладём мимо кэша R.scaled."""
    w, h = round(im.width * cam.s), round(im.height * cam.s)
    x, y = cam.pt(0, 0)
    f.alpha_composite(im.resize((w, h), Image.Resampling.BICUBIC).crop((-round(x), -round(y), -round(x) + W, -round(y) + H)))


@shot(14.5, 1.7)
def s04_loupe(f, t):
    blit(f, blurred('t03_house_window', 14, 0.55, True), W / 2, H / 2, 1.45 * (1 + kick(t, 0)), anchor=(0.55, 0.5))
    if t < 0.5:
        f.alpha_composite(speed_lines(4))
    k = ease_out(seg(t, 0, 0.35))
    z = lerp(0.82, 0.9, ease_io(seg(t, 0, 1.7))) * (1 + kick(t, 0.05, 0.6))
    blit(f, 't04_ksyusha_loupe', lerp(W * 0.42, W * 0.5, k), H + 20, z, anchor=(0.5, 1.0), rot=lerp(-4, 0, k))
    add_glow(f, (255, 245, 210), W * 0.5 + 300 * z, H - 790 * z, 140, 0.35 * math.sin(math.pi * seg(t, 0.3, 1.1)))
    f.alpha_composite(vignette(W, H, 0.4))
    tint(f, (255, 250, 235), 0.6 * (1 - seg(t, 0, 0.18)))


@shot(16.2, 1.4)
def s05_spitz(f, t):
    blit(f, blurred('t06_dark_lane', 12, 0.6), W / 2, H / 2, 1.5 * (1 + kick(t, 0)), anchor=(0.5, 0.6))
    if t < 0.4:
        f.alpha_composite(speed_lines(9))
    sniff = math.sin(t * 26) * 4 * (1 - seg(t, 0.6, 0.8))
    blit(f, 't05_spitz_sniff', W * 0.5 + sniff, H * 0.55, 1.02 * (1 + kick(t, 0.05, 0.5)))
    sc, al = pop(t, 0.62, 0.8)
    put_img(f, balloon('!'), W * 0.66, H * 0.17, sc * 0.95, alpha=al)
    R.snow(f, t + 3, 60, 17, speed=0.6)
    f.alpha_composite(vignette(W, H, 0.4))
    tint(f, (255, 250, 235), 0.5 * (1 - seg(t, 0, 0.15)))


@shot(17.6, 2.4)
def s06_lane(f, t):
    cam = Cam(f, 't06_dark_lane', 0.62, 0.55, lerp(1.25, 1.33, ease_io(seg(t, 0, 2.4))) * (1 + kick(t, 0, 0.5)))
    cam.draw_bg(mode='dark')
    x, y = cam.pt(1025, 330)
    add_glow(f, (255, 200, 110), x - 80 * cam.s, y, 260 * cam.s, 0.4 + 0.05 * math.sin(t * 13))
    # Призрак М. выглядывает из-за столба и прячется обратно
    out = ease_out(seg(t, 0.35, 0.8)) * (1 - ease_io(seg(t, 1.35, 1.65)))
    if out > 0.01:
        layer = f.copy()
        cam_l = Cam(layer, 't06_dark_lane', cam.u / cam.w, cam.v / cam.h, cam.s / max(W / cam.w, H / cam.h))
        cam_l.ox, cam_l.oy = cam.ox, cam.oy
        cam_l.put('__m', lerp(985, 1150, out), M_FEET, 360, anchor=(0.5, 1.0))
        # столб поверх фигуры: возвращаем пиксели кадра в зоне столба
        x0, y0 = cam.pt(LAMP_HIDE[0], LAMP_HIDE[1])
        x1, y1 = cam.pt(LAMP_HIDE[2], LAMP_HIDE[3])
        box = (max(0, int(x0)), max(0, int(y0)), min(W, int(x1)), min(H, int(y1)))
        layer.paste(f.crop(box), box[:2])
        f.paste(layer)
    plate(f, 'Кто украл полночь?', t, 0.9, 2.4)
    f.alpha_composite(vignette(W, H, 0.55))
    tint(f, (255, 250, 235), 0.35 * (1 - seg(t, 0, 0.12)))


TITLE = 'Операция: Новый год'


@shot(20.0, 10.0)
def s07_town(f, t):
    rise = ease_io(seg(t, 0, 5.5))
    cam = Cam(f, 't07_town_ledge', 0.56, lerp(0.72, 0.5, rise), lerp(1.3, 1.05, rise))
    cam.draw_bg()
    x, y = cam.pt(915, 518)
    add_glow(f, (255, 210, 120), x, y, 200 * cam.s, 0.35 + 0.15 * math.sin(t * 2.2))
    R.snow(f, t, 90, 5, speed=0.45)                               # снег снова падает
    # Ксюша со шпицем — передний план, чуть отстаёт от камеры (параллакс)
    blit(f, 't08_ksyusha_spitz_back', W * 0.19, H + lerp(300, 140, rise), 0.68, anchor=(0.5, 1.0))
    f.alpha_composite(vignette(W, H, 0.45))
    tl = t - (TITLE_AT - 20.0)
    if tl >= 0:
        k = seg(tl, 0, 0.55)
        s = lerp(0.2, 1.0, back(k, 2.6)) if k < 1 else 1.0 + 0.012 * math.sin(tl * 3)
        al = min(1, k * 3) * (1 - seg(t, 8.9, 9.3))
        word = sfx_word(TITLE, 118, fill=(255, 226, 140))
        put_img(f, word, W * 0.64, H * 0.2, s * min(1, (W * 0.66) / word.width), rot=-3 * (1 - k), alpha=al)
    # «Скоро!» — в последней трети, кадр притемняется
    tint(f, (8, 6, 22), 0.45 * seg(t, 5.5, 6.3))
    sc, al = pop(t, 6.0, 3.3)
    put_img(f, sfx_word('Скоро!', 150, fill=(255, 246, 220)), W * 0.64, H * 0.47, sc, rot=-6, alpha=al)
    k2 = ease_out(seg(t, 6.6, 7.1))
    if t >= 6.6:
        put_img(f, caption_plate('Только для одной сыщицы'), W * 0.64, H * 0.68 + (1 - k2) * 40, 1.0,
                alpha=k2 * (1 - seg(t, 8.9, 9.3)))
    tint(f, (0, 0, 0), seg(t, 8.9, 9.3))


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
            print(f'[teaser] кадр {n}', flush=True)
    proc.stdin.close()
    proc.wait()
    if proc.returncode:
        raise RuntimeError(f'ffmpeg chunk {idx} failed')
    return path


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

    for a in TICKS[:-1]:
        put(fx, a, tick, 0.55)
    put(fx, TICKS[-1], tick, 0.9)
    R.bell(fx, TICKS[-1] + 0.02, 38, 0.35)                     # последний «тик» — гулкий
    R.drone(fx, TICKS[-1], 10.6, 33, 0.05)
    R.wind(fx, 5.0, 10.6, 0.03)
    for tb, m in ((6.2, 103), (7.4, 106), (8.8, 101)):        # звон льда
        R.music_box(fx, tb, m, 0.06, tau=0.9)
    # музыка: вступает с окном, обрывается перед «Скоро!»
    mus = R.load_audio(MUSIC)
    a0, a1 = 10.5, 25.5
    seg_ = mus[:int((a1 - a0) * SR)].copy()
    tt = np.arange(len(seg_)) / SR
    seg_ *= np.minimum(1, tt / 0.8) * np.clip((len(seg_) / SR - tt) / 0.12, 0, 1)
    put(music, a0, seg_, 0.95)
    for tb in (14.5, 16.2, 17.6):                             # удары
        R.noise_burst(fx, tb, 0.25, 0.7, lp=0.04)
        R.bell(fx, tb, 31, 0.25)
    for tb in (16.45, 16.6, 16.75):
        R.bell(fx, tb, 100, 0.05)                             # бубенчик шпица
    R.noise_burst(fx, 18.0, 0.5, 0.12, lp=0.1)                # шорох
    R.bell(fx, TITLE_AT, 72, 0.22)
    R.bell(fx, TITLE_AT + 0.04, 79, 0.16)
    R.music_box(fx, 26.0, 84, 0.12, tau=1.2)
    put(fx, 29.35, tick, 0.8)                                 # одинокий «тик» в чёрном
    mix = R.reverb(music * 0.9) * 0.85 + R.reverb(fx)
    tt = np.arange(n) / SR
    mix *= np.clip((DUR - tt) / 0.3, 0, 1)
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
        print('[teaser] внимание: нет fonttools/brotli, плашки будут шрифтом Pangolin', file=sys.stderr)
    if args.stills:
        outdir = Path(tempfile.gettempdir()) / 'teaser_stills'
        outdir.mkdir(exist_ok=True)
        for s in args.stills.split(','):
            p = outdir / f'still_{float(s):05.2f}.png'
            render(float(s)).save(p)
            print(p)
        return
    total = int(DUR * FPS)
    work = Path(tempfile.mkdtemp(prefix='teaser_'))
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
                    '-vf', f'scale={OUT_W}:{OUT_H}:flags=lanczos', '-c:v', 'libx264', '-preset', 'slow', '-crf', '26',
                    '-tune', 'animation', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-level', '4.1', '-g', str(FPS * 2),
                    '-c:a', 'aac', '-b:a', '128k', '-ac', '2', '-shortest', '-movflags', '+faststart', str(out)], check=True)
    shutil.rmtree(work, ignore_errors=True)
    print(f'[teaser] готово: {out} ({out.stat().st_size / 1e6:.1f} МБ)')


if __name__ == '__main__':
    main()
