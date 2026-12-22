#!/usr/bin/env python3
"""Ролик «Бегом к Часовне» (street.mp4): живой комикс из картинок docs/cutscenes/street/.

Раскадровка — docs/cutscenes/CUTSCENES.md §1, картинки — STREET_CHATGPT.md. Слои, камера, иней, снег в воздухе,
пузыри и звук делаются здесь; общие функции (blit, Cam, panel, sfx_word, синтезаторы звука) берутся из render_intro.

    python3 tools/cutscenes/render_street.py               # → public/assets/video/street.mp4
    python3 tools/cutscenes/render_street.py --stills 1,5,9 # кадры PNG в /tmp/street_stills
"""
from __future__ import annotations

import math
import sys
from functools import lru_cache
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, str(Path(__file__).resolve().parent))
import render_intro as R                                    # noqa: E402
import cine as C                                            # noqa: E402
from render_intro import (Cam, blit, clamp, lerp, seg, ease_io, ease_out, ease_in, back, hashf,  # noqa: E402
                          put_img, sfx_word, panel, pop, shake, tint, vignette, page_bg)

ROOT = R.ROOT
R.SRC = ROOT / 'docs/cutscenes/street'                     # src() читает картинки этого ролика
OUT = ROOT / 'public/assets/video/street.mp4'
W, H, FPS = R.W, R.H, R.FPS
OUT_W, OUT_H = R.OUT_W, R.OUT_H
DUR = 27.5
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
    for a, stay in ((0.7, 0.6), (1.5, 99)):                        # второе «дзинь!» остаётся на панели
        sc, al = pop(t, a + 0.18, stay)
        put_img(f, sfx_word('дзинь!', 80, fill=(210, 235, 255)), fx + 190, fy - 150, sc, rot=-8, alpha=al)
    f.alpha_composite(vignette(W, H, 0.5))


# 4. Ксюша щёлкает пальцами у лица мальчишки на санках — ноль реакции
def s04_snap(f, t):
    bgk = blurred_bg('s02_street_wide', 10, 0.7)
    blit(f, bgk, W / 2, H / 2, max(W / 2304, H / 768) * 1.3, anchor=(0.5, 0.6))
    z = lerp(1.0, 1.05, ease_io(seg(t, 0, 2.4)))
    # мальчишка на санках висит в воздухе справа, замёрз
    blit(f, '__sled_boy', 1560, 520, 1.15 * z, rot=-6, mode='frozen')
    hanging_snow(f, Cam(f, 's02_street_wide', 0.5, 0.5, 1.3), 60, 31, (0, 0, 2304, 768), t, size=1.6)
    snap = math.sin(math.pi * seg(t, 0.55, 0.75)) * 10
    blit(f, 's04_ksyusha_snap', 660, H + 10, 0.86 * z, rot=snap * 0.2, anchor=(0.5, 1.0))
    sc, al = pop(t, 0.62, 99)
    put_img(f, sfx_word('ЩЁЛК!', 92), 1140, 170, sc, rot=-10, alpha=al)
    sc, al = pop(t, 1.25, 99)
    put_img(f, balloon('?'), 330, 150, sc * 0.95, alpha=al)
    frost_rim(f, 0.25)
    f.alpha_composite(vignette(W, H, 0.45))


# 5. Страница из трёх панелей: бег
def run_bob(t, speed=11.0, amp=10):
    return -abs(math.sin(t * speed)) * amp


KSY_RUN, DOG_RUN = C.strip('s07_run_cycle', 4), C.strip('s08_spitz_run_cycle', 4)
SCARF_K = ((544, 304), (545, 346), (545, 304), (544, 306))      # конец шарфа у Ксюши в каждой фазе
SCARF_D = ((21, 410), (21, 432), (22, 427), (21, 405))          # начало шарфа у шпица
KSY_GROUND, DOG_GROUND = 686, 602                               # линия земли в ячейках


