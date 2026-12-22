#!/usr/bin/env python3
"""Рендер вступительной катсцены «Полночье, 23:59» в стиле живого комикса.

Источник раскадровки — docs/cutscenes/INTRO.md, картинки — docs/cutscenes/intro/*.png.
Всё оживление (камера, параллакс, снег, иней, плашки рассказчика, звуковые буквы, временная музыка) — здесь.

Запуск (из корня репозитория):
    python3 tools/cutscenes/render_intro.py                 # полный ролик → public/assets/video/intro.mp4
    python3 tools/cutscenes/render_intro.py --stills 1,9.5  # отдельные кадры (секунды) → scratch-папка, для проверки
Голос рассказчика: положи docs/cutscenes/voice/intro_01.wav … intro_10.wav (или .mp3) — он подмешается к началу
своей плашки, музыка под ним приглушится. Нужны: Python 3, Pillow, numpy, ffmpeg; для шрифта Shantell Sans — fonttools+brotli
(без них берётся Pangolin).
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
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / 'docs/cutscenes/intro'
VOICE = ROOT / 'docs/cutscenes/voice'
OUT = ROOT / 'public/assets/video/intro.mp4'
FONT_WOFF2 = ROOT / 'public/assets/fonts/ShantellSans.woff2'
FONT_FALLBACK = ROOT / 'tools/cutscenes/fonts/Pangolin-Regular.ttf'
TICK_SFX = ROOT / 'public/assets/audio/sfx/sfx_clock_tick.ogg'

W, H, FPS = 1920, 1080, 24
OUT_W, OUT_H = 1600, 900          # размер итогового файла (кадры считаются в 1920×1080)
DUR = 84.0
SR = 48000

# ------------------------------------------------------------------ timeline
# Плашки рассказчика (черновик текста — INTRO.md §2). voice — номер файла голоса, который начинается с этой плашки.
CAPTIONS = [
    (0.8, 8.6, 'Далеко-далеко, там, где зима никуда не торопится, стоит городок Полночье.', 1),
    (9.5, 16.6, 'Сердце городка — Новогодние Часы. Каждый год ровно в полночь они переводят Полночье в Новый год.', 2),
    (17.3, 19.7, 'Заводит их Мудрая улитка, а охраняет хранитель.', 3),
    (19.8, 21.9, 'Хранитель… очень старается.', None),
    (22.6, 31.6, 'На ярмарке варят какао, на фабрике пекут пряники, к вокзалу спешит Новогодний экспресс.', 4),
    (32.5, 37.4, 'А детям на ночь рассказывают страшилку: кто загрустит в последний час года — к тому придёт Злой дух и украдёт полночь.', 5),
    (37.6, 39.8, 'Сказки, конечно.', None),
    (41.0, 47.6, 'А у площади живёт Ксюша. Больше всех на свете она верит в новогоднее чудо.', 6),
    (48.4, 51.8, 'Но в тот вечер в башне кто-то был.', 7),
    (52.4, 55.6, 'Маленький. С хвостом.', None),
    (60.4, 67.6, 'В 23:59 время остановилось. Замерли все, в ком в эту минуту не было праздника.', 8),
    (68.6, 72.6, 'А Ксюша — нет. Слишком уж она радовалась.', 9),
    (75.0, 79.6, '…И, кажется, в комнате она была не одна.', 10),
]
SHOTS = []          # (start, dur, fn) — заполняется ниже декоратором


def shot(start: float, dur: float):
    def reg(fn):
        SHOTS.append((start, dur, fn))
        return fn
    return reg


# ------------------------------------------------------------------ math helpers
def clamp(x, a=0.0, b=1.0): return a if x < a else b if x > b else x
def lerp(a, b, k): return a + (b - a) * k
def seg(t, a, b): return clamp((t - a) / (b - a)) if b > a else float(t >= b)
def ease_io(k): return k * k * (3 - 2 * k)
def ease_out(k): return 1 - (1 - k) ** 3
def ease_in(k): return k ** 3


def back(k, s=1.7):
    k -= 1
    return k * k * ((s + 1) * k + s) + 1


def hashf(i: float) -> float:
    x = math.sin(i * 127.1 + 311.7) * 43758.5453
    return x - math.floor(x)


# ------------------------------------------------------------------ assets
_IMGS: dict[str, Image.Image] = {}     # картинки из памяти (текст, вырезки), ключи начинаются с «__»


@lru_cache(maxsize=None)
def src(name: str) -> Image.Image:
    if name.startswith('__'):
        return _IMGS[name]
    im = Image.open(SRC / f'{name}.png').convert('RGBA')
    a = np.array(im)
    al = a[..., 3]
    al[al >= 240] = 255          # ChatGPT даёт непрозрачность 250–254: фигуры чуть просвечивают
    return Image.fromarray(a)


@lru_cache(maxsize=None)
def graded(name: str, mode: str) -> Image.Image:
    """Цветокоррекция персонажа под свет сцены: warm — лампа, frozen — иней, dark — тень, black — силуэт."""
    a = np.array(src(name)).astype(np.float32)
    rgb, al = a[..., :3], a[..., 3:]
    if mode == 'warm':
        rgb = rgb * np.array([1.06, 0.98, 0.86]) + np.array([10, 4, 0])
    elif mode == 'frozen':
        lum = rgb @ np.array([0.3, 0.55, 0.15])
        rgb = lerp(rgb, lum[..., None] * np.array([0.86, 0.96, 1.12]) + np.array([30, 45, 70]), 0.62)
    elif mode == 'dark':
        rgb = rgb * np.array([0.72, 0.72, 0.82])
    elif mode == 'black':
        rgb = rgb * 0 + np.array([28, 12, 10])
    a = np.concatenate([np.clip(rgb, 0, 255), al], axis=2).astype(np.uint8)
    return Image.fromarray(a)


@lru_cache(maxsize=None)
def scaled(name: str, q: int, mode: str = '', flip: bool = False) -> tuple[Image.Image, float]:
    """Картинка, заранее уменьшенная/увеличенная LANCZOS до ступени 1.12**q (дальше — небольшой BICUBIC)."""
    s = 1.12 ** q
    im = graded(name, mode) if mode else src(name)
    if flip:
        im = im.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    if abs(s - 1) > 1e-3:
        im = im.resize((max(1, round(im.width * s)), max(1, round(im.height * s))), Image.Resampling.LANCZOS)
        if s > 1.05:
            im = im.filter(ImageFilter.UnsharpMask(radius=1.4, percent=55, threshold=2))
    return im, s


# Режиссура (cine.py) выставляет их перед каждым кадром
NOW = 0.0                              # секунда ролика
DRIFT = 0.0                            # «живая» камера: сила лёгкого дрейфа
LIVE: dict[str, tuple] = {}            # картинка → (сила дыхания, фаза)
BLINK: dict[str, str] = {}             # картинка → вариант с закрытыми глазами (только в кадры моргания)


class Surf:
    """Холст панели с повышенным разрешением: рисовалка думает, что он size пикселей, а на деле он в ss раз больше."""

    def __init__(self, im: Image.Image, size, ss: float):
        self.im, self.size, self.ss = im, size, ss
        self.width, self.height = size

    def alpha_composite(self, layer: Image.Image, at=(0, 0)):
        w, h = round(layer.width * self.ss), round(layer.height * self.ss)
        if layer.size == self.size:
            w, h = self.im.size
        self.im.alpha_composite(layer.resize((w, h), Image.Resampling.BILINEAR),
                                (round(at[0] * self.ss), round(at[1] * self.ss)))


class Pen:
    """ImageDraw для Surf: те же вызовы, координаты и толщины пересчитываются в увеличенный холст."""

    def __init__(self, s: Surf):
        self.d, self.ss = ImageDraw.Draw(s.im), s.ss

    def _pts(self, xy):
        return [tuple(c * self.ss for c in p) if isinstance(p, tuple) else p * self.ss for p in xy]

    def __getattr__(self, name):
        def call(xy, **kw):
            if kw.get('width'):
                kw['width'] = max(1, round(kw['width'] * self.ss))
            return getattr(self.d, name)(self._pts(xy), **kw)
        return call


def pen(dst):
    return Pen(dst) if isinstance(dst, Surf) else ImageDraw.Draw(dst)


def alive(im: Image.Image, amp: float, phase: float) -> Image.Image:
    """Дыхание вырезанной фигуры: низ неподвижен, голова чуть качается, волосы и шарф по краям отстают."""
    w, h = im.size
    nx, ny = 6, 10
    t = NOW

    def back_map(x, y):
        u, v = x / w, y / h
        top = (1 - v) ** 1.4
        edge = (2 * u - 1) ** 2 * math.sin(math.pi * min(1, v * 1.1))
        dx = 0.0075 * math.sin(t * 1.9 + phase) * top + 0.0055 * edge * math.sin(t * 2.9 + phase - 4 * v)
        dy = 0.0055 * math.sin(t * 2.5 + phase) * top
        return x - dx * amp * h, y - dy * amp * h
    xs = [round(w * i / nx) for i in range(nx + 1)]
    ys = [round(h * i / ny) for i in range(ny + 1)]
    mesh = []
    for j in range(ny):
        for i in range(nx):
            a, b, c, d = xs[i], ys[j], xs[i + 1], ys[j + 1]
            mesh.append(((a, b, c, d), (*back_map(a, b), *back_map(a, d), *back_map(c, d), *back_map(c, b))))
    return im.transform(im.size, Image.Transform.MESH, mesh, Image.Resampling.BICUBIC)


def blit(dst: Image.Image, name: str, x: float, y: float, s: float, rot: float = 0.0, anchor=(0.5, 0.5),
         alpha: float = 1.0, mode: str = '', flip: bool = False, sx: float = 1.0, sy: float = 1.0):
    """Кладёт картинку `name` так, что её точка anchor (доли) оказывается в (x, y) dst; s — масштаб от исходника."""
    if s <= 0 or alpha <= 0.003:
        return
    if isinstance(dst, Surf):
        x, y, s, dst = x * dst.ss, y * dst.ss, s * dst.ss, dst.im
    q = round(math.log(s) / math.log(1.12))
    im, base = scaled(BLINK.get(name, name), q, mode, flip)
    if name in LIVE and mode != 'frozen':
        im = alive(im, *LIVE[name])
    k = s / base
    kx, ky = k * sx, k * sy
    ax, ay = anchor[0] * im.width, anchor[1] * im.height
    c, sn = math.cos(math.radians(rot)), math.sin(math.radians(rot))
    # углы на экране → рамка
    pts = []
    for u, v in ((0, 0), (im.width, 0), (0, im.height), (im.width, im.height)):
        dx, dy = (u - ax) * kx, (v - ay) * ky
        pts.append((x + dx * c - dy * sn, y + dx * sn + dy * c))
    bx0 = max(0, math.floor(min(p[0] for p in pts)) - 1)
    by0 = max(0, math.floor(min(p[1] for p in pts)) - 1)
    bx1 = min(dst.width, math.ceil(max(p[0] for p in pts)) + 1)
    by1 = min(dst.height, math.ceil(max(p[1] for p in pts)) + 1)
    if bx1 <= bx0 or by1 <= by0:
        return
    # обратное отображение: экран → исходник
    a_ = c / kx; b_ = sn / kx; d_ = -sn / ky; e_ = c / ky
    ox, oy = bx0 - x, by0 - y
    data = (a_, b_, a_ * ox + b_ * oy + ax, d_, e_, d_ * ox + e_ * oy + ay)
    piece = im.transform((bx1 - bx0, by1 - by0), Image.Transform.AFFINE, data, Image.Resampling.BICUBIC)
    if alpha < 0.999:
        r, g, b, al = piece.split()
        piece = Image.merge('RGBA', (r, g, b, al.point(lambda v: int(v * alpha))))
    dst.alpha_composite(piece, (bx0, by0))


class Cam:
    """Камера над фоном: центр (cx, cy) в долях фона, zoom от «заполнить кадр». Переводит пиксели фона в экран."""

    def __init__(self, dst: Image.Image, bg: str, cx: float, cy: float, zoom: float = 1.0, shake=(0.0, 0.0)):
        im = src(bg)
        self.w, self.h = im.width, im.height
        self.s = max(dst.width / self.w, dst.height / self.h) * zoom
        hw, hh = dst.width / (2 * self.s), dst.height / (2 * self.s)
        du = DRIFT * (5 * math.sin(NOW * 0.83) + 3 * math.sin(NOW * 1.71 + 1)) / self.s
        dv = DRIFT * (4 * math.sin(NOW * 0.97 + 2) + 2 * math.sin(NOW * 2.03)) / self.s
        self.u = clamp(cx * self.w + du, hw, self.w - hw)
        self.v = clamp(cy * self.h + dv, hh, self.h - hh)
        self.ox, self.oy = dst.width / 2 + shake[0], dst.height / 2 + shake[1]
        self.dst, self.bg = dst, bg

    def pt(self, u, v): return (self.ox + (u - self.u) * self.s, self.oy + (v - self.v) * self.s)

    def draw_bg(self, mode=''):
        blit(self.dst, self.bg, *self.pt(0, 0), self.s, anchor=(0, 0), mode=mode)

    def put(self, name, u, v, height_px, anchor=(0.5, 1.0), **kw):
        """Персонаж: точка anchor стоит в пикселе фона (u, v), высота — height_px пикселей фона (по рамке непрозрачного)."""
        bb = bbox(name)
        k = height_px / (bb[3] - bb[1])
        blit(self.dst, name, *self.pt(u, v), self.s * k, anchor=anchor, **kw)


@lru_cache(maxsize=None)
def bbox(name: str):
    return src(name).getchannel('A').point(lambda v: 255 if v > 24 else 0).getbbox()


def banchor(name: str, fx: float, fy: float):
    """Якорь в долях картинки по точке внутри рамки непрозрачного (fx, fy — доли рамки)."""
    x0, y0, x1, y1 = bbox(name)
    im = src(name)
    return ((x0 + (x1 - x0) * fx) / im.width, (y0 + (y1 - y0) * fy) / im.height)


# ------------------------------------------------------------------ fonts & text art
@lru_cache(maxsize=None)
def font_path() -> str:
    cache = Path(tempfile.gettempdir()) / 'intro_ShantellSans.ttf'
    if cache.exists():
        return str(cache)
    try:
        from fontTools.ttLib import TTFont
        f = TTFont(str(FONT_WOFF2))
        f.flavor = None
        tmp = cache.with_suffix(f'.{os.getpid()}.tmp')  # параллельные процессы рендера не читают недописанный файл
        f.save(str(tmp))
        os.replace(tmp, cache)
        return str(cache)
    except Exception as e:                                   # noqa: BLE001
        print(f'[intro] Shantell Sans недоступен ({e}), беру Pangolin', file=sys.stderr)
        return str(FONT_FALLBACK)


@lru_cache(maxsize=None)
def font(size: int, weight: int = 600) -> ImageFont.FreeTypeFont:
    f = ImageFont.truetype(font_path(), size)
    try:
        f.set_variation_by_axes([weight, 45, 0, 0])          # wght, INFM, BNCE, SPAC
    except Exception:                                        # noqa: BLE001  статичный шрифт
        pass
    return f


def wrap(text: str, f: ImageFont.FreeTypeFont, maxw: int) -> list[str]:
    lines, cur = [], ''
    for word in text.split(' '):
        nxt = (cur + ' ' + word).strip()
        if f.getlength(nxt) <= maxw or not cur:
            cur = nxt
        else:
            lines.append(cur)
            cur = word
    return lines + [cur]


@lru_cache(maxsize=None)
def caption_plate(text: str) -> Image.Image:
    """Жёлтая плашка рассказчика, как в комиксе."""
    f = font(46, 560)
    lines = wrap(text, f, 1040)
    lh = 60
    tw = max(f.getlength(s) for s in lines)
    pw, ph = int(tw + 76), int(lh * len(lines) + 44)
    im = Image.new('RGBA', (pw + 16, ph + 16), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rectangle((12, 12, pw + 12, ph + 12), fill=(20, 10, 18, 150))                    # тень
    d.rectangle((2, 2, pw, ph), fill=(250, 224, 140, 255), outline=(42, 24, 30, 255), width=5)
    d.rectangle((11, 11, pw - 9, ph - 9), outline=(222, 176, 82, 255), width=2)
    for i, s in enumerate(lines):
        d.text((38, 24 + i * lh), s, font=f, fill=(46, 26, 30, 255))
    return im


@lru_cache(maxsize=None)
def sfx_word(text: str, size: int, fill=(255, 238, 170), stroke=(40, 18, 30)) -> Image.Image:
    """Звуковое слово комикса («ТИК!») с толстой обводкой."""
    f = font(size, 800)
    sw = max(6, size // 9)
    l, t, r, b = f.getbbox(text, stroke_width=sw)
    im = Image.new('RGBA', (r - l + 20, b - t + 20), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.text((10 - l + 6, 10 - t + 7), text, font=f, fill=stroke, stroke_width=sw, stroke_fill=stroke)   # тень
    d.text((10 - l, 10 - t), text, font=f, fill=fill, stroke_width=sw, stroke_fill=stroke)
    return im


def put_img(dst: Image.Image, im: Image.Image, x, y, s=1.0, rot=0.0, alpha=1.0, anchor=(0.5, 0.5)):
    """Как blit, но для готового изображения (текст, плашки)."""
    if alpha <= 0.003 or s <= 0:
        return
    key = f'__img{id(im)}'
    _IMGS[key] = im
    blit(dst, key, x, y, s, rot, anchor, alpha)


# ------------------------------------------------------------------ procedural layers
@lru_cache(maxsize=None)
def frost_overlay(w: int, h: int) -> Image.Image:
    """Иней по краям кадра: зернистые кристаллы, плотнее к углам."""
    rng = np.random.default_rng(7)
    small = rng.random((h // 6, w // 6)).astype(np.float32)
    n = np.array(Image.fromarray((small * 255).astype(np.uint8)).resize((w, h), Image.Resampling.BICUBIC)
                 .filter(ImageFilter.GaussianBlur(2))).astype(np.float32) / 255
    fine = rng.random((h, w)).astype(np.float32)
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    dx = np.minimum(xx, w - 1 - xx) / (w * 0.5)
    dy = np.minimum(yy, h - 1 - yy) / (h * 0.5)
    edge = 1 - np.clip(np.minimum(dx, dy) * 3.2, 0, 1)
    a = np.clip(edge * 1.25 - 0.15 + (n - 0.5) * 0.9, 0, 1) ** 1.4
    a = a * (0.75 + 0.25 * (fine > 0.7))
    rgb = np.stack([np.full((h, w), 225), np.full((h, w), 240), np.full((h, w), 255)], axis=2)
    return Image.fromarray(np.concatenate([rgb, (a * 235)[..., None]], axis=2).astype(np.uint8))


@lru_cache(maxsize=None)
def vignette(w: int, h: int, strength: float = 0.55) -> Image.Image:
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    r = np.sqrt(((xx - w / 2) / (w / 2)) ** 2 + ((yy - h / 2) / (h / 2)) ** 2)
    a = np.clip((r - 0.55) / 0.75, 0, 1) ** 1.6 * 255 * strength
    return Image.fromarray(np.dstack([np.zeros((h, w, 3)), a]).astype(np.uint8))


@lru_cache(maxsize=None)
def page_bg(kind: str) -> Image.Image:
    """Фон страницы комикса с растровыми точками."""
    base = {'warm': (34, 28, 52), 'alarm': (36, 14, 26), 'cold': (16, 26, 46)}[kind]
    im = Image.new('RGB', (W, H), base)
    d = ImageDraw.Draw(im)
    dot = tuple(min(255, c + 16) for c in base)
    for y in range(0, H, 22):
        for x in range((y // 22) % 2 * 11, W, 22):
            r = 3 + 2.2 * (x / W)
            d.ellipse((x - r, y - r, x + r, y + r), fill=dot)
    return im.convert('RGBA')


def tint(dst: Image.Image, color, amount: float):
    if amount <= 0.003:
        return
    over = Image.new('RGBA', dst.size, (*color, int(255 * clamp(amount))))
    dst.alpha_composite(over)


def snow(dst: Image.Image, t: float, n: int, seed: int, frozen_at: float | None = None, speed=1.0, big=False,
         twinkle=False):
    """Снег: падает, а после frozen_at висит в воздухе."""
    tt = t if frozen_at is None else min(t, frozen_at)
    layer = Image.new('RGBA', dst.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    w, h = dst.size
    for i in range(n):
        r1, r2, r3 = hashf(seed + i * 3.1), hashf(seed + i * 7.3), hashf(seed + i * 1.9)
        size = (2.0 + r3 * 4.5) * (2.2 if big else 1.0) * (w / W) ** 0.5
        v = (40 + r2 * 70) * speed * (1.6 if big else 1.0)
        y = (r1 * (h + 60) + tt * v) % (h + 60) - 30
        x = r2 * w + math.sin(tt * (0.6 + r3) + i) * 18
        al = 0.85 if not twinkle else 0.55 + 0.45 * math.sin(t * 3 + i * 1.7) ** 2
        d.ellipse((x - size, y - size, x + size, y + size), fill=(245, 250, 255, int(230 * al)))
    if big:
        layer = layer.filter(ImageFilter.GaussianBlur(2.2))
    dst.alpha_composite(layer)


def flash(dst, color, amount):
    tint(dst, color, amount)


def shake(t: float, start: float, dur: float, amp: float):
    if t < start or t > start + dur:
        return (0.0, 0.0)
    k = 1 - (t - start) / dur
    return (math.sin(t * 91) * amp * k, math.cos(t * 77) * amp * k)


def panel(page: Image.Image, rect, t: float, appear: float, draw, frm=(1, 0), border=8):
    """Панель комикса: draw(img, t_local) рисует содержимое; появляется с налётом из стороны frm."""
    if t < appear:
        return
    x, y, w, h = rect
    k = seg(t, appear, appear + 0.45)
    img = Image.new('RGBA', (w, h), (0, 0, 0, 255))
    draw(img, t - appear)
    d = pen(img)
    d.rectangle((0, 0, w - 1, h - 1), outline=(250, 246, 232, 255), width=border)
    d.rectangle((border, border, w - 1 - border, h - 1 - border), outline=(18, 10, 16, 255), width=3)
    off = (1 - back(k, 1.3)) if k < 1 else 0.0
    px = x + frm[0] * off * 260
    py = y + frm[1] * off * 260
    fade = min(1.0, k * 2.2)
    sh = Image.new('RGBA', (w, h), (0, 0, 0, int(120 * fade)))   # тень проявляется вместе с панелью
    page.alpha_composite(sh, (int(px + 14), int(py + 16)))
    if k < 1:
        r, g, b, a = img.split()
        img = Image.merge('RGBA', (r, g, b, a.point(lambda v: int(v * fade))))
    page.alpha_composite(img, (int(px), int(py)))


def pop(t: float, at: float, dur: float):
    """Масштаб/прозрачность «выпрыгивающего» элемента: (scale, alpha)."""
    if t < at or t > at + dur:
        return (0.0, 0.0)
    k = seg(t, at, at + 0.22)
    out = seg(t, at + dur - 0.25, at + dur)
    return (lerp(1.5, 1.0, back(k, 2.2)) if k < 1 else 1.0, (1 - out) * min(1, k * 3))


# ------------------------------------------------------------------ shots
@shot(0.0, 9.0)
def s01_town(f, t):
    k = ease_io(seg(t, 0, 8.8))
    cam = Cam(f, 'i01_town_top', 0.5, lerp(0.16, 0.6, k), lerp(1.0, 1.16, k))
    cam.draw_bg()
    snow(f, t, 140, 11)
    snow(f, t, 26, 41, big=True)
    flash(f, (0, 0, 0), 1 - seg(t, 0, 0.7))


@shot(9.0, 8.0)
def s02_tower(f, t):
    k = ease_io(seg(t, 0, 8))
    cam = Cam(f, 'i02_tower_inside', lerp(0.55, 0.5, k), 0.43, lerp(1.0, 1.08, k))
    cam.draw_bg()
    bob = math.sin(t * 2 * math.pi / 1.7)
    cam.put('i02_snail', 790, 648, 420, sy=1 + 0.018 * bob, sx=1 - 0.01 * bob, mode='warm')
    # колечки дыма изо рта: рот на картинке улитки ≈ (1000, 475) из 1536×1024
    bb = bbox('i02_snail')
    k_s = 420 / (bb[3] - bb[1])
    mu = 790 + (1000 - (bb[0] + bb[2]) / 2) * k_s
    mv = 648 + (475 - bb[3]) * k_s
    layer = Image.new('RGBA', f.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for j in range(6):
        age = (t - 0.6 - j * 1.4)
        if not 0 <= age <= 3.2:
            continue
        x, y = cam.pt(mu + age * 26 + math.sin(age * 2) * 10, mv - age * 70)
        r = (14 + age * 22) * cam.s
        al = int(210 * (1 - age / 3.2))
        d.ellipse((x - r, y - r * 0.6, x + r, y + r * 0.6), outline=(246, 238, 222, al), width=max(3, int(5 * cam.s)))
    f.alpha_composite(layer.filter(ImageFilter.GaussianBlur(1.6)))
    # пылинки в тёплом свете
    layer = Image.new('RGBA', f.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for i in range(40):
        x = (hashf(i) * W + t * (8 + 10 * hashf(i + 5))) % W
        y = (hashf(i + 9) * H - t * (5 + 6 * hashf(i + 2))) % H
        a = int(120 * (0.5 + 0.5 * math.sin(t * 2 + i)))
        d.ellipse((x - 2.5, y - 2.5, x + 2.5, y + 2.5), fill=(255, 220, 150, a))
    f.alpha_composite(layer)


def has_src(name: str) -> bool:
    return (SRC / f'{name}.png').exists()


SPIN_FRAMES = ('i03_spitz_spin_1', 'i03_spitz_spin_2', 'i03_spitz_spin_3', 'i03_spitz_spin_4')
LEDGE_Y = 736           # пиксель фона i03_ledge: снежная дорожка карниза, где стоят лапы
SPIN_END = 2.6          # с: шпиц бегает за хвостом; потом занос, головокружение и «ДЗЫНЬ!»


def puffs(f, cam, items):
    """Облачка снега из-под лап: items — [(u, v, возраст_с, сила)] в пикселях фона."""
    layer = Image.new('RGBA', f.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for u, v, age, power in items:
        if not 0 <= age < 0.6:
            continue
        k = age / 0.6
        x, y = cam.pt(u, v)
        r = cam.s * (8 + 26 * k) * power
        a = int(200 * (1 - k) ** 1.5 * power)
        for j, (dx, dy) in enumerate(((-1.0, -0.2), (0.0, -0.5), (1.0, -0.15))):
            rr = r * (0.8 + 0.25 * (j % 2))
            cx, cy = x + dx * r * 0.9, y + dy * r * 0.6 - k * r * 0.5
            d.ellipse((cx - rr, cy - rr * 0.75, cx + rr, cy + rr * 0.75), fill=(236, 242, 255, a))
    f.alpha_composite(layer.filter(ImageFilter.GaussianBlur(cam.s * 2)))


def contact_shadow(f, cam, u, v, width):
    """Мягкая тень под лапами — чтобы персонаж стоял на снегу, а не висел."""
    x, y = cam.pt(u, v)
    rw, rh = width * cam.s / 2, width * cam.s / 9
    layer = Image.new('RGBA', (int(rw * 2 + 40), int(rh * 2 + 40)), (0, 0, 0, 0))
    ImageDraw.Draw(layer).ellipse((20, 20, 20 + rw * 2, 20 + rh * 2), fill=(20, 24, 60, 110))
    f.alpha_composite(layer.filter(ImageFilter.GaussianBlur(8)), (int(x - rw - 20), int(y - rh - 20)))


def spin_phase(t: float) -> float:
    """Сколько кругов набегал шпиц к моменту t: круг за 0.8 с в начале, за 0.42 с к концу."""
    a, b = 1 / 0.8, 1 / 0.42
    return a * t + (b - a) * t * t / (2 * SPIN_END)


def s03_spitz_run(cam, t):
    """Бег по кругу за хвостом. Есть кадры разворота i03_spitz_spin_1..4 — берём их; нет — сжатие на развороте."""
    th = 2 * math.pi * spin_phase(t)
    depth = math.cos(th)                       # 1 — ближняя сторона круга (бежит вправо), −1 — дальняя (влево)
    u = 560 + 64 * math.sin(th)
    v = LEDGE_Y + 16 * depth
    h = 330 * (1 + 0.07 * depth)
    gallop = abs(math.sin(th * 2)) * 7         # два толчка за полкруга
    if all(has_src(n) for n in SPIN_FRAMES):
        # четверть круга → кадр: 1 — бок, бежит вправо (ближе к нам), 2 — бежит от нас, 3 — бок влево, 4 — к нам
        name = SPIN_FRAMES[int(th / (2 * math.pi) * 4 + 0.5) % 4]
        cam.put(name, u, v - gallop, h)
        return
    sx = max(0.32, abs(depth)) ** 0.6           # на краях круга шпиц «разворачивается» — сжимаем по ширине
    cam.put('i03_spitz_chase_a', u, v - gallop, h, flip=depth < 0, sx=sx, sy=1 + 0.05 * (1 - sx),
            rot=-6 * math.sin(th))


@shot(17.0, 5.0)
def s03_ledge(f, t):
    sh = shake(t, SPIN_END + 0.1, 0.4, 3)
    cam = Cam(f, 'i03_ledge', 0.42, 0.55, 1.08 + 0.02 * t, shake=sh)
    cam.draw_bg()
    snow(f, t, 90, 5, speed=1.3)
    # снежная пыль: на каждом полукруге и сильная — при заносе
    kicks = []
    ph = spin_phase(min(t, SPIN_END))
    for j in range(int(ph * 2) + 1):
        tj = j / 2
        # время, когда пройдено tj кругов (обратная к spin_phase, численно)
        lo, hi = 0.0, SPIN_END
        for _ in range(24):
            mid = (lo + hi) / 2
            lo, hi = (mid, hi) if spin_phase(mid) < tj else (lo, mid)
        thj = 2 * math.pi * tj
        kicks.append((560 + 64 * math.sin(thj), LEDGE_Y + 16 * math.cos(thj), t - lo, 0.55))
    kicks.append((540, LEDGE_Y + 4, t - SPIN_END, 1.3))
    kicks.append((600, LEDGE_Y + 6, t - SPIN_END - 0.05, 1.0))
    if t < SPIN_END:
        th = 2 * math.pi * spin_phase(t)
        contact_shadow(f, cam, 560 + 64 * math.sin(th), LEDGE_Y + 16 * math.cos(th), 140)
        s03_spitz_run(cam, t)
        puffs(f, cam, kicks)
        return
    tl = t - SPIN_END
    squash = 1 - ease_out(seg(tl, 0, 0.3))      # занос: приплюснутый, потом выпрямляется
    w = math.sin(tl * 2 * math.pi * 1.4) * 11 * (1 - 0.45 * seg(t, SPIN_END, 5))
    name = 'i03_spitz_skid' if has_src('i03_spitz_skid') and tl < 0.3 else 'i03_spitz_chase_b'
    contact_shadow(f, cam, 560, LEDGE_Y, 150)
    cam.put(name, 560 - 22 * (1 - squash), LEDGE_Y, 360, rot=w * (1 - squash) - 9 * squash,
            sx=1 + 0.16 * squash, sy=1 - 0.13 * squash)
    puffs(f, cam, kicks)
    s, a = pop(t, SPIN_END + 0.1, 1.6)
    put_img(f, sfx_word('ДЗЫНЬ!', 120, fill=(255, 214, 90)), *cam.pt(860, 250), s, rot=-12, alpha=a)


def fair_panel(img, t):
    cam = Cam(img, 'i04_fair', lerp(0.6, 0.45, ease_io(seg(t, 0, 9.5))), 0.5, 1.08)
    cam.draw_bg()
    snow(img, t, 50, 23)


def factory_panel(img, t):
    cam = Cam(img, 'i04_factory', 0.55, 0.55, lerp(1.04, 1.16, seg(t, 0, 7)))
    cam.draw_bg()
    # пар из труб
    steam(img, cam, t, [(820, 120), (980, 140)], 21)


def station_panel(img, t):
    cam = Cam(img, 'i04_station', lerp(0.58, 0.48, seg(t, 0, 5)), 0.5, 1.1)
    cam.draw_bg()
    steam(img, cam, t, [(985, 150)], 33, big=True)


def steam(img, cam, t, sources, seed, big=False):
    layer = Image.new('RGBA', img.size, (0, 0, 0, 0))
    d = ImageDraw.Draw(layer)
    for (u, v) in sources:
        for j in range(12):
            age = (t + j * 0.35) % 4.2
            x, y = cam.pt(u + age * 30 + math.sin(j + age) * 14, v - age * (60 if big else 35))
            r = (18 + age * (34 if big else 18)) * cam.s
            a = int(130 * (1 - age / 4.2))
            d.ellipse((x - r, y - r, x + r, y + r), fill=(250, 250, 255, a))
    img.alpha_composite(layer.filter(ImageFilter.GaussianBlur(8)))


@lru_cache(maxsize=None)
def shadow_screen() -> Image.Image:
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    r = np.sqrt(((xx - W * 0.5) / (W * 0.6)) ** 2 + ((yy - H * 0.45) / (H * 0.7)) ** 2)
    k = np.clip(r, 0, 1)[..., None]
    c0, c1 = np.array([255, 226, 160]), np.array([120, 52, 30])
    rgb = c0 * (1 - k ** 1.5) + c1 * k ** 1.5
    rng = np.random.default_rng(3)
    fib = np.array(Image.fromarray((rng.random((H // 3, W // 3)) * 255).astype(np.uint8))
                   .resize((W, H), Image.Resampling.BICUBIC)).astype(np.float32)[..., None] / 255
    rgb = rgb * (0.94 + 0.08 * fib)
    return Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8)).convert('RGBA')


@lru_cache(maxsize=None)
def shadow_parts() -> tuple[str, str]:
    """Режет театр теней на детей и Духа, смягчает края тени.
    Дети — нижний левый угол (x < 760, y ≥ 560 в 1536×1024), всё остальное — Дух: его левая лапа с когтями
    заходит левее середины картинки, поэтому резать прямой вертикалью нельзя — кисть отрывается."""
    im = src('i05_shadow_play')
    a = np.array(im)
    yy, xx = np.mgrid[0:im.height, 0:im.width]
    kids_zone = (xx < im.width * 760 / 1536) & (yy >= im.height * 560 / 1024)
    k_arr, s_arr = a.copy(), a.copy()
    k_arr[..., 3] = np.where(kids_zone, a[..., 3], 0)
    s_arr[..., 3] = np.where(kids_zone, 0, a[..., 3])
    kids, spirit = Image.fromarray(k_arr), Image.fromarray(s_arr)
    for key, part in (('__kids', kids), ('__spirit', spirit)):
        r, g, b, a = part.split()
        part = Image.merge('RGBA', (r.point(lambda v: 26), g.point(lambda v: 12), b.point(lambda v: 10),
                                    a.filter(ImageFilter.GaussianBlur(2.5))))
        _IMGS[key] = part
    return '__kids', '__spirit'


@shot(32.0, 8.0)
def s05_shadow(f, t):
    f.alpha_composite(shadow_screen())
    kids, spirit = shadow_parts()
    lit = seg(t, 5.6, 6.0)                                   # «Сказки, конечно.» — свет ярче, тени бледнеют
    flick = 0.06 * math.sin(t * 13) * math.sin(t * 7.3) * (1 - lit)
    tint(f, (40, 10, 0), max(0, 0.08 + flick))
    sc = H / src('i05_shadow_play').height * 0.8
    jit = (math.sin(t * 40) * 3, math.cos(t * 37) * 2)
    shadow_a = lerp(0.92, 0.35, lit)
    blit(f, kids, W * 0.5 + jit[0], H * 0.4 + jit[1], sc, alpha=shadow_a)
    k = ease_out(seg(t, 0.3, 1.5))
    sway = math.sin(t * 2.2) * 4
    bb = bbox('i05_shadow_play')
    blit(f, spirit, W * 0.5 + lerp(700, 0, k), H * 0.4 + math.sin(t * 3) * 6, sc * (1 + 0.04 * math.sin(t * 1.6)),
         rot=sway, alpha=shadow_a, anchor=(0.5, 0.5))
    tint(f, (255, 240, 200), 0.25 * lit)
    f.alpha_composite(vignette(W, H, 0.7))


@shot(40.0, 8.0)
def s06_apartment(f, t):
    tl = t
    k = ease_io(seg(tl, 0, 7.2))
    cam = Cam(f, 'p1_bg', 0.43, 0.52, lerp(1.28, 1.36, k))
    cam.draw_bg()
    snow_window(f, cam, t)
    feet = (770, 935)
    if tl < 3.2:
        bob = math.sin(tl * 2 * math.pi / 0.9)
        cam.put('p1_ksyusha_a', *feet, 640, sy=1 + 0.012 * bob, mode='warm')
    else:
        sq = 1 - 0.035 * (1 - ease_out(seg(tl, 3.2, 3.5)))
        ornament(f, cam, tl - 3.2)
        cam.put('p1_ksyusha_b', *feet, 615, sy=sq, sx=1 / sq, mode='warm')


def snow_window(f, cam, t, frozen_at=None):
    """Снег только в окне квартиры (окно на p1_bg ≈ x 800–960, y 280–420 в пикселях 1536×1024)."""
    x0, y0 = cam.pt(796, 282)
    x1, y1 = cam.pt(968, 420)
    win = Image.new('RGBA', (int(x1 - x0), int(y1 - y0)), (0, 0, 0, 0))
    snow(win, t, 18, 77, frozen_at=frozen_at, speed=0.5)
    f.alpha_composite(win, (int(x0), int(y0)))


ORN_BOX = (64, 172, 168, 330)      # шар с ниткой в p1_ksyusha_a (1024×1536), ниже пальцев и левее рукава
ORN_HOOK = (662, 499)               # точка на ветке ёлки в p1_bg (1536×1024): правая длинная ветка, под ней — стена
ORN_SIZE = 0.34                     # пикселей фона на пиксель вырезки: шар ≈ 31 px, как соседние игрушки
ORN_STRING = 6                      # нитка от ветки до петли шара, пиксели вырезки
ORN_ANCHOR = [0.5]                  # доля ширины вырезки, где нитка (уточняется при вырезке)


@lru_cache(maxsize=None)
def ornament_img() -> str:
    """Шар, вырезанный из позы A без пальцев и обрывков рукава; сверху — короткая нитка до ветки."""
    arr = np.array(src('p1_ksyusha_a').crop(ORN_BOX))
    a = arr[..., 3]
    cols = np.where(a[12] > 60)[0]                           # петля нитки (ниже края, где нет чужих штрихов)
    sx = float(cols.mean()) if len(cols) else arr.shape[1] / 2
    x = np.arange(arr.shape[1])[None, :]
    y = np.arange(arr.shape[0])[:, None]
    junk = (y < 46) & (np.abs(x - sx) > 12)                  # обрывки рукава/контуров над шаром
    arr[..., 3] = np.where(junk, 0, a)
    crop = Image.fromarray(arr, 'RGBA')
    im = Image.new('RGBA', (crop.width, crop.height + ORN_STRING), (0, 0, 0, 0))
    im.alpha_composite(crop, (0, ORN_STRING))
    d = ImageDraw.Draw(im)
    d.line([(sx, 0), (sx, ORN_STRING + 4)], fill=(58, 40, 34, 255), width=3)
    _IMGS['__ornament'] = im
    ORN_ANCHOR[0] = sx / im.width                            # где нитка: якорь по x
    return '__ornament'


def ornament(f, cam, tl):
    """Повешенный шар висит на ветке ёлки и затухающе качается (рисовать ДО Ксюши: она стоит перед ёлкой)."""
    name = ornament_img()
    swing = 10 * math.exp(-tl * 1.1) * math.sin(tl * 6.0)
    blit(f, name, *cam.pt(*ORN_HOOK), cam.s * ORN_SIZE, rot=swing, anchor=(ORN_ANCHOR[0], 0.0),
         mode='warm')


def fair_flicker_panel(img, t):
    cam = Cam(img, 'i04_fair', 0.5, 0.5, 1.12)
    cam.draw_bg()
    out = 1.0 if t > 1.5 else (0.0 if t < 0.5 else float(int(t * 14) % 3 != 0) * seg(t, 0.5, 1.5) ** 0.5)
    if out > 0:
        cam2 = Cam(img, 'i07_fair_dark', 0.5, 0.5, 1.12)
        layer = Image.new('RGBA', img.size, (0, 0, 0, 0))
        Cam(layer, 'i07_fair_dark', 0.5, 0.5, 1.12).draw_bg()
        r, g, b, a = layer.split()
        img.alpha_composite(Image.merge('RGBA', (r, g, b, a.point(lambda v: int(v * out)))))
        del cam2


GAP_X = 962             # i07_tower_gap: левый край щели (освещённая грань камня); правее — темнота щели и камни


def gap_panel(img, t):
    """Дух протискивается в щель башни головой вперёд: всё, что зашло за левый край щели, скрыто."""
    cam = Cam(img, 'i07_tower_gap', 0.6, 0.58, 1.55)
    cam.draw_bg()
    k = ease_in(seg(t, 0.2, 2.9))
    layer = Image.new('RGBA', img.size, (0, 0, 0, 0))
    wob = math.sin(t * 9) * 2 * (1 - k)
    cam_l = Cam(layer, 'i07_tower_gap', 0.6, 0.58, 1.55)
    cam_l.put('i07_spirit_sneak', lerp(740, 1160, k), 742, 230, anchor=banchor('i07_spirit_sneak', 0.55, 1.0),
              rot=lerp(3, -2, k) + wob)
    edge = cam.pt(GAP_X, 0)[0]
    a = np.array(layer)
    xs = np.arange(img.width)[None, :]
    a[..., 3] = (a[..., 3] * np.clip((edge - xs) / 3.0, 0, 1)).astype(np.uint8)   # мягкий край на 3 px
    img.alpha_composite(Image.fromarray(a))


def paw_panel(img, t):
    cam = Cam(img, 'i02_tower_inside', 0.34, 0.42, 2.1)
    cam.draw_bg(mode='')
    tint(img, (10, 4, 20), 0.35)
    k = ease_in(seg(t, 0.7, 1.3))
    sh = shake(t, 1.25, 0.3, 3)
    blit(img, 'i07_paw_gear', img.width * 0.47 + k * 150 + sh[0], img.height * 0.56 - k * 70 + sh[1],
         img.height / src('i07_paw_gear').height * 1.15, rot=-6 * k)
    if t > 1.25:
        s, a = pop(t, 1.25, 1.4)
        put_img(img, sfx_word('ЩЁЛК!', 96), img.width * 0.22, img.height * 0.3, s, rot=-10, alpha=a)


@lru_cache(maxsize=None)
def second_hand() -> str:
    """Секундная стрелка: красная, длиннее минутной, с противовесом; ось — в точке (0.5, 0.76)."""
    s = 4
    w, h = 40 * s, 520 * s
    im = Image.new('RGBA', (w, h), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    cx, cy = w // 2, int(h * 0.76)
    d.polygon([(cx - 4 * s, cy), (cx + 4 * s, cy), (cx + 1.5 * s, 8 * s), (cx - 1.5 * s, 8 * s)], fill=(168, 34, 28, 255),
              outline=(60, 12, 12, 255))
    d.rectangle((cx - 4 * s, cy, cx + 4 * s, cy + 90 * s), fill=(168, 34, 28, 255), outline=(60, 12, 12, 255))
    d.ellipse((cx - 14 * s, cy + 80 * s, cx + 14 * s, cy + 108 * s), fill=(168, 34, 28, 255), outline=(60, 12, 12, 255),
              width=s)
    d.ellipse((cx - 11 * s, cy - 11 * s, cx + 11 * s, cy + 11 * s), fill=(206, 160, 70, 255), outline=(70, 40, 12, 255),
              width=2 * s)
    im = im.resize((w // s, h // s), Image.Resampling.LANCZOS)
    _IMGS['__hand'] = im
    return '__hand'


@shot(56.0, 4.0)
def s08_clock(f, t):
    cam = Cam(f, 'p2_clock', 0.506, 0.52, lerp(1.0, 1.08, seg(t, 0, 4)))
    cam.draw_bg()
    ticks = [0.3, 1.3, 2.3]
    sec = 52
    ang = sec * 6.0
    for i, tk in enumerate(ticks):
        if t >= tk:
            ang = (sec + i + 1) * 6.0 - 6.0 * (1 - back(seg(t, tk, tk + 0.12), 3))
    if t >= 3.0:                                             # рывок к 12 — и стоп
        ang += 2.5 * math.sin(math.pi * seg(t, 3.0, 3.25))
    # длина над осью ≈ 0.76·520 = 395 пикс. картинки → до рисок циферблата (радиус ≈ 330 пикс. фона)
    blit(f, second_hand(), *cam.pt(778, 521), cam.s * 330 / 395, rot=ang, anchor=(0.5, 0.76))
    for i, tk in enumerate(ticks):
        s, a = pop(t, tk, 0.8)
        # по краям, мимо циферблата: в середине слово закрывало стрелки
        tx, ty = ((0.14, 0.2), (0.86, 0.32), (0.14, 0.62))[i]
        put_img(f, sfx_word('ТИК', 110 - i * 10), W * tx, H * ty, s, rot=(-10, 8, -6)[i], alpha=a)
    s, a = pop(t, 3.0, 0.9)
    put_img(f, sfx_word('…тик', 70, fill=(210, 220, 240)), W * 0.8, H * 0.78, s, rot=5, alpha=a * 0.9)
    fr = ease_io(seg(t, 3.25, 4.0))
    tint(f, (120, 170, 230), 0.32 * fr)
    f.alpha_composite(Image.blend(Image.new('RGBA', f.size, (0, 0, 0, 0)), frost_overlay(W, H), fr))


def window_frozen_panel(img, t):
    cam = Cam(img, 'p4_window', 0.5, 0.5, lerp(1.1, 1.18, seg(t, 0, 8)))
    cam.draw_bg()
    x0, y0 = cam.pt(330, 160)
    x1, y1 = cam.pt(1200, 860)
    win = Image.new('RGBA', (max(1, int(x1 - x0)), max(1, int(y1 - y0))), (0, 0, 0, 0))
    snow(win, 30.0 + t * 0.0, 70, 91, frozen_at=30.0, twinkle=True)
    img.alpha_composite(win, (int(x0), int(y0)))


def sveta_panel(img, t):
    cam = Cam(img, 'i09_square_tree', 0.58, 0.55, lerp(1.05, 1.12, seg(t, 0, 6)))
    cam.draw_bg()
    cam.put('i09_sveta_frozen', 1080, 980, 640, mode='frozen')
    snow(img, 30.0, 40, 17, frozen_at=30.0, twinkle=True)


def nika_panel(img, t):
    cam = Cam(img, 'i07_fair_dark', 0.45, 0.55, 1.15)
    cam.draw_bg()
    cam.put('i09_nika_frozen', 640, 1024, 760, mode='frozen')


@shot(68.0, 5.0)
def s10_face(f, t):
    cam = Cam(f, 'p3_bg', 0.5, 0.5, 1.0 + 0.04 * ease_io(seg(t, 0, 5)))
    cam.draw_bg()
    k = ease_io(seg(t, 1.2, 1.6))                            # улыбка наплывом переходит в испуг
    cam.put('p3_ksyusha_smile', 768, 1024, 975, mode='warm', alpha=1 - ease_io(seg(t, 1.4, 1.7)))
    cam.put('p3_ksyusha_shock', 768, 1024, 975, mode='warm', alpha=k)
    if t >= 1.2:
        s, a = pop(t, 1.2, 99)
        put_img(f, sfx_word('?!', 130), W * 0.68, H * 0.13, s, rot=10, alpha=a)
    tint(f, (120, 170, 230), 0.12)
    f.alpha_composite(Image.blend(Image.new('RGBA', f.size, (0, 0, 0, 0)), frost_overlay(W, H), 0.45))


@shot(73.0, 7.0)
def s11_sofa(f, t):
    k = ease_io(seg(t, 0, 7))
    cam = Cam(f, 'p5_under_sofa', 0.5, 0.52, lerp(1.0, 1.3, k))
    cam.draw_bg()
    tint(f, (6, 10, 30), 0.3)
    show = ease_io(seg(t, 2.0, 3.0))
    blink = 0.15 if 4.6 < t < 4.75 else 1.0
    cam.put('p5_spitz_peek', 768, 640, 300, sy=blink, anchor=(0.5, 0.75), alpha=show)
    for at, x in ((1.2, 0.3), (4.9, 0.7)):
        s, a = pop(t, at, 1.4)
        put_img(f, sfx_word('скуль…', 64, fill=(220, 225, 245)), W * x, H * 0.36, s, rot=-6, alpha=a * 0.95)
    f.alpha_composite(vignette(W, H, 0.6 + 0.3 * seg(t, 6.3, 7)))
    tint(f, (120, 170, 230), 0.08)


@lru_cache(maxsize=None)
def title_words() -> tuple[str, str]:
    _IMGS['__t1'] = sfx_word('Операция:', 150, fill=(255, 240, 200))
    _IMGS['__t2'] = sfx_word('Новый год', 190, fill=(246, 200, 80))
    return '__t1', '__t2'


@shot(80.0, 4.0)
def s12_title(f, t):
    yy = Image.new('RGBA', f.size, (14, 18, 40, 255))
    f.alpha_composite(yy)
    glow = vignette(W, H, 1.0)
    f.alpha_composite(glow)
    snow(f, 40.0, 120, 61, frozen_at=40.0, twinkle=True)
    t1, t2 = title_words()
    s1 = lerp(1.12, 1.0, ease_out(seg(t, 0.4, 1.4)))
    s2 = lerp(1.12, 1.0, ease_out(seg(t, 0.8, 1.8)))
    blit(f, t1, W / 2, H * 0.40, s1, rot=-3, alpha=ease_io(seg(t, 0.4, 1.1)))
    blit(f, t2, W / 2, H * 0.58, s2, rot=2, alpha=ease_io(seg(t, 0.8, 1.5)))
    flash(f, (0, 0, 0), seg(t, 3.2, 4.0))


# ------------------------------------------------------------------ frame
def caption_layer(f: Image.Image, t: float):
    for a, b, text, _ in CAPTIONS:
        if not a <= t <= b:
            continue
        plate = caption_plate(text)
        k = seg(t, a, a + 0.25)
        out = seg(t, b - 0.25, b)
        s = lerp(0.92, 1.0, back(k, 2)) if k < 1 else 1.0
        blit_img = plate
        x = 70 + plate.width / 2
        y = H - 30 - plate.height / 2
        put_img(f, blit_img, x, y, s, rot=-0.8, alpha=(1 - out) * min(1, k * 3))


# ------------------------------------------------------------------ audio
def note_freq(midi: float) -> float: return 440.0 * 2 ** ((midi - 69) / 12)


def music_box(buf, t0, midi, gain=0.25, tau=1.1):
    """Нота музыкальной шкатулки: несколько затухающих гармоник с лёгкой негармоничностью."""
    f0 = note_freq(midi)
    n = int(SR * tau * 4)
    i0 = int(t0 * SR)
    if i0 >= len(buf):
        return
    n = min(n, len(buf) - i0)
    tt = np.arange(n) / SR
    env = np.minimum(1, tt / 0.003)
    s = (np.sin(2 * np.pi * f0 * tt) * np.exp(-tt / tau)
         + 0.35 * np.sin(2 * np.pi * f0 * 2.01 * tt) * np.exp(-tt / (tau * 0.45))
         + 0.12 * np.sin(2 * np.pi * f0 * 4.2 * tt) * np.exp(-tt / (tau * 0.18)))
    buf[i0:i0 + n] += gain * env * s


def drone(buf, t0, t1, midi, gain=0.08):
    i0, i1 = int(t0 * SR), min(len(buf), int(t1 * SR))
    tt = np.arange(i1 - i0) / SR
    env = np.minimum(1, tt / 1.5) * np.minimum(1, (tt[-1] - tt) / 1.0)
    f0 = note_freq(midi)
    s = np.sin(2 * np.pi * f0 * tt) + 0.5 * np.sin(2 * np.pi * f0 * 1.5 * tt) + 0.25 * np.sin(2 * np.pi * f0 * 2 * tt)
    buf[i0:i1] += gain * env * s * (0.8 + 0.2 * np.sin(2 * np.pi * 0.3 * tt))


def noise_burst(buf, t0, dur, gain, lp=0.08, rng=None):
    rng = rng or np.random.default_rng(int(t0 * 100))
    i0 = int(t0 * SR)
    n = min(int(dur * SR), len(buf) - i0)
    x = rng.standard_normal(n)
    y = np.zeros(n)
    acc = 0.0
    for i in range(n):                                       # однополюсный НЧ-фильтр
        acc += lp * (x[i] - acc)
        y[i] = acc
    env = np.sin(np.pi * np.arange(n) / n) ** 2
    buf[i0:i0 + n] += gain * y * env


def wind(buf, t0, t1, gain):
    rng = np.random.default_rng(5)
    i0, i1 = int(t0 * SR), min(len(buf), int(t1 * SR))
    n = i1 - i0
    x = rng.standard_normal(n)
    k = np.exp(-np.arange(0, 400) / 60.0)
    y = np.convolve(x, k / k.sum(), mode='same')
    tt = np.arange(n) / SR
    env = (0.6 + 0.4 * np.sin(2 * np.pi * 0.17 * tt) ** 2) * np.minimum(1, tt / 1.2) * np.minimum(1, (tt[-1] - tt) / 1.2)
    buf[i0:i1] += gain * y / (np.abs(y).max() + 1e-9) * env


def whimper(buf, t0, gain=0.12):
    n = int(0.55 * SR)
    i0 = int(t0 * SR)
    tt = np.arange(n) / SR
    f = 760 - 260 * tt / 0.55 + 18 * np.sin(2 * np.pi * 9 * tt)
    ph = 2 * np.pi * np.cumsum(f) / SR
    env = np.sin(np.pi * tt / 0.55) ** 1.5
    buf[i0:i0 + n] += gain * env * (np.sin(ph) + 0.3 * np.sin(2 * ph))


def bell(buf, t0, midi, gain=0.2):
    f0 = note_freq(midi)
    n = int(2.5 * SR)
    i0 = int(t0 * SR)
    n = min(n, len(buf) - i0)
    tt = np.arange(n) / SR
    s = sum(a * np.sin(2 * np.pi * f0 * r * tt) * np.exp(-tt / d)
            for a, r, d in ((1, 1, 1.2), (0.6, 2.76, 0.6), (0.4, 5.4, 0.3), (0.25, 8.9, 0.15)))
    buf[i0:i0 + n] += gain * s


def load_audio(path: Path) -> np.ndarray:
    out = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-f', 's16le', '-ac', '1', '-ar', str(SR), '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(out, dtype=np.int16).astype(np.float32) / 32768


def reverb(x: np.ndarray) -> np.ndarray:
    y = x.copy()
    for d, g in ((0.031, 0.35), (0.047, 0.3), (0.071, 0.25), (0.113, 0.2), (0.17, 0.14)):
        k = int(d * SR)
        y[k:] += g * x[:-k]
    return y


# музыка игры: (трек, с какой секунды трека, начало, конец, громкость, нарастание, затухание)
# Один трек на весь ролик, без склеек: в тревоге он тише, с остановкой времени уходит «под лёд», к названию открывается.
SCORE = [('mus_menu', 0.0, 0.0, DUR, 0.95, 1.2, 1.6)]
LEVEL = [(0, 0.9), (31.0, 0.9), (33.5, 0.6), (39.0, 0.6), (42.0, 1.0), (46.5, 1.0), (50.0, 0.45), (55.0, 0.4), (58.5, 0.3), (61.0, 0.45),
         (78.0, 0.45), (81.0, 1.0), (DUR, 1.0)]
ICE = [(0, 0), (31.0, 0), (33.5, 0.4), (39.0, 0.4), (41.5, 0), (46.5, 0), (50.0, 0.7), (58.5, 0.95), (78.0, 0.95), (81.0, 0), (DUR, 0)]
SAMPLES = [('voice_spitz', 18.2, 0.6, 1.1), ('voice_spitz', 19.0, 0.6, 1.15), ('sfx_train_horn', 28.0, 0.3, 1.0), ('sfx_steam_hiss', 28.4, 0.2, 1.0)]   # (звук, момент, громкость, скорость)


def build_audio(path: Path):
    n = int(DUR * SR)
    music = np.zeros(n, np.float32)
    fx = np.zeros(n, np.float32)
    beat = 60 / 96
    # уютный вальс (0–48 с): 8 тактов, повтор
    mel = [(76, 79, 84), (83, 79, 76), (77, 81, 86), (84, 83, 79), (76, 79, 84), (86, 84, 81), (79, 77, 74), (72, None, None)]
    bass = [48, 43, 41, 43, 48, 41, 43, 48]
    chords = [(64, 67), (62, 67), (65, 69), (62, 67), (64, 67), (65, 69), (62, 65), (64, 67)]
    bar = 0
    t = 0.3
    while t < 47.6:
        i = bar % 8
        for j, m in enumerate(mel[i]):
            if m is not None:
                music_box(music, t + j * beat, m, 0.22)
        music_box(music, t, bass[i], 0.16, tau=1.6)
        for j in (1, 2):
            for c in chords[i]:
                music_box(music, t + j * beat, c, 0.05, tau=0.6)
        t += 3 * beat
        bar += 1
    # тревога (48–56): низкий гул, удары сердца, редкие диссонансы
    drone(music, 48.0, 56.0, 45, 0.07)
    for k in range(13):
        tb = 48.2 + k * beat
        music_box(music, tb, 33, 0.25, tau=0.25)
    for tb, m in ((48.6, 69), (49.9, 70), (51.2, 69), (52.5, 75), (53.8, 72), (55.1, 71)):
        music_box(music, tb, m, 0.16, tau=0.9)
    # 56–60: тишина, только тиканье (игровой звук)
    tick = load_audio(TICK_SFX) if TICK_SFX.exists() else np.zeros(1)
    for tk, g in ((56.3, 1.0), (57.3, 1.0), (58.3, 1.0), (59.0, 0.45)):
        i0 = int(tk * SR)
        fx[i0:i0 + len(tick)] += g * tick[:n - i0] * 0.9
    # замерший город (60–68): стеклянные ноты
    for tb, m in ((60.4, 88), (61.6, 83), (62.8, 79), (64.0, 81), (65.2, 76), (66.4, 84)):
        music_box(music, tb, m, 0.14, tau=2.4)
    # лицо Ксюши (68–73)
    for tb, m in ((68.4, 72), (69.2, 76), (70.0, 79), (71.6, 77)):
        music_box(music, tb, m, 0.12, tau=1.6)
    # под диваном (73–80)
    drone(music, 73.0, 80.0, 40, 0.04)
    whimper(fx, 74.2)
    whimper(fx, 77.9, 0.1)
    # титр (80–84)
    for j, m in enumerate((60, 64, 67, 72, 76)):
        music_box(music, 80.3 + j * 0.09, m, 0.2, tau=2.0)
    bell(fx, 80.65, 84, 0.12)
    # шумы
    wind(fx, 0.0, 9.0, 0.05)
    wind(fx, 17.0, 22.0, 0.05)
    bell(fx, 19.7, 91, 0.1)
    for tb in (22.2, 24.8, 27.4, 48.1, 50.0, 52.2, 60.1, 62.0, 64.0):
        noise_burst(fx, tb, 0.35, 0.18)
    for k in range(12):                                     # глухое сердце под тревогой: нота ля, она есть в треке
        music_box(fx, 48.6 + k * beat, 33, 0.12, tau=0.25)
    noise_burst(fx, 54.15, 0.12, 0.3, lp=0.3)                # щелчок шестерёнки
    music = reverb(music)
    # голос
    voice = np.zeros(n, np.float32)
    for a, b, _text, vid in CAPTIONS:
        if vid is None:
            continue
        for ext in ('wav', 'mp3', 'ogg', 'm4a'):
            p = VOICE / f'intro_{vid:02d}.{ext}'
            if p.exists():
                v = load_audio(p)
                i0 = int(a * SR)
                voice[i0:i0 + len(v)] += v[:n - i0]
                break
    duck = np.convolve((np.abs(voice) > 0.02).astype(np.float32), np.ones(SR // 4) / (SR // 4), mode='same')
    music *= 1 - 0.55 * np.clip(duck * 3, 0, 1)
    for name, at_, gain, rate in SAMPLES:
        C.sample(fx, name, at_, gain, rate)
    C.mixdown(path, np.zeros(n, np.float32), fx, SCORE, voice=voice, level=LEVEL, ice=ICE, duck_by=0.3, fade_out=1.0)


# ------------------------------------------------------------------ main


# ------------------------------------------------------------------ режиссура
sys.modules.setdefault('render_intro', sys.modules[__name__])   # запуск скриптом: cine должен увидеть этот же модуль
import cine as C                                            # noqa: E402  (после определений: cine берёт их отсюда)

WARM = {'i02_snail': (0.7, 0), 'p1_ksyusha_b': (0.6, 0), 'p3_ksyusha_smile': (0.8, 0), 'p3_ksyusha_shock': (0.8, 0)}
SHOTS[:] = C.comic([
    (0.0, 'warm', [((60, 50, 560, 980), 0.0, C.native(s01_town), 8.6),
                   ((650, 50, 1210, 500), 9.0, C.native(s02_tower), 7.6),
                   ((650, 580, 1210, 450), 17.0, C.native(s03_ledge), 4.2)]),
    (22.0, 'warm', [((60, 50, 885, 980), 22.0, C.native(fair_panel), 7.0),
                    ((975, 50, 885, 480), 24.8, C.native(factory_panel), 6.0),
                    ((975, 550, 885, 480), 27.4, C.native(station_panel), 6.0)]),
    (32.0, 'warm', [((60, 50, 1130, 980), 32.0, C.view(s05_shadow, 0.52), 7.6),
                    ((1220, 50, 640, 980), 40.0, C.native(s06_apartment), 7.0)]),
    (48.0, 'alarm', [((60, 50, 1090, 480), 48.0, C.native(fair_flicker_panel), 5.0),
                     ((1180, 50, 680, 980), 50.0, C.native(gap_panel), 4.0),
                     ((60, 560, 1090, 470), 52.9, C.native(paw_panel), 2.4)]),
    (56.0, 'cold', [((60, 50, 885, 480), 56.0, C.view(s08_clock, 0.5), 99),
                    ((975, 50, 885, 480), 60.0, C.native(window_frozen_panel), 6.0),
                    ((60, 550, 885, 480), 62.1, C.native(sveta_panel), 5.0),
                    ((975, 550, 885, 480), 64.3, C.native(nika_panel), 4.0)]),
    (68.0, 'cold', [((60, 50, 885, 980), 68.0, C.view(s10_face, 0.5), 99),
                    ((975, 50, 885, 980), 73.0, C.view(s11_sofa, 0.5), 99)]),
], (80.0, s12_title), DUR)

FILM = C.Film('intro', OUT, DUR, SHOTS, build_audio, top=caption_layer, live=WARM)
render = FILM.render

if __name__ == '__main__':
    FILM.main()
