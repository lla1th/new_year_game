#!/usr/bin/env python3
"""Ролик «Звезда на ёлке» (star_tree.mp4): живой комикс из картинок docs/cutscenes/star_tree/.

Раскадровка — docs/cutscenes/CUTSCENES.md §8, картинки — STAR_TREE_CHATGPT.md. Свечение звезды, лучи, волна света
по гирляндам, снег, искры, звуковые слова и звук делаются здесь; общие функции — render_intro и render_pryanya.

Последний план собран из слоёв игры bg_square_tree_t23: после ролика игра
показывает ёлку со звездой, Ксюшу у стремянки и Свету на бортике слева.

    python3 tools/cutscenes/render_star.py               # → public/assets/video/star_tree.mp4
    python3 tools/cutscenes/render_star.py --stills 1,5,9 # кадры PNG в /tmp/star_stills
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
import render_pryanya as P                                  # noqa: E402  (снег, искры, пузыри, звуки)
from render_intro import (Cam, blit, clamp, lerp, seg, ease_io, ease_out, ease_in, hashf,  # noqa: E402
                          put_img, sfx_word, panel, pop, tint, vignette, page_bg)

ROOT = R.ROOT
R.SRC = ROOT / 'docs/cutscenes/star_tree'
OUT = ROOT / 'public/assets/video/star_tree.mp4'
W, H, FPS = R.W, R.H, R.FPS
OUT_W, OUT_H = R.OUT_W, R.OUT_H
DUR = 22.0
SR = R.SR

SHOTS: list = []


def shot(start: float, dur: float):
    def reg(fn):
        SHOTS.append((start, dur, fn))
        return fn
    return reg


# ------------------------------------------------------------------ разметка картинок (пиксели исходников)
LADDER_FOOT = (283, 1290)      # t01: середина нижней ступени стремянки (передние стойки)
LADDER_TOP = (428, 600)        # t01: середина верхней площадки
KSY_H = 470                    # t01: рост Ксюши на стремянке, px
SPIRE_TOP = (350, 150)         # t01: макушка ёлки


# звезда в руке (t05) и на шпиле (t06) совмещаются по верхнему лучу и ширине звезды (замерено по золоту)
TIP5, W5 = (488, 55), 786          # t05: верхний луч звезды и её ширина
TIP6, W6 = (657.5, 56), 321        # t06: то же на шпиле
STAR6 = (497, 56, 818, 352)        # t06: рамка звезды с трубкой
STAR6_C = (657.5, 190)             # t06: центр звезды
K5 = W6 / W5                       # t05 → t06: масштаб
HAND_EDGE = ((316, 290), (322, 281), (333, 285), (350, 297), (366, 306), (382, 312), (412, 344),
             (560, 344), (560, 840), (290, 840), (290, 520), (320, 477), (299, 432), (297, 389),
             (323, 411), (325, 376), (320, 335), (314, 308))  # t05 в масштабе 560×840


def extend_sleeve(im: Image.Image) -> Image.Image:
    # У исходного слоя обрез рукава попадает внутрь кадра при совмещении со шпилем.
    seam = im.height - 110
    extended = Image.new('RGBA', (im.width, im.height + 300))
    extended.paste(im.crop((0, 0, im.width, seam)))
    tail = im.crop((0, seam, im.width, im.height))
    extended.paste(tail.resize((im.width, tail.height + 300), Image.Resampling.BICUBIC), (0, seam))
    return extended


@lru_cache(maxsize=None)
def hand_layers() -> tuple[str, str]:
    im = R.src('t05_hand_star').copy()
    holding = '__holding_star'
    R._IMGS[holding] = extend_sleeve(im)
    mask = Image.new('L', im.size, 0)
    ImageDraw.Draw(mask).polygon([(x * im.width / 560, y * im.height / 840) for x, y in HAND_EDGE], fill=255)
    alpha = np.minimum(np.array(im.getchannel('A')), np.array(mask.filter(ImageFilter.GaussianBlur(1))))
    im.putalpha(Image.fromarray(alpha))
    releasing = '__releasing_hand'
    R._IMGS[releasing] = extend_sleeve(im)
    return holding, releasing


@lru_cache(maxsize=None)
def lit(name: str) -> str:
    """Та же картинка с горящими гирляндами и шариками: золото и красное ярче, вокруг мягкое свечение."""
    im = R.src(name).convert('RGB')
    a = np.array(im).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    gold = (r > 150) & (g > 90) & (b < 120) & (r - b > 80)
    red = (r > 140) & (g < 90) & (b < 90)
    m = (gold | red).astype(np.float32)
    mi = Image.fromarray((m * 255).astype(np.uint8))
    halo = np.array(mi.filter(ImageFilter.GaussianBlur(14))).astype(np.float32) / 255
    out = a.copy()
    out = out * (1 - 0.5 * m[..., None]) + np.minimum(255, a * 1.45 + 40) * 0.5 * m[..., None]
    out += halo[..., None] * np.array([110, 80, 30], np.float32) * 0.9
    key = f'__lit_{name}'
    R._IMGS[key] = Image.fromarray(np.dstack([out.clip(0, 255), np.full(m.shape, 255, np.float32)]).astype(np.uint8))
    return key


@lru_cache(maxsize=None)
def blurred(name: str, radius: int, dim: float) -> str:
    im = R.src(name).filter(ImageFilter.GaussianBlur(radius))
    a = np.array(im).astype(np.float32)
    a[..., :3] *= dim
    key = f'__blur_{name}_{radius}_{dim}'
    R._IMGS[key] = Image.fromarray(a.clip(0, 255).astype(np.uint8))
    return key


def rays(f, x, y, r, rot, alpha, n=16, color=(255, 236, 170)):
    """Лучи звезды: веер мягких клиньев."""
    if alpha <= 0.01:
        return
    layer = Image.new('RGBA', f.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for i in range(n):
        a = math.radians(rot + i * 360 / n)
        ln = r * (0.75 + 0.25 * hashf(i * 3.3))
        w = math.radians(2.6)
        pts = [(x, y), (x + math.cos(a - w) * ln, y + math.sin(a - w) * ln),
               (x + math.cos(a + w) * ln, y + math.sin(a + w) * ln)]
        d.polygon(pts, fill=(*color, int(60 * alpha * (0.6 + 0.4 * hashf(i * 1.7)))))
    f.alpha_composite(layer.filter(ImageFilter.GaussianBlur(18)))


def star_glow(f, x, y, s, t, amount):
    if amount <= 0.01:
        return
    P.add_glow(f, (255, 210, 120), x, y, 420 * s, 0.55 * amount)
    rays(f, x, y, 520 * s, t * 12, amount)
    P.add_glow(f, (255, 250, 220), x, y, 130 * s, 0.95 * amount)


def lit_wave(f, cam, name, wave_y, soft=160):
    """Горящая версия поверх обычной выше волны: всё, что выше wave_y (пиксели исходника), уже зажглось."""
    layer = Image.new('RGBA', f.size, (0, 0, 0, 0))
    blit(layer, lit(name), *cam.pt(0, 0), cam.s, anchor=(0, 0))
    y0 = cam.pt(0, wave_y)[1]
    yy = np.arange(f.height, dtype=np.float32)
    col = np.clip((y0 - yy) / (soft * cam.s), 0, 1)
    al = np.array(layer.getchannel('A')).astype(np.float32) * col[:, None]
    layer.putalpha(Image.fromarray(al.astype(np.uint8)))
    f.alpha_composite(layer)


# ------------------------------------------------------------------ кадры
# 1. Ёлка во весь рост: камера ползёт снизу вверх до пустой макушки
@shot(0.0, 4.0)
def s01_tree(f, t):
    cy = lerp(0.8, 0.22, ease_io(seg(t, 0.2, 3.8)))
    cam = Cam(f, 't01_tree_tall', 0.5, cy, 1.0)
    cam.draw_bg()
    # пустой шпиль: маленький вопрос в искорке
    sx, sy = cam.pt(*SPIRE_TOP)
    ph = seg(t, 3.0, 3.9)
    P.sparkle(f, sx, sy - 20, 26 * math.sin(math.pi * ph), math.sin(math.pi * ph))
    P.falling_snow(f, t, 60, alpha=0.7)
    f.alpha_composite(vignette(W, H, 0.4))


# 2. Подъём: Ксюша со звездой лезет по стремянке, шпиц внизу волнуется (вставка с «!»)
def climb_k(t):
    steps, dur = 4, 0.9
    i = min(steps, int(t / dur))
    fr = 0.0 if i >= steps else ease_io(seg(t - i * dur, 0.15, dur))
    return min(1.0, (i + fr) / steps)


@shot(4.0, 4.0)
def s02_climb(f, t):
    k = climb_k(t)
    fx = lerp(LADDER_FOOT[0], lerp(LADDER_FOOT[0], LADDER_TOP[0], 0.55), k)
    fy = lerp(LADDER_FOOT[1] + 10, lerp(LADDER_FOOT[1], LADDER_TOP[1], 0.55), k)
    cam = Cam(f, 't01_tree_tall', 0.45, (fy - KSY_H * 0.52) / 1536, 1.15)
    cam.draw_bg()
    bb = R.bbox('t02_ksyusha_climb')
    s = cam.s * KSY_H / (bb[3] - bb[1])
    x, y = cam.pt(fx, fy)
    sway = math.sin(t * 7) * 1.5
    blit(f, 't02_ksyusha_climb', x, y, s, rot=sway, anchor=R.banchor('t02_ksyusha_climb', 0.32, 1.0))
    sc, al = pop(t, 0.4, 1.0)
    put_img(f, sfx_word('скрип', 54), x - 260, y - 60, sc, rot=-8, alpha=al)
    sc, al = pop(t, 2.2, 1.0)
    put_img(f, sfx_word('скрип', 54), x - 240, y - 120, sc, rot=6, alpha=al)
    P.falling_snow(f, t + 4, 50, alpha=0.6)
    # вставка: шпиц внизу
    if t > 1.0:
        kk = ease_out(seg(t, 1.0, 1.35))
        pw, ph = 470, 440
        px, py = W - pw - 60 + (1 - kk) * 640, H - ph - 50
        ins = Image.new('RGBA', (pw, ph), (0, 0, 0, 255))
        Cam(ins, blurred('t01_tree_tall', 10, 0.7), 0.6, 0.86, 2.2).draw_bg()
        sb = R.bbox('t03_spitz_worry')
        shiver = math.sin(t * 38) * 2
        blit(ins, 't03_spitz_worry', pw * 0.5 + shiver, ph * 1.02, ph * 0.9 / (sb[3] - sb[1]),
             anchor=R.banchor('t03_spitz_worry', 0.5, 1.0))
        sc, al = pop(t, 1.5, 9.0)
        put_img(ins, sfx_word('!', 110, fill=(255, 236, 160)), pw * 0.8, ph * 0.2, sc, rot=10, alpha=al)
        d = ImageDraw.Draw(ins)
        d.rectangle((0, 0, pw - 1, ph - 1), outline=(250, 246, 232, 255), width=8)
        d.rectangle((8, 8, pw - 9, ph - 9), outline=(18, 10, 16, 255), width=3)
        f.alpha_composite(ins, (int(px), int(py)))
    f.alpha_composite(vignette(W, H, 0.4))


# 3. Верхушка: рука со звездой тянется к шпилю — ещё чуть-чуть — щёлк!
T_CLICK = 1.95


def hand_place(cam, t):
    """Экранная точка верхнего луча звезды в руке и масштаб руки."""
    reach = ease_out(seg(t, 0.15, 1.3))
    off = lerp(900, 34, reach) * (1 - ease_io(seg(t, 1.5, T_CLICK)))     # ещё чуть-чуть… и встала
    wob = math.sin(math.pi * seg(t, 1.25, 1.55)) * 10
    tx, ty = cam.pt(*TIP6)
    return tx + wob, ty + off, cam.s * K5


@shot(8.0, 3.0)
def s03_top(f, t):
    clicked = t >= T_CLICK
    jolt = math.sin(math.pi * seg(t, T_CLICK, T_CLICK + 0.25)) * 6
    cam = Cam(f, 't06_treetop_star' if clicked else 't04_treetop', STAR6_C[0] / 1536, 0.36,
              lerp(1.12, 1.2, seg(t, 0, 3)), shake=(0, jolt))
    cam.draw_bg()
    x, y, s = hand_place(cam, t)
    holding, releasing = hand_layers()
    im = R.src(holding)
    anchor = (TIP5[0] / im.width, TIP5[1] / im.height)
    if not clicked:
        blit(f, holding, x, y, s, anchor=anchor)
    else:
        # Звезда остаётся на шпиле, рука уходит своим слоем вниз.
        release = ease_in(seg(t, T_CLICK, T_CLICK + 0.58))
        if release < 1:
            blit(f, releasing, x + 110 * release, y + 850 * release, s, anchor=anchor)
        sc, al = pop(t, T_CLICK, 0.9)
        sx, sy = cam.pt(*STAR6_C)
        put_img(f, sfx_word('щёлк', 64), sx + 260, sy + 40, sc, rot=8, alpha=al)
        P.sparkle(f, sx, sy, 60 * math.sin(math.pi * seg(t, T_CLICK, T_CLICK + 0.5)),
                  math.sin(math.pi * seg(t, T_CLICK, T_CLICK + 0.5)))
    P.falling_snow(f, t + 8, 40, alpha=0.6)
    f.alpha_composite(vignette(W, H, 0.4))


# 4. Звезда загорается: вспышка, лучи, волна света бежит вниз по гирляндам
@shot(11.0, 3.0)
def s04_glow(f, t):
    cam = Cam(f, 't06_treetop_star', STAR6_C[0] / 1536, lerp(0.36, 0.5, ease_io(seg(t, 0.3, 3))),
              lerp(1.2, 1.0, ease_io(seg(t, 0.3, 3))))
    cam.draw_bg()
    wave = lerp(STAR6[3] - 40, 1300, ease_in(seg(t, 0.35, 2.4)))
    lit_wave(f, cam, 't06_treetop_star', wave)
    sx, sy = cam.pt(*STAR6_C)
    amt = ease_out(seg(t, 0.0, 0.3))
    star_glow(f, sx, sy, cam.s, t, amt)
    tint(f, (255, 245, 220), 0.55 * (1 - seg(t, 0.0, 0.35)) * (t > 0.02))
    sc, al = pop(t, 0.15, 1.6)
    put_img(f, sfx_word('ДЗЫНЬ!', 130, fill=(255, 236, 160)), W * 0.24, H * 0.24, sc, rot=-9, alpha=al)
    P.falling_snow(f, t + 11, 50, alpha=0.7)
    f.alpha_composite(vignette(W, H, 0.35))


# 5. Реакции: Света хлопает, шпиц прыгает, лицо Ксюши в тёплом свете
def pn_sveta(img, tl):
    Cam(img, blurred(lit('t09_square_final'), 9, 0.75), 0.3, 0.62, 2.4).draw_bg()
    bb = R.bbox('t07_sveta_clap')
    clap = abs(math.sin(tl * 9)) * 0.03
    blit(img, 't07_sveta_clap', img.width * 0.5, img.height * 1.0, img.height * 0.95 / (bb[3] - bb[1]),
         anchor=R.banchor('t07_sveta_clap', 0.5, 0.98), sx=1 - clap, sy=1 + clap * 0.5)
    for i, a in enumerate((0.3, 0.9, 1.5)):
        sc, al = pop(tl, a, 0.6)
        put_img(img, sfx_word('хлоп', 46), img.width * (0.25 + 0.5 * (i % 2)), img.height * (0.18 + 0.07 * i), sc,
                rot=(-8, 8, -4)[i], alpha=al)


def pn_spitz(img, tl):
    Cam(img, blurred(lit('t09_square_final'), 9, 0.75), 0.5, 0.7, 2.4).draw_bg()
    bb = R.bbox('t03_spitz_worry')
    hop = abs(math.sin(tl * 5.5)) * 90
    blit(img, 't03_spitz_worry', img.width * 0.5, img.height * 0.95 - hop, img.width * 0.78 / (bb[2] - bb[0]),
         anchor=R.banchor('t03_spitz_worry', 0.5, 1.0), sy=1 + 0.05 * math.sin(tl * 11))
    sc, al = pop(tl, 0.4, 9)
    put_img(img, sfx_word('тяв!', 60), img.width * 0.72, img.height * 0.16, sc, rot=10, alpha=al)


def pn_ksyusha(img, tl):
    Cam(img, blurred(lit('t06_treetop_star'), 10, 0.6), 0.45, 0.25, 1.6).draw_bg()
    bb = R.bbox('t08_ksyusha_proud')
    z = lerp(1.0, 1.05, seg(tl, 0, 4))
    blit(img, 't08_ksyusha_proud', img.width * 0.5, img.height, img.height * 0.98 / (bb[3] - bb[1]) * z,
         anchor=R.banchor('t08_ksyusha_proud', 0.5, 1.0))
    P.add_glow(img, (255, 215, 130), img.width * 0.6, -40, 520, 0.45)
    for i in range(3):
        ph = (tl * 0.6 + i / 3) % 1
        P.sparkle(img, img.width * (0.2 + 0.3 * i), img.height * (0.3 - 0.2 * ph), 18 * math.sin(math.pi * ph),
                  math.sin(math.pi * ph))


PAGE = (((40, 40, 560, 1000), 0.0, pn_sveta, (-1, 0)), ((640, 40, 540, 1000), 0.6, pn_spitz, (0, 1)),
        ((1220, 40, 660, 1000), 1.2, pn_ksyusha, (1, 0)))


@shot(14.0, 4.0)
def s05_page(f, t):
    f.alpha_composite(page_bg('warm'))
    for rect, at, fn, frm in PAGE:
        panel(f, rect, t, at, fn, frm=frm)


# 6. Общий план, как в игре: звезда горит над площадью, Ксюша у стремянки, Света у бортика
@lru_cache(maxsize=1)
def game_tree_layers():
    assets = ROOT / 'public/assets/img'
    layers = (
        ('__tree_game', 'backgrounds/bg_square_tree_t23.webp', None),
        ('__tree_star', 'props/prop_tree_star_lit.png', None),
        ('__tree_ladder', 'props/prop_stepladder.webp', None),
        ('__tree_seat', 'props/prop_clock_box_s.png', None),
        ('__tree_sveta', 'characters/sveta_sit_sheet.webp', (0, 0, 384, 512)),
        ('__tree_ksyusha', 'characters/ksyusha_full_side.png', None),
        ('__tree_spitz', 'characters/spitz_idle_sheet.webp', (0, 0, 256, 192)),
    )
    for key, path, frame in layers:
        im = Image.open(assets / path).convert('RGBA')
        R._IMGS[key] = im.crop(frame) if frame else im
    return (
        ('__tree_star', (788, 289), 0.33, 1, False),
        ('__tree_seat', (604, 832), 1.3, 1, False),
        ('__tree_sveta', (583, 858), 0.9, 378 / 384, True),
        ('__tree_ladder', (733, 865), 0.52, 1, False),
        ('__tree_ksyusha', (925, 890), 0.93, 378 / 384, True),
        ('__tree_spitz', (1016, 914), 0.95, 184 / 192, True),
    )


@shot(18.0, 4.0)
def s06_final(f, t):
    layers = game_tree_layers()
    zoom = lerp(1.35, 1.0, ease_io(seg(t, 0, 3.2)))
    cam = Cam(f, '__tree_game', lerp(788 / 1920, 0.5, ease_io(seg(t, 0, 3.2))),
              lerp(0.42, 0.5, ease_io(seg(t, 0, 3.2))), zoom)
    cam.draw_bg()
    for key, (x, y), scale, anchor_y, flip in layers:
        blit(f, key, *cam.pt(x, y), cam.s * scale, anchor=(0.5, anchor_y), flip=flip)
    x, y = cam.pt(788, 260)
    star_glow(f, x, y, cam.s * 0.32, t + 3, 0.9)
    P.falling_snow(f, t + 18, 60, alpha=0.6)
    f.alpha_composite(vignette(W, H, 0.3))
    tint(f, (0, 0, 0), seg(t, 3.65, 4.0))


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
            print(f'[star] кадр {n}', flush=True)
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
    # 0–8: тихая торжественная тема (соль мажор), звон шариков
    mel = (67, 71, 74, 79, 78, 74, 76, 71, 72, 76, 79, 83, 81, 78, 79, None)
    for i, m_ in enumerate(mel * 2):
        tb = 0.2 + i * 0.36
        if tb > 7.9:
            break
        if m_:
            mb(music, tb, m_, 0.09, tau=0.5)
        if i % 4 == 0:
            mb(music, tb, (43, 47, 48, 50)[(i // 4) % 4], 0.11, tau=0.9)
    for a in (0.8, 2.3, 3.4):
        bell(fx, a, 100 + int(hashf(a) * 3), 0.025)
    # 4–8: скрип ступенек
    for j in range(4):
        tb = 4.15 + j * 0.9
        burst(fx, tb, 0.25, 0.07, lp=0.12)
        P.whistle(fx, tb + 0.05, 0.22, 340 - j * 20, 260, 0.03)
    # 8–11: тянется… щёлк
    P.whistle(fx, 9.3, 0.6, 500, 700, 0.02)
    burst(fx, 8 + T_CLICK, 0.04, 0.16, lp=0.7)
    bell(fx, 8 + T_CLICK + 0.02, 103, 0.06)
    # 11–14: ДЗЫНЬ, нарастающий аккорд, гирлянды зажигаются
    bell(fx, 11.15, 91, 0.22)
    bell(fx, 11.17, 98, 0.14)
    for j, m_ in enumerate((67, 71, 74, 79, 83, 86, 91)):
        mb(music, 11.3 + j * 0.28, m_, 0.08, tau=1.2)
        bell(fx, 11.4 + j * 0.3, 96 + (j % 3) * 3, 0.03)
    # 14–18: хлопки, «тяв», колокольчики
    for a in (14.3, 14.55, 14.9, 15.15, 15.5):
        burst(fx, a, 0.05, 0.12, lp=0.5)
    P.whistle(fx, 15.0, 0.18, 900, 1300, 0.04)
    mel2 = (79, 83, 86, 83, 84, 81, 79, 78, 79, None, 86, 84, 83, 81, 79, None)
    for i, m_ in enumerate(mel2):
        if m_:
            mb(music, 14.1 + i * 0.24, m_, 0.08, tau=0.3)
    # 18–22: тёплый аккорд
    for m_, g in ((43, 0.1), (50, 0.1), (55, 0.09), (59, 0.08), (62, 0.07), (67, 0.06)):
        mb(music, 18.1, m_, g, tau=2.6)
    bell(fx, 18.8, 98, 0.05)
    bell(fx, 19.9, 103, 0.04)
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
        outdir = Path(tempfile.gettempdir()) / 'star_stills'
        outdir.mkdir(exist_ok=True)
        for s in args.stills.split(','):
            p = outdir / f'still_{float(s):05.2f}.png'
            render(float(s)).save(p)
            print(p)
        return
    total = int(DUR * FPS)
    work = Path(tempfile.mkdtemp(prefix='star_'))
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
    print(f'[star] готово: {out} ({out.stat().st_size / 1e6:.1f} МБ)')


if __name__ == '__main__':
    main()