def runners(img, x, y, s, t, squash=1.0):
    """Ксюша и шпиц бегут по фазам, между ними натянут шарф. (x, y) — земля под Ксюшей."""
    i, j = int(t * 11) % 4, int(t * 13 + 1) % 4
    ds, dx = s * 0.58, x + 470 * s                              # шпиц меньше и впереди
    kx, ky = x + (SCARF_K[i][0] - 300) * s, y + (SCARF_K[i][1] - KSY_GROUND) * s * squash
    gx, gy = dx + (SCARF_D[j][0] - 300) * ds, y + 14 * s + (SCARF_D[j][1] - DOG_GROUND) * ds
    blit(img, KSY_RUN[i], x, y, s, anchor=(0.5, KSY_GROUND / 724), sy=squash)
    blit(img, DOG_RUN[j], dx, y + 14 * s, ds, anchor=(0.5, DOG_GROUND / 724))
    # шарф: плавная лента от одного конца к другому
    x0, x1, wave = kx - 14 * s, gx + 26 * ds, math.sin(t * 17) * 8 * s
    top, bot = [], []
    for q in range(17):
        k = q / 16
        m = ease_io(k)
        px, py = lerp(x0, x1, k), lerp(ky, gy, m) + math.sin(math.pi * k) * wave
        half = lerp(14, 12.5, k) * s
        top.append((px, py - half))
        bot.append((px, py + half))
    d = R.pen(img)
    d.polygon(top + bot[::-1], fill=(214, 92, 98, 255))
    for side in (top, bot):
        d.line(side, fill=(88, 28, 40, 255), width=max(2, round(3.4 * s)), joint='curve')


def panel_a(img, tl):
    """Шпиц тянет за шарф по улице, улица мчится назад."""
    cam = Cam(img, 's02_street_wide', clamp(0.15 + tl * 0.11, 0, 1), 0.62, 1.15)
    cam.draw_bg()
    for name, u, v, h, lift in STATUES[:1]:
        cam.put(name, u, v, h, mode='frozen')
    hanging_snow(img, cam, 90, 41, (0, 0, 2304, 700), tl)
    runners(img, img.width * 0.46, img.height - 26, 0.62 * img.height / 480, tl)
    sc, al = pop(tl, 0.35, 99)
    put_img(img, sfx_word('ВЖУХ!', 84), img.width * 0.2, img.height * 0.3, sc, rot=-12, alpha=al)


def panel_b(img, tl):
    """Под аркой башни, мимо застывшей тётушки."""
    cam = Cam(img, 's02_street_wide', 0.88, 0.6, 2.0 + tl * 0.05)
    cam.draw_bg()
    cam.put('__aunt', 2140, 610, 160, mode='frozen')
    hanging_snow(img, cam, 70, 53, (1800, 200, 2304, 700), tl, size=1.3)
    x = lerp(-250, img.width + 250, seg(tl, 0.0, 3.2))
    runners(img, x, img.height - 16, 0.5, tl)


def panel_c(img, tl):
    """Ворона висит в воздухе с газетой — шпиц пригибается и проскакивает под ней."""
    cam = Cam(img, 's02_street_wide', 0.45, 0.5, 1.6)
    cam.draw_bg()
    hanging_snow(img, cam, 70, 67, (0, 0, 2304, 768), tl, size=1.3)
    blit(img, 's05_crow_frozen', img.width * 0.52, img.height * 0.25, 0.28, rot=-4, mode='frozen')
    k = seg(tl, 0.0, 3.2)
    x = lerp(-250, img.width + 260, k)
    duck = math.sin(math.pi * clamp((x - img.width * 0.3) / (img.width * 0.45)))
    runners(img, x, img.height - 16, 0.42, tl, squash=1 - 0.12 * duck)


# 6. Часовая башня: на одной панели циферблат 23:59, на другой — шпиц у двери Часовни зовёт, Ксюша переводит дух
DOOR_U, STEP_V = 705, 1318


