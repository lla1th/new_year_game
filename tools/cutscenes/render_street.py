#!/usr/bin/env python3
"""Ролик «Бегом к Часовне» (street.mp4): живой комикс из картинок docs/cutscenes/street/.

Раскадровка — docs/cutscenes/CUTSCENES.md §1, картинки — STREET_CHATGPT.md. Слои, камера, иней, снег в воздухе,
пузыри и звук делаются здесь; общие функции (blit, Cam, panel, sfx_word, синтезаторы звука) берутся из render_intro.

    python3 tools/cutscenes/render_street.py               # → public/assets/video/street.mp4
    python3 tools/cutscenes/render_street.py --stills 1,5,9 # кадры PNG в /tmp/street_stills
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
R.SRC = ROOT / 'docs/cutscenes/street'                     # src() читает картинки этого ролика
OUT = ROOT / 'public/assets/video/street.mp4'
W, H, FPS = R.W, R.H, R.FPS
OUT_W, OUT_H = R.OUT_W, R.OUT_H
DUR = 25.0
SR = R.SR

SHOTS: list = []


def shot(start: float, dur: float):
    def reg(fn):
        SHOTS.append((start, dur, fn))
        return fn
    return reg


# ------------------------------------------------------------------ вырезки и процедурные картинки
def _cut(name: str, box, key: str):
    R._IMGS[key] = R.src(name).crop(box)


# три прохожих с одной картинки (границы — по прозрачным промежуткам между фигурами)
_cut('s02_statues', (40, 90, 480, 950), '__sweeper')
_cut('s02_statues', (515, 300, 910, 760), '__sled_boy')
_cut('s02_statues', (950, 110, 1500, 950), '__aunt')

NOSE = (1209, 631)              # кончик носа в s03_spitz_nose (самый правый непрозрачный пиксель)


@lru_cache(maxsize=None)
def blurred_bg(name: str, radius: int, dim: float) -> str:
    """Размытый и притемнённый фон для крупных планов."""
    im = R.src(name).filter(ImageFilter.GaussianBlur(radius))
    a = np.array(im).astype(np.float32)
    a[..., :3] *= dim
    key = f'__blur_{name}_{radius}'
    R._IMGS[key] = Image.fromarray(a.clip(0, 255).astype(np.uint8))
    return key


def _flake() -> Image.Image:
    """Крупная снежинка-кристалл: шесть лучей с веточками."""
    s = 160
    im = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    c = s / 2
    for i in range(6):
        a = math.radians(i * 60 - 90)
        ex, ey = c + math.cos(a) * 70, c + math.sin(a) * 70
        d.line((c, c, ex, ey), fill=(240, 248, 255, 255), width=7)
        for r, ln in ((30, 20), (50, 15)):
            bx, by = c + math.cos(a) * r, c + math.sin(a) * r
            for sgn in (-1, 1):
                b = a + sgn * math.radians(45)
                d.line((bx, by, bx + math.cos(b) * ln, by + math.sin(b) * ln), fill=(240, 248, 255, 255), width=5)
    d.ellipse((c - 9, c - 9, c + 9, c + 9), fill=(255, 255, 255, 255))
    glow = im.filter(ImageFilter.GaussianBlur(7))
    out = Image.new('RGBA', (s, s), (0, 0, 0, 0))
    g = np.array(glow).astype(np.float32)
    g[..., :3] = [170, 215, 255]
    g[..., 3] *= 0.9
    out.alpha_composite(Image.fromarray(g.astype(np.uint8)))
    out.alpha_composite(im)
    return out


R._IMGS['__flake'] = _flake()


@lru_cache(maxsize=None)
def balloon(sym: str) -> Image.Image:
    """Пустой пузырь комикса со знаком внутри («?», «!»)."""
    w, h = 190, 170
    im = Image.new('RGBA', (w + 20, h + 60), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.polygon([(70, h - 10), (100, h - 10), (52, h + 48)], fill=(30, 16, 24, 255))
    d.ellipse((6, 6, w + 6, h + 4), fill=(30, 16, 24, 255))
    d.ellipse((14, 14, w - 2, h - 4), fill=(255, 252, 240, 255))
    d.polygon([(76, h - 16), (96, h - 16), (60, h + 32)], fill=(255, 252, 240, 255))
    word = sfx_word(sym, 120, fill=(250, 90, 60) if sym == '!' else (70, 120, 230))
    im.alpha_composite(word, (int((w + 20 - word.width) / 2), int((h - word.height) / 2) + 4))
    return im


@lru_cache(maxsize=None)
def arrow_img() -> Image.Image:
    im = Image.new('RGBA', (260, 120), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    pts = [(10, 45), (170, 45), (170, 12), (250, 60), (170, 108), (170, 75), (10, 75)]
    d.polygon([(x + 5, y + 6) for x, y in pts], fill=(30, 16, 24, 180))
    d.polygon(pts, fill=(255, 220, 120, 255), outline=(40, 18, 30, 255), width=6)
    return im


def hanging_snow(f, cam, n, seed, area, t, size=1.0):
    """Снежинки, повисшие в воздухе: привязаны к фону (едут вместе с камерой), чуть мерцают."""
    u0, v0, u1, v1 = area
    layer = Image.new('RGBA', f.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for i in range(n):
        u = lerp(u0, u1, hashf(seed + i * 3.7))
        v = lerp(v0, v1, hashf(seed + i * 5.3))
        x, y = cam.pt(u, v)
        if not (-20 < x < f.width + 20 and -20 < y < f.height + 20):
            continue
        r = (1.6 + 3.2 * hashf(seed + i * 1.3)) * size * cam.s / 1.4
        tw = 0.65 + 0.35 * math.sin(t * 2.2 + i * 1.7) ** 2
        d.ellipse((x - r, y - r, x + r, y + r), fill=(235, 245, 255, int(225 * tw)))
    f.alpha_composite(layer.filter(ImageFilter.GaussianBlur(0.6)))


def frost_rim(f, amount):
    if amount > 0.01:
        fr = R.frost_overlay(W, H)
        put_img(f, fr, W / 2, H / 2, 1.0, alpha=amount)


def ground_shadow(f, x, y, w, alpha=0.35):
    sh = Image.new('RGBA', (int(w * 2) + 4, int(w * 0.5) + 4), (0, 0, 0, 0))
    ImageDraw.Draw(sh).ellipse((2, 2, w * 2 + 2, w * 0.5 + 2), fill=(10, 8, 30, int(255 * alpha)))
    put_img(f, sh.filter(ImageFilter.GaussianBlur(6)), x, y)


# ------------------------------------------------------------------ кадры
# 1. Дверь распахивается: холодный свет с улицы, шпиц вылетает первым, Ксюша следом
@shot(0.0, 3.2)
def s01_door(f, t):
    cam = Cam(f, 's01_door_bg', 0.5, 0.5, lerp(1.0, 1.08, ease_io(seg(t, 0, 3.2))), shake(t, 0.15, 0.4, 10))
    cam.draw_bg()
    tint(f, (120, 170, 255), 0.35 * (1 - seg(t, 0.15, 1.2)) * seg(t, 0.1, 0.18))   # дверь распахнулась — холод
    # шпиц: прыжок из угла кадра в проём, с каждой секундой дальше и меньше
    k = ease_in(seg(t, 0.35, 1.35)) * 0.6 + seg(t, 0.35, 1.35) * 0.4
    if 0.35 <= t < 1.45:
        u, v = lerp(240, 820, k), lerp(1060, 690, k) - math.sin(k * math.pi) * 160
        h = lerp(460, 95, k)
        cam.put('s01_spitz_leap', u, v, h, anchor=(0.5, 0.85), rot=lerp(-8, 6, k),
                alpha=1 - seg(t, 1.25, 1.45))
    # Ксюша бежит следом, в проём, от зрителя. Нужна поза со спины (s01_ksyusha_run_away); пока её нет —
    # временно поза s01_ksyusha_run_out (бежит вправо, лицом к зрителю), без отражения.
    if 0.95 <= t < 3.2:
        k2 = ease_io(seg(t, 0.95, 2.9))
        u = lerp(80, 830, k2)
        v = lerp(1240, 735, k2) - abs(math.sin(t * 9)) * lerp(30, 6, k2)
        h = lerp(1000, 230, k2)
        name = 's01_ksyusha_run_away' if R.has_src('s01_ksyusha_run_away') else 's01_ksyusha_run_out'
        cam.put(name, u, v, h, anchor=(0.5, 0.98), alpha=1 - seg(t, 2.75, 3.1))
    f.alpha_composite(vignette(W, H, 0.5))


# 2. Улица замерла: камера едет вдоль, прохожие-статуи, снег висит
STATUES = (  # имя, u, v (ноги), высота в пикселях фона, подъём над землёй
    ('__sweeper', 610, 722, 300, 0),
    ('__sled_boy', 1170, 640, 150, 80),
    ('__aunt', 1540, 690, 250, 0),
)


@shot(3.2, 5.2)
def s02_street(f, t):
    k = ease_io(seg(t, 0, 5.2))
    cam = Cam(f, 's02_street_wide', lerp(0.28, 0.74, k), 0.52, 1.0)
    cam.draw_bg()
    for name, u, v, h, lift in STATUES:
        if lift:
            ground_shadow(f, *cam.pt(u, v + lift), h * 0.35 * cam.s, 0.3)
        cam.put(name, u, v, h, anchor=(0.5, 1.0), mode='frozen')
    hanging_snow(f, cam, 180, 11, (0, 0, 2304, 700), t)
    tint(f, (40, 70, 140), 0.12)
    frost_rim(f, 0.35)
    f.alpha_composite(vignette(W, H, 0.45))


# 3. Нос шпица и снежинка, которая не падает
@shot(8.4, 2.8)
def s03_nose(f, t):
    bgk = blurred_bg('s02_street_wide', 10, 0.75)
    blit(f, bgk, W / 2, H / 2, max(W / 2304, H / 768) * 1.25, anchor=(0.62, 0.55))
    hanging_snow(f, Cam(f, 's02_street_wide', 0.6, 0.5, 1.25), 70, 23, (0, 0, 2304, 768), t, size=1.8)
    poke = 0.0
    for a in (0.7, 1.5):
        poke += math.sin(math.pi * seg(t, a, a + 0.32)) * (1 if t < a + 0.32 else 0)
    widen = ease_out(seg(t, 1.9, 2.2))
    s = 0.86 * (1 + 0.05 * widen)
    nx, ny = 1130 + poke * 46, 600
    im = R.src('s03_spitz_nose')
    ax, ay = NOSE[0] / im.width, NOSE[1] / im.height
    blit(f, 's03_spitz_nose', nx, ny, s, rot=-poke * 2, anchor=(ax, ay))
    fx, fy = 1130 + 70, 600 - 6 + math.sin(t * 3) * 2              # снежинка висит у самого носа
    blit(f, '__flake', fx + 20, fy, 0.75 + 0.05 * poke, rot=t * 4)
    for a in (0.7, 1.5):
        sc, al = pop(t, a + 0.18, 0.7)
        put_img(f, sfx_word('дзинь!', 80, fill=(210, 235, 255)), fx + 190, fy - 150, sc, rot=-8, alpha=al)
    f.alpha_composite(vignette(W, H, 0.5))


# 4. Ксюша щёлкает пальцами у лица мальчишки на санках — ноль реакции
@shot(11.2, 2.4)
def s04_snap(f, t):
    bgk = blurred_bg('s02_street_wide', 10, 0.7)
    blit(f, bgk, W / 2, H / 2, max(W / 2304, H / 768) * 1.3, anchor=(0.5, 0.6))
    z = lerp(1.0, 1.05, ease_io(seg(t, 0, 2.4)))
    # мальчишка на санках висит в воздухе справа, замёрз
    blit(f, '__sled_boy', 1560, 520, 1.15 * z, rot=-6, mode='frozen')
    hanging_snow(f, Cam(f, 's02_street_wide', 0.5, 0.5, 1.3), 60, 31, (0, 0, 2304, 768), t, size=1.6)
    snap = math.sin(math.pi * seg(t, 0.55, 0.75)) * 10
    blit(f, 's04_ksyusha_snap', 660, H + 10, 0.86 * z, rot=snap * 0.2, anchor=(0.5, 1.0))
    sc, al = pop(t, 0.62, 0.9)
    put_img(f, sfx_word('ЩЁЛК!', 92), 1140, 170, sc, rot=-10, alpha=al)
    sc, al = pop(t, 1.25, 1.15)
    put_img(f, balloon('?'), 330, 150, sc * 0.95, alpha=al)
    frost_rim(f, 0.25)
    f.alpha_composite(vignette(W, H, 0.45))


# 5. Страница из трёх панелей: бег
def run_bob(t, speed=11.0, amp=10):
    return -abs(math.sin(t * speed)) * amp


def panel_a(img, tl):
    """Шпиц тянет за шарф по улице, улица мчится назад."""
    cam = Cam(img, 's02_street_wide', clamp(0.15 + tl * 0.11, 0, 1), 0.62, 1.15)
    cam.draw_bg()
    for name, u, v, h, lift in STATUES[:1]:
        cam.put(name, u, v, h, mode='frozen')
    hanging_snow(img, cam, 90, 41, (0, 0, 2304, 700), tl)
    blit(img, 's05_scarf_pull', img.width * 0.55, img.height - 12 + run_bob(tl), 0.42, anchor=(0.5, 0.97))
    sc, al = pop(tl, 0.35, 1.3)
    put_img(img, sfx_word('ВЖУХ!', 84), img.width * 0.2, img.height * 0.3, sc, rot=-12, alpha=al)


def panel_b(img, tl):
    """Под аркой башни, мимо застывшей тётушки."""
    cam = Cam(img, 's02_street_wide', 0.88, 0.6, 2.0 + tl * 0.05)
    cam.draw_bg()
    cam.put('__aunt', 2140, 610, 160, mode='frozen')
    hanging_snow(img, cam, 70, 53, (1800, 200, 2304, 700), tl, size=1.3)
    x = lerp(-250, img.width + 250, seg(tl, 0.2, 1.9))
    blit(img, 's05_scarf_pull', x, img.height - 6 + run_bob(tl), 0.4, anchor=(0.5, 0.97))


def panel_c(img, tl):
    """Ворона висит в воздухе с газетой — шпиц пригибается и проскакивает под ней."""
    cam = Cam(img, 's02_street_wide', 0.45, 0.5, 1.6)
    cam.draw_bg()
    hanging_snow(img, cam, 70, 67, (0, 0, 2304, 768), tl, size=1.3)
    blit(img, 's05_crow_frozen', img.width * 0.52, img.height * 0.25, 0.28, rot=-4, mode='frozen')
    k = seg(tl, 0.25, 2.2)
    x = lerp(-250, img.width + 260, k)
    duck = math.sin(math.pi * clamp((x - img.width * 0.3) / (img.width * 0.45)))
    blit(img, 's05_scarf_pull', x, img.height - 6 + run_bob(tl), 0.34, anchor=(0.5, 0.97), sy=1 - 0.14 * duck)


@shot(13.6, 6.8)
def s05_page(f, t):
    f.alpha_composite(page_bg('cold'))
    panel(f, (60, 50, 1800, 480), t, 0.0, panel_a, frm=(-1, 0))
    panel(f, (60, 570, 860, 460), t, 2.0, panel_b, frm=(0, 1))
    panel(f, (960, 570, 900, 460), t, 3.9, panel_c, frm=(1, 0))
    tint(f, (0, 0, 0), seg(t, 6.45, 6.8))


# 6. Часовая башня: стрелки на 23:59, шпиц у двери Часовни зовёт, Ксюша переводит дух
DOOR_U, STEP_V = 705, 1318


@shot(20.4, 4.6)
def s06_tower(f, t):
    k = ease_io(seg(t, 0.4, 2.2))
    cam = Cam(f, 's06_tower_base', 0.5, lerp(0.27, 0.86, k), 1.0, shake(t, 0.25, 0.5, 5))
    cam.draw_bg()
    hanging_snow(f, cam, 160, 77, (0, 0, 1024, 1500), t, size=1.2)
    tint(f, (0, 0, 0), 1 - seg(t, 0, 0.35))
    # шпиц влетает слева и тормозит у двери
    if t >= 1.4:
        ks = ease_out(seg(t, 1.4, 2.3))
        u = lerp(80, 560, ks)
        if t < 2.3:
            cam.put('s01_spitz_leap', u, STEP_V + 30 + math.sin(t * 14) * 6, 150, anchor=(0.5, 0.9))
        else:
            ground_shadow(f, *cam.pt(560, STEP_V + 34), 60 * cam.s, 0.3)
            cam.put('s06_spitz_point', 560, STEP_V + 34, 150, anchor=(0.45, 0.95))
    # Ксюша выбегает следом и останавливается, тяжело дыша
    if t >= 2.2:
        kk = ease_out(seg(t, 2.2, 3.1))
        u = lerp(-120, 330, kk)
        if t < 3.1:
            cam.put('s01_ksyusha_run_out', u, 1420 + run_bob(t, 9, 8), 330, anchor=(0.5, 0.98))
        else:
            breath = math.sin((t - 3.1) * 6.5) * 0.012
            cam.put('s06_ksyusha_breath', 330, 1420, 320, anchor=(0.5, 0.98), sy=1 + breath)
    if t >= 2.5:
        x, y = cam.pt(560, STEP_V - 120)
        sc, al = pop(t, 2.5, 2.2)
        put_img(f, balloon('!'), x - 10, y - 110, sc * 0.95, alpha=al)
        ax, ay = cam.pt(640, STEP_V - 175)
        sc2, al2 = pop(t, 2.8, 1.9)
        put_img(f, arrow_img(), ax + 40 + math.sin(t * 8) * 10, ay, sc2 * 0.75, alpha=al2)
    f.alpha_composite(vignette(W, H, 0.45))
    tint(f, (0, 0, 0), seg(t, 4.1, 4.6))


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
            print(f'[street] кадр {n}', flush=True)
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
    mb, bell, burst, drone, wind = R.music_box, R.bell, R.noise_burst, R.drone, R.wind
    # 0–3.2: весёлый выход из дома — обрывается на полуноте
    beat = 60 / 150
    for j, m in enumerate((72, 76, 79, 84, 83, 79, 81, 84)):
        if j * beat < 3.05:
            mb(music, 0.1 + j * beat, m, 0.2, tau=0.5)
    burst(fx, 0.12, 0.3, 0.35, lp=0.25)                    # хлопок двери
    for tb in (0.45, 0.75, 1.05):
        bell(fx, tb, 100, 0.05)                            # бубенчик шпица
    # 3.2–8.4: гул тишины
    drone(music, 3.2, 8.6, 38, 0.06)
    wind(fx, 3.2, 8.6, 0.035)
    # 8.4–11.2: тонкий стеклянный «дзинь»
    for tb in (9.25, 10.05):
        mb(fx, tb, 100, 0.12, tau=0.9)
        mb(fx, tb + 0.02, 107, 0.05, tau=0.6)
    # 11.2–13.6: щелчок пальцами
    burst(fx, 11.8, 0.05, 0.5, lp=0.6)
    mb(music, 12.5, 69, 0.08, tau=1.2)
    # 13.6–20.4: бег — быстрый ритм, топот, «вжух»
    beat = 60 / 168
    tb = 13.6
    line = (64, 67, 71, 67, 64, 69, 72, 69, 62, 66, 69, 66, 64, 67, 71, 76)
    i = 0
    while tb < 20.3:
        mb(music, tb, line[i % 16] + 12, 0.13, tau=0.35)
        if i % 2 == 0:
            mb(music, tb, 40 + (0 if (i // 8) % 2 == 0 else 3), 0.22, tau=0.22)
            burst(fx, tb + 0.02, 0.07, 0.12, lp=0.35)      # топот по снегу
        tb += beat / 2
        i += 1
    for tw in (13.95, 15.8, 17.6):
        burst(fx, tw, 0.5, 0.18, lp=0.05)                   # «вжух»
    # 20.4–25: один глухой удар колокола без эха
    bell(fx, 20.75, 45, 0.45)
    for tb in (21.8, 22.2):
        bell(fx, tb, 100, 0.05)
    mb(music, 23.2, 72, 0.08, tau=1.5)
    mb(music, 23.5, 76, 0.07, tau=1.5)
    music = R.reverb(music)
    mix = music * 0.9 + fx
    tt = np.arange(n) / SR
    mix *= np.minimum(1, tt / 0.15) * np.clip((DUR - tt) / 0.7, 0, 1)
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
        outdir = Path(tempfile.gettempdir()) / 'street_stills'
        outdir.mkdir(exist_ok=True)
        for s in args.stills.split(','):
            p = outdir / f'still_{float(s):05.2f}.png'
            render(float(s)).save(p)
            print(p)
        return
    total = int(DUR * FPS)
    work = Path(tempfile.mkdtemp(prefix='street_'))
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
    print(f'[street] готово: {out} ({out.stat().st_size / 1e6:.1f} МБ)')


if __name__ == '__main__':
    main()