def s06_clock(f, t):
    cam = Cam(f, 's06_tower_base', 0.5, lerp(0.30, 0.26, ease_io(seg(t, 0, 5))), lerp(1.0, 1.05, ease_io(seg(t, 0, 5))))
    cam.draw_bg()
    hanging_snow(f, cam, 160, 77, (0, 0, 1024, 1500), t, size=1.2)
    f.alpha_composite(vignette(W, H, 0.35))


def s06_door(f, t):
    cam = Cam(f, 's06_tower_base', 0.5, 0.86, 1.0)
    cam.draw_bg()
    hanging_snow(f, cam, 160, 77, (0, 0, 1024, 1500), t, size=1.2)
    # шпиц влетает слева и тормозит у двери
    if t >= 0.4:
        ks = ease_out(seg(t, 0.4, 1.3))
        u = lerp(80, 560, ks)
        if t < 1.3:
            cam.put('s01_spitz_leap', u, STEP_V + 30 + math.sin(t * 14) * 6, 150, anchor=(0.5, 0.9))
        else:
            ground_shadow(f, *cam.pt(560, STEP_V + 34), 60 * cam.s, 0.3)
            cam.put('s06_spitz_point', 560, STEP_V + 34, 150, anchor=(0.45, 0.95))
    # Ксюша выбегает следом и останавливается, тяжело дыша
    if t >= 1.0:
        kk = ease_out(seg(t, 1.0, 2.2))
        u = lerp(-120, 330, kk)
        if t < 2.2:
            cam.put('s01_ksyusha_run_out', u, 1420 + run_bob(t, 9, 8), 330, anchor=(0.5, 0.98))
        else:
            breath = math.sin((t - 2.2) * 6.5) * 0.012
            cam.put('s06_ksyusha_breath', 330, 1420, 320, anchor=(0.5, 0.98), sy=1 + breath)
    if t >= 1.5:
        x, y = cam.pt(560, STEP_V - 120)
        sc, al = pop(t, 1.5, 99)
        put_img(f, balloon('!'), x - 10, y - 110, sc * 0.95, alpha=al)
        ax, ay = cam.pt(640, STEP_V - 175)
        sc2, al2 = pop(t, 1.8, 99)
        put_img(f, arrow_img(), ax + 40 + math.sin(t * 8) * 10, ay, sc2 * 0.75, alpha=al2)
    f.alpha_composite(vignette(W, H, 0.35))


# ------------------------------------------------------------------ страницы
def native(fn):
    """Рисовалка, которая сама подстраивается под размер панели."""
    def draw(size, tl):
        img = Image.new('RGBA', size, (0, 0, 0, 255))
        fn(img, tl)
        return img
    return draw


# страницы ролика: начало страницы и моменты панелей внутри неё
PAGE2, PAGE3 = 13.2, 20.4
T_STREET, T_NOSE, T_SNAP = 2.9, 6.9, 9.9
T_ARCH, T_CROW = 2.3, 4.5
T_DOOR = 1.9


@shot(0.0, PAGE2)
def page_frozen(f, t):
    """Страница 1: из тёплого дома — в замерший город."""
    C.pieces(f, t, (
        ((60, 50, 640, 470), 0.0, C.crop_of(s01_door, (190, 0, 1470)), 2.3, (0, 0)),
        ((730, 50, 1130, 470), T_STREET, C.crop_of(s02_street, (0, 230, 1920)), 6.0, (1, 0)),
        ((60, 550, 885, 480), T_NOSE, C.crop_of(s03_nose, (0, 20, 1920)), 99, (0, 1)),
        ((975, 550, 885, 480), T_SNAP, C.crop_of(s04_snap, (0, 20, 1920)), 99, (0, 1))),
             out=PAGE2 - 0.55)
    tint(f, (0, 0, 0), 1 - seg(t, 0, 0.5))


@shot(PAGE2, PAGE3 - PAGE2)
def page_run(f, t):
    """Страница 2: бег."""
    C.pieces(f, t, (
        ((60, 50, 1800, 480), 0.0, native(panel_a), 3.0, (0, 0)),
        ((60, 570, 860, 460), T_ARCH, native(panel_b), 1.25, (0, 1)),
        ((960, 570, 900, 460), T_CROW, native(panel_c), 1.75, (0, 1))),
             out=PAGE3 - PAGE2 - 0.55)


@shot(PAGE3, DUR - PAGE3)
def page_tower(f, t):
    """Страница 3: Часовня."""
    C.pieces(f, t, (
        ((60, 50, 640, 980), 0.0, C.crop_of(s06_clock, (607, 0, 705)), 99, (0, 0)),
        ((730, 50, 1130, 980), T_DOOR, C.crop_of(s06_door, (180, 0, 1245)), 99, (1, 0))))
    tint(f, (0, 0, 0), ease_io(seg(t, DUR - PAGE3 - 1.0, DUR - PAGE3 - 0.1)))


# ------------------------------------------------------------------ звук
# Один трек игры на весь ролик, без склеек. Когда город замер, он плавно уходит «под лёд» (тише и глуше),
# к бегу так же плавно возвращается. Ноты звуков — ре и ля: трек в ре мажоре.
SCORE = [('mus_home', 27.0, 0.0, DUR, 1.0, 0.6, 2.6)]
LEVEL = [(0, 0.95), (2.6, 0.95), (4.6, 0.5), (11.6, 0.5), (13.8, 1.0), (20.2, 1.0), (22.4, 0.7), (DUR, 0.7)]
ICE = [(0, 0), (2.6, 0), (4.6, 0.9), (11.4, 0.9), (13.8, 0), (DUR, 0)]
SAMPLES = [('voice_spitz', 0.5, 0.6, 1.0), ('voice_spitz', PAGE3 + T_DOOR + 1.5, 0.6, 0.95),
           ('sfx_wind_platform', 3.2, 0.3, 1.0)]   # (звук, момент, громкость, скорость)


def build_audio(path: Path):
    n = int(DUR * SR)
    fx = np.zeros(n, np.float32)
    mb, bell, burst = R.music_box, R.bell, R.noise_burst
    burst(fx, 0.12, 0.3, 0.25, lp=0.25)                    # хлопок двери
    for a in (0.7, 1.5):                                   # тонкий стеклянный «дзинь»
        mb(fx, T_NOSE + a + 0.18, 93, 0.08, tau=0.7)
    burst(fx, T_SNAP + 0.62, 0.05, 0.4, lp=0.6)            # щелчок пальцами
    for tw in (0.15, T_ARCH + 0.1, T_CROW + 0.1):          # «вжух» на каждой панели бега
        burst(fx, PAGE2 + tw, 0.6, 0.12, lp=0.05)
    for i in range(18):                                    # топот по снегу, к концу страницы стихает
        burst(fx, PAGE2 + 0.4 + i * 0.35, 0.07, 0.08 * (1 - i / 24), lp=0.35)
    bell(fx, PAGE3 + 0.5, 50, 0.22)                        # глухой удар колокола
    for name, at_, gain, rate in SAMPLES:
        C.sample(fx, name, at_, gain, rate)
    C.mixdown(path, np.zeros(n, np.float32), fx, SCORE, level=LEVEL, ice=ICE, duck_by=0.2, fade_out=1.0)


# ------------------------------------------------------------------ режиссура
FILM = C.Film('street', OUT, DUR, SHOTS, build_audio,
              live={'s04_ksyusha_snap': (1.0, 0), 's03_spitz_nose': (0.9, 1), 's06_ksyusha_breath': (0.8, 0),
                    's06_spitz_point': (1.2, 2)},
              blinks={'s03_spitz_nose': ([(945, 598, 106, 108, (226, 134, 62), 0), (1062, 556, 20, 58, (226, 134, 62), 0)], (T_NOSE + 0.35, T_NOSE + 3.2)),
                      's04_ksyusha_snap': ([(650, 445, 64, 52, (238, 160, 116), -4), (786, 405, 32, 52, (238, 160, 116), 0)], (T_SNAP + 0.3, T_SNAP + 2.3))})
render = FILM.render

if __name__ == '__main__':
    FILM.main()
