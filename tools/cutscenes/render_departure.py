#!/usr/bin/env python3
"""Ролик «Отправление экспресса» (express_departure.mp4) для сцены после титров (src/ui/PostCredits.vue).

Раскадровка и список картинок — docs/cutscenes/EXPRESS_DEPARTURE_CHATGPT.md, картинки — docs/cutscenes/express_departure/.
Вокзал стоит, поезд собран из деталей и по-настоящему уходит влево: свисток Моржика, дверь, гудок, колёса буксуют,
сцепки дёргают вагоны по очереди, разгон; во втором вагоне к окну встаёт тень М.; хвостовой с красным фонарём;
из тамбура вылетает билетик и ложится на перрон (наезд). Крупный план билета с именем Ксюши рисует игра, не ролик.

Слои снизу вверх: пустой перрон A1 → свет окон на брусчатке → вагоны (хвост первым) → паровоз, колёса, дышло →
пар → Моржик → передний план A2 → билетик → снег, табло часов, виньетка.

Мир — пиксели фона 2880×1080 (bg_station_t23). Детали поезда нарисованы ×2 и ставятся с масштабом 0,5;
места подобраны сверкой с bg_station_t23 (паровоз совпадает почти попиксельно, вагоны — на глаз).
Картинок ☆ из задания (струя пара E2, часы F1, билетик G2, крупный план G3) нет — их заменяет код.

    python3 tools/cutscenes/render_departure.py                 # → public/assets/video/express_departure.mp4
    python3 tools/cutscenes/render_departure.py --stills 0,3,8   # кадры PNG в /tmp/departure_stills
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
from render_intro import lerp, seg, ease_io, ease_out, hashf  # noqa: E402

ROOT = R.ROOT
SRC = ROOT / 'docs/cutscenes/express_departure'
BG_TRAIN = ROOT / 'public/assets/img/backgrounds/bg_station_t23.webp'
M_SHADOW = ROOT / 'public/assets/img/characters/m_shadow.png'
SFX = ROOT / 'public/assets/audio/sfx'
OUT = ROOT / 'public/assets/video/express_departure.mp4'
W, H, FPS = R.W, R.H, R.FPS
OUT_W, OUT_H = R.OUT_W, R.OUT_H
SR = R.SR
DUR = 12.0

# ------------------------------------------------------------------ разметка (пиксели фона 2880×1080)
PART = 0.5                     # детали поезда нарисованы ×2
LOCO_TL = (550, 209)           # левый верхний угол express_loco_body.png ×0,5 (сверка с фоном: расхождение ≈9)
WHEEL_C = (368.0, 429.0)       # центр первого ведущего колеса относительно LOCO_TL; второе — на WHEEL_GAP правее
WHEEL_GAP = 100.0              # = расстояние между проушинами дышла ×0,5
WHEEL_D = 95.0                 # диаметр ведущего колеса в фоне
PIN_R = 144 / 496 * WHEEL_D    # палец кривошипа: (+144, +3) от центра на колесе 496 px
ROD_EYE = (411.5 * PART, 63.5 * PART)   # центр левой проушины дышла в уменьшенной картинке
CHIMNEY = (280, 46)            # верх трубы относительно LOCO_TL
CYLINDER = (330, 360)          # низ цилиндра (откуда бьёт пар) относительно LOCO_TL
# Вагоны: (картинка, x левого верхнего угла при t=0, y). Вагон 2 — пустое купе для тени М. (на скорости её не
# разглядеть, поэтому М. встаёт к окну, пока поезд только трогается), 3 — дверь Моржика, 4 — как в фоне
# (дверь закрыта), хвостовой с красным фонарём последним. Шаг подобран по фону (вагоны 1–4).
CARS = [
    ('express_car', 1415, 371),
    ('express_car_window_empty', 1806, 370),
    ('door', 2167, 369),
    ('express_car_door_closed', 2527, 369),
    ('express_car', 2885, 371),
    ('express_car', 3276, 371),
    ('express_car_tail', 3667, 371),
]
TAIL_END = 3667 + 1012 * PART  # правый край хвостового фонаря при t=0
WALRUS_FEET = (2372, 682)      # нижняя ступенька вагона 3
WALRUS_H = 205                 # рост Моржика в кадре, px
TICKET_AT = (1240, 862)        # где билетик ложится на перрон (мир)
TICKET_FROM = (1560, 520)      # откуда он вылетает (тамбур проходящего вагона)

# ------------------------------------------------------------------ тайминг, с
T_DOOR = 2.55                  # дверь захлопнулась
T_HORN = 3.0                   # 00:00, гудок
T_SLIP = (3.75, 4.45)          # колёса буксуют на месте
T_GO = 4.4                     # паровоз трогается
GO_DUR = 5.6                   # за это время хвост уходит за левый край кадра
CAR_LAG = 0.075                # каждый вагон трогается позже предыдущего
T_TICKET = (7.6, 9.3)          # полёт билетика
CAM = ((0.0, 600.0), (4.2, 540.0), (9.4, 300.0))   # левый край камеры по миру
ZOOM = (10.4, 11.9, 2.4)       # наезд на билет: начало, конец, увеличение
WALRUS_TIMES = (0.0, 0.35, 0.7, 1.1, 1.6, 1.9, 2.15, 2.4, 2.55)   # смена кадров листа Моржика


def cam_x(t: float) -> float:
    (t0, x0), (t1, x1), (t2, x2) = CAM
    if t < t1:
        return lerp(x0, x1, ease_io(seg(t, t0, t1)))
    return lerp(x1, x2, ease_io(seg(t, t1, t2)))


def travel(t: float) -> float:
    """Путь поезда влево (px мира): разгон с места по квадрату; хвост уходит за левый край кадра."""
    k = max(0.0, t - T_GO) / GO_DUR
    return (TAIL_END - CAM[2][1] + 40) * k * k


def speed(t: float) -> float:
    return (travel(t + 0.02) - travel(t - 0.02)) / 0.04


def car_shift(i: int, t: float) -> float:
    """Сдвиг i-го звена (0 — паровоз) с запаздыванием сцепки и отскоком."""
    lag = i * CAR_LAG
    d = travel(t - lag)
    since = t - (T_GO + lag)
    if since > 0:
        d += 5.0 * math.sin(since * 26) * math.exp(-since * 7)
    return d


def walrus_index(t: float) -> int | None:
    for i in range(8):
        if WALRUS_TIMES[i] <= t < WALRUS_TIMES[i + 1]:
            return i
    return None


# ------------------------------------------------------------------ картинки
def _load(name: str) -> Image.Image:
    return Image.open(SRC / f'{name}.png').convert('RGBA')


@lru_cache(maxsize=None)
def part(name: str) -> Image.Image:
    im = _load('express_car_door_open' if name == 'door' else name)
    return im.resize((round(im.width * PART), round(im.height * PART)), Image.Resampling.LANCZOS)


@lru_cache(maxsize=None)
def empty_bg() -> Image.Image:
    return Image.open(SRC / 'bg_station_departure_empty.png').convert('RGBA')


@lru_cache(maxsize=None)
def foreground() -> Image.Image:
    """A2: передний план на ровном #00FF00 → прозрачность с подавлением зелёной каймы."""
    a = np.asarray(Image.open(SRC / 'fg_station_departure.png').convert('RGB')).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    green = g - np.maximum(r, b)
    alpha = np.clip(1 - (green - 40) / 70, 0, 1)
    a[..., 1] = np.minimum(g, np.maximum(r, b) + 8)
    out = np.dstack([a, alpha * 255]).astype(np.uint8)
    return Image.fromarray(out).filter(ImageFilter.SMOOTH)


@lru_cache(maxsize=None)
def bg_cloud() -> tuple[Image.Image, tuple[int, int]]:
    """Облако пара над трубой из фона с поездом: разница с пустым перроном выше паровоза."""
    x0, y0, x1, y1 = 760, 60, 1280, 262
    full = Image.open(BG_TRAIN).convert('RGBA').crop((x0, y0, x1, y1))
    empty = empty_bg().crop((x0, y0, x1, y1))
    d = np.abs(np.asarray(full).astype(int) - np.asarray(empty).astype(int))[..., :3].sum(2)
    m = Image.fromarray((np.clip((d - 30) * 4, 0, 255)).astype(np.uint8)).filter(ImageFilter.MaxFilter(3))
    m = m.filter(ImageFilter.GaussianBlur(1.2))
    full.putalpha(m)
    return full, (x0, y0)


@lru_cache(maxsize=None)
def puff_frames() -> tuple[Image.Image, ...]:
    sheet = _load('fx_steam_puff_sheet')
    return tuple(sheet.crop((i * 256, 0, i * 256 + 256, 256)) for i in range(8))


@lru_cache(maxsize=None)
def puff(i: int, size: int, alpha_q: int) -> Image.Image:
    im = puff_frames()[i].resize((size, size), Image.Resampling.BILINEAR)
    if alpha_q < 20:
        a = np.asarray(im).copy()
        a[..., 3] = (a[..., 3].astype(np.float32) * alpha_q / 20).astype(np.uint8)
        im = Image.fromarray(a)
    return im


@lru_cache(maxsize=None)
def wheel_img() -> Image.Image:
    im = _load('express_loco_wheel')
    s = round(WHEEL_D * 512 / 496)
    return im.resize((s, s), Image.Resampling.LANCZOS)


@lru_cache(maxsize=None)
def walrus_frame(i: int) -> Image.Image:
    sheet = _load('walrus_whistle_sheet')
    c = sheet.crop(((i % 4) * 384, (i // 4) * 384, (i % 4) * 384 + 384, (i // 4) * 384 + 384))
    s = WALRUS_H / (377 - 55)
    return c.resize((round(384 * s), round(384 * s)), Image.Resampling.LANCZOS)


@lru_cache(maxsize=None)
def window_mask() -> Image.Image:
    """Стекло среднего окна вагона для тени М.: где C5 отличается от C1."""
    a = np.asarray(part('express_car')).astype(int)
    b = np.asarray(part('express_car_window_empty')).astype(int)
    d = (np.abs(a - b)[..., :3].sum(2) > 60).astype(np.uint8) * 255
    m = Image.fromarray(d).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(5))
    return m.filter(ImageFilter.GaussianBlur(0.8))


@lru_cache(maxsize=None)
def m_shadow() -> Image.Image:
    im = Image.open(M_SHADOW).convert('RGBA')
    a = np.asarray(im).copy()
    a[..., :3] = (18, 12, 22)
    a[..., 3] = (a[..., 3].astype(np.float32) * 0.9).astype(np.uint8)
    h = 118                    # голова и плечи заполняют окно
    return Image.fromarray(a).resize((round(im.width * h / im.height), h), Image.Resampling.LANCZOS)


def car_with_shadow(t: float) -> Image.Image:
    """Вагон 2: силуэт М. встаёт к окну, когда поезд трогается, и уходит вглубь купе, к хвосту."""
    car = part('express_car_window_empty')
    a_m = seg(t, 4.5, 5.0) * (1 - seg(t, 7.0, 7.6))
    if a_m <= 0.01:
        return car
    car = car.copy()
    mask = window_mask()
    x0, y0, x1, _ = mask.getbbox()
    sil = m_shadow()
    layer = Image.new('RGBA', car.size, (0, 0, 0, 0))
    sx = lerp(x0 - sil.width * 0.2, x1 - sil.width * 0.8, ease_io(seg(t, 4.5, 7.6)))
    layer.alpha_composite(sil, (int(sx), int(y0 + 8)))
    a = np.asarray(layer).copy()
    a[..., 3] = (a[..., 3].astype(np.float32) * np.asarray(mask).astype(np.float32) / 255 * a_m).astype(np.uint8)
    car.alpha_composite(Image.fromarray(a))
    return car


@lru_cache(maxsize=None)
def window_glow() -> Image.Image:
    """Тёплое пятно света от окон вагона на брусчатке."""
    w, h = 330, 90
    yy, xx = np.mgrid[0:h, 0:w].astype(np.float32)
    r = ((xx - w / 2) / (w / 2)) ** 2 + ((yy - h / 2) / (h / 2)) ** 2
    a = np.clip(1 - r, 0, 1) ** 1.8 * 70
    return Image.fromarray(np.dstack([np.full((h, w), 255), np.full((h, w), 190), np.full((h, w), 100), a])
                           .astype(np.uint8))


@lru_cache(maxsize=None)
def ticket_small() -> Image.Image:
    im = _load('ui_return_ticket')
    w = 150
    return im.resize((w, round(im.height * w / im.width)), Image.Resampling.LANCZOS)


@lru_cache(maxsize=None)
def clock_plate(text: str) -> Image.Image:
    """Табло вокзальных часов (картинки F1 нет — цифры пишет код)."""
    f = R.font(62, 650)
    tw = int(f.getlength('00:00'))
    pw, ph = tw + 70, 96
    im = Image.new('RGBA', (pw + 14, ph + 14), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    d.rounded_rectangle((10, 12, pw + 10, ph + 12), 14, fill=(7, 10, 19, 150))
    d.rounded_rectangle((2, 2, pw, ph), 14, fill=(28, 21, 23, 255), outline=(133, 101, 64, 255), width=4)
    d.rounded_rectangle((10, 10, pw - 8, ph - 8), 9, outline=(57, 41, 33, 255), width=3)
    l, tp, r, b = f.getbbox(text)
    d.text(((pw - (r - l)) / 2 - l + 1, (ph - (b - tp)) / 2 - tp + 1), text, font=f, fill=(240, 199, 126, 255))
    return im


# ------------------------------------------------------------------ пар
def puffs_at(t: float) -> list[tuple[float, float, int, int, float]]:
    """Все клубы пара в момент t: (x, y мира, кадр листа, размер, прозрачность)."""
    out = []
    births: list[tuple[float, float, float]] = []   # (момент, масштаб, подъём)
    for k in range(14):                              # гудок: столб пара из трубы
        births.append((T_HORN + k * 0.11, 2.0 + 0.5 * hashf(k * 3.3), 170))
    tb, k = 0.2, 0                                   # дыхание на стоянке и «пых-пых» разгона
    while tb < DUR:
        if tb < T_HORN - 0.1 or tb > T_GO + 0.3:
            births.append((tb, 1.4 + 0.5 * hashf(k * 7.1), 100))
        v = speed(tb)
        tb += 0.9 if v < 1 else max(0.14, 0.55 - v / 2200)
        k += 1
    life = 1.9
    for k, (tb, sc, rise) in enumerate(births):
        age = t - tb
        if age < 0 or age > life:
            continue
        cx = LOCO_TL[0] + CHIMNEY[0] - car_shift(0, tb)          # место рождения — где была труба
        cy = LOCO_TL[1] + CHIMNEY[1]
        k_ = age / life
        x = cx + age * (40 + 30 * hashf(k * 1.7)) + math.sin(age * 2 + k) * 8
        y = cy - 20 - rise * age * (1 - 0.35 * k_)
        out.append((x, y, min(7, int(k_ * 8)), int(150 * sc * (0.55 + 0.9 * k_)), 1 - seg(k_, 0.65, 1)))
    for k in range(18):                              # струи из цилиндров: буксование и первые обороты
        tb = T_SLIP[0] - 0.05 + k * 0.09
        age = t - tb
        if age < 0 or age > 1.3:
            continue
        cx = LOCO_TL[0] + CYLINDER[0] - car_shift(0, tb)
        cy = LOCO_TL[1] + CYLINDER[1] + 10
        k_ = age / 1.3
        x = cx - 30 - age * (160 + 60 * hashf(k))
        y = cy + age * 20 - 10 * hashf(k * 2.1)
        out.append((x, y, min(7, int(k_ * 8)), int(260 * (0.6 + k_)), 0.9 * (1 - seg(k_, 0.5, 1))))
    return out


# ------------------------------------------------------------------ кадр
BAND = (180, 760)              # полоса мира, где ходит поезд (по y)


def motion_blur(band: Image.Image, length: int) -> Image.Image:
    """Размытие движения по горизонтали (премультиплированная альфа, скользящее среднее)."""
    if length < 2:
        return band
    a = np.asarray(band).astype(np.float32)
    al = a[..., 3:4] / 255
    pm = np.concatenate([a[..., :3] * al, a[..., 3:4]], axis=2)
    pad = np.pad(pm, ((0, 0), (length, length), (0, 0)), mode='constant')
    c = np.cumsum(pad, axis=1)
    half = length // 2
    w = pm.shape[1]
    s = (c[:, length + half: length + half + w] - c[:, length - half - 1: length - half - 1 + w]) / (2 * half + 1)
    alpha = s[..., 3:4]
    rgb = np.where(alpha > 0.5, s[..., :3] / np.maximum(alpha, 1e-3) * 255, 0)
    return Image.fromarray(np.concatenate([np.clip(rgb, 0, 255), np.clip(alpha, 0, 255)], axis=2).astype(np.uint8))


def train_band(t: float, cam: float) -> tuple[Image.Image, tuple[float, int]]:
    y0, y1 = BAND
    band = Image.new('RGBA', (W + 600, y1 - y0), (0, 0, 0, 0))   # запас слева и справа под размытие
    ox = cam - 300
    # вагоны — хвост первым, чтобы сцепка переднего лежала поверх
    for i in range(len(CARS) - 1, -1, -1):
        name, x, y = CARS[i]
        xw = x - car_shift(i + 1, t)
        if xw - ox > band.width or xw + 520 - ox < 0:
            continue
        if name == 'door':
            im = part('express_car_door_open' if t < T_DOOR else 'express_car_door_closed')
        elif name == 'express_car_window_empty':
            im = car_with_shadow(t)
        else:
            im = part(name)
        band.alpha_composite(im, (int(round(xw - ox)), y - y0))
    # паровоз, колёса, дышло
    lx = LOCO_TL[0] - car_shift(0, t)
    if lx + 1100 - ox > 0:
        band.alpha_composite(part('express_loco_body'), (int(round(lx - ox)), LOCO_TL[1] - y0))
        slip = 7.5 * ease_io(seg(t, *T_SLIP))                    # буксование: колёса крутятся на месте
        theta = travel(t) / (WHEEL_D / 2) + slip                  # против часовой: поезд идёт влево
        wim = wheel_img().rotate(math.degrees(theta), resample=Image.Resampling.BICUBIC)
        pin = (math.cos(theta) * PIN_R, -math.sin(theta) * PIN_R)
        for k in range(2):
            cx = lx + WHEEL_C[0] + k * WHEEL_GAP
            cy = LOCO_TL[1] + WHEEL_C[1]
            band.alpha_composite(wim, (int(round(cx - wim.width / 2 - ox)), int(round(cy - wim.height / 2 - y0))))
        rod = part('express_loco_rod')                            # обе проушины на одной фазе: дышло ходит по кругу
        ex = lx + WHEEL_C[0] + pin[0]
        ey = LOCO_TL[1] + WHEEL_C[1] + pin[1]
        band.alpha_composite(rod, (int(round(ex - ROD_EYE[0] - ox)), int(round(ey - ROD_EYE[1] - y0))))
    blur = int(min(46, speed(t) / FPS * 0.7))
    return motion_blur(band, blur), (ox, y0)


def _paste_clip(dst: Image.Image, im: Image.Image, x: int, y: int):
    x0, y0 = max(0, -x), max(0, -y)
    x1, y1 = min(im.width, dst.width - x), min(im.height, dst.height - y)
    if x1 <= x0 or y1 <= y0:
        return
    crop = im if (x0 == 0 and y0 == 0 and x1 == im.width and y1 == im.height) else im.crop((x0, y0, x1, y1))
    dst.alpha_composite(crop, (x + x0, y + y0))


def draw_ticket(f: Image.Image, t: float, ci: int):
    """Билетик: вылетает из тамбура проходящего вагона, кружит, ложится на перрон; уголок трепещет на ветру."""
    if t <= T_TICKET[0]:
        return
    tk = ticket_small()
    k = seg(t, *T_TICKET)
    if k < 1:
        x = lerp(TICKET_FROM[0], TICKET_AT[0], ease_out(k)) + math.sin(k * 9) * 60 * (1 - k)
        y = lerp(TICKET_FROM[1], TICKET_AT[1] - tk.height * 0.25, k ** 1.6)
        rot = math.sin(k * 11) * 35 * (1 - k)
        sh = max(6, int(tk.height * lerp(1.0, 0.55, k) * (0.6 + 0.4 * abs(math.cos(k * 14)))))
        im = tk.resize((tk.width, sh), Image.Resampling.BICUBIC).rotate(rot, expand=True,
                                                                        resample=Image.Resampling.BICUBIC)
        _paste_clip(f, im, int(x - im.width / 2 - ci), int(y - im.height / 2))
        return
    flap = 0.5 + 0.5 * math.sin(t * 13) * math.sin(t * 3.1)
    sh = max(6, int(tk.height * (0.5 + 0.1 * flap)))
    flat = tk.resize((tk.width, sh), Image.Resampling.BICUBIC)
    flat = flat.transform(flat.size, Image.Transform.AFFINE, (1, 0.3 * flap, -0.3 * flap * sh / 2, 0, 1, 0),
                          resample=Image.Resampling.BICUBIC)
    _paste_clip(f, flat, int(TICKET_AT[0] - flat.width / 2 - ci), int(TICKET_AT[1] - sh))


def world_frame(t: float) -> Image.Image:
    """Кадр 1920×1080 в масштабе мира (до наезда)."""
    cam = cam_x(t)
    ci = int(round(cam))
    f = empty_bg().crop((ci, 0, ci + W, H)).copy()
    # свет окон вагонов на брусчатке
    glow = window_glow()
    for i, (_, x, _) in enumerate(CARS):
        gx = x - car_shift(i + 1, t) + 256 - glow.width / 2 - ci
        if -glow.width < gx < W:
            f.alpha_composite(glow, (int(gx), 712))
    # поезд
    band, (ox, y0) = train_band(t, cam)
    _paste_clip(f, band, int(round(ox - ci)), y0)
    # облако пара из фона: остаётся на месте, редеет и уплывает
    cloud, (cx0, cy0) = bg_cloud()
    k = seg(t, T_HORN - 0.4, 8.0)
    a = 1 - ease_io(k)
    if a > 0.01:
        c = cloud
        if a < 1:
            arr = np.asarray(cloud).copy()
            arr[..., 3] = (arr[..., 3].astype(np.float32) * a).astype(np.uint8)
            c = Image.fromarray(arr)
        _paste_clip(f, c, int(cx0 + 60 * k - ci), int(cy0 - 70 * k))
    # пар
    for x, y, fr, size, al in puffs_at(t):
        if al <= 0.02 or size < 8:
            continue
        _paste_clip(f, puff(fr, size, int(round(al * 20))), int(x - size / 2 - ci), int(y - size / 2))
    # Моржик на нижней ступеньке
    wi = walrus_index(t)
    if wi is not None:
        im = walrus_frame(wi)
        s = im.width / 384
        _paste_clip(f, im, int(WALRUS_FEET[0] - 193 * s - ci), int(WALRUS_FEET[1] - 377 * s))
    # передний план, перед ним — билетик
    f.alpha_composite(foreground().crop((ci, 0, ci + W, H)))
    draw_ticket(f, t, ci)
    return f


def render(t: float) -> Image.Image:
    f = world_frame(t)
    # наезд на билет
    z0, z1, zmax = ZOOM
    if t > z0:
        k = ease_io(seg(t, z0, z1))
        z = lerp(1.0, zmax, k)
        fx, fy = TICKET_AT[0] - cam_x(t), TICKET_AT[1] - 30
        cx, cy = lerp(W / 2, fx, k), lerp(H / 2, fy, k)
        w, h = W / z, H / z
        f = f.resize((W, H), Image.Resampling.BICUBIC, box=(cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2))
    R.snow(f, t, 110, 41)
    f.alpha_composite(R.vignette(W, H, 0.6))
    # табло вокзальных часов: 23:59 → 00:00 с гудком
    a = 1 - seg(t, 4.3, 4.9)
    if a > 0:
        txt = '23:59' if t < T_HORN else '00:00'
        s = 1.0 + 0.12 * (1 - ease_out(seg(t, T_HORN, T_HORN + 0.3))) if t >= T_HORN else 1.0
        R.put_img(f, clock_plate(txt), W / 2, 120, s=s, alpha=a)
    # затемнение в начале и в конце (на весь кадр, последним)
    R.tint(f, (7, 10, 19), max(1 - seg(t, 0, 0.5), seg(t, DUR - 0.5, DUR)))
    return f.convert('RGB')


def _chunk(args):
    idx, frames, path = args
    proc = subprocess.Popen(
        ['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS),
         '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '14', '-pix_fmt', 'yuv420p', '-g', str(FPS * 2),
         path], stdin=subprocess.PIPE)
    for n in frames:
        proc.stdin.write(render(n / FPS).tobytes())
        if n % 48 == 0:
            print(f'[departure] кадр {n}', flush=True)
    proc.stdin.close()
    proc.wait()
    if proc.returncode:
        raise RuntimeError(f'ffmpeg chunk {idx} failed')
    return path


# ------------------------------------------------------------------ звук
# (с, файл, громкость, панорама -1…1) — звуки собраны tools/audio/build_express_departure.py
CUES = (
    (0.72, 'sfx_conductor_whistle', 0.55, 0.35),
    (2.35, 'sfx_train_door', 0.6, 0.35),
    (T_HORN, 'sfx_train_horn', 0.85, -0.3),
    (T_SLIP[0] - 0.05, 'sfx_steam_hiss', 0.5, -0.2),
    (T_GO - 0.05, 'sfx_couplings', 0.7, 0.1),
    (T_GO, 'sfx_chuff_accel', 0.9, -0.25),
    (6.3, 'sfx_rails_clack', 0.6, -0.4),
    (8.4, 'sfx_wind_platform', 0.5, 0.0),
)


def build_audio(path: Path):
    n = int(DUR * SR)
    mix = np.zeros((n, 2), np.float32)
    for at, key, gain, pan in CUES:
        x = R.load_audio(SFX / f'{key}.ogg') * gain
        i = int(at * SR)
        x = x[: max(0, n - i)]
        lg, rg = math.cos((pan + 1) * math.pi / 4), math.sin((pan + 1) * math.pi / 4)
        mix[i:i + len(x), 0] += x * lg * 1.41
        mix[i:i + len(x), 1] += x * rg * 1.41
    mix *= np.clip((DUR - np.arange(n) / SR) / 1.2, 0, 1)[:, None]   # последние 1,2 с — затухание
    mix /= max(1.0, np.abs(mix).max() / 0.89)
    with wave.open(str(path), 'wb') as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((mix * 32767).astype(np.int16).tobytes())


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--stills', help='моменты через запятую → PNG в /tmp/departure_stills')
    ap.add_argument('--out', default=str(OUT))
    ap.add_argument('--jobs', type=int, default=os.cpu_count() or 2)
    args = ap.parse_args()
    if args.stills:
        outdir = Path(tempfile.gettempdir()) / 'departure_stills'
        outdir.mkdir(exist_ok=True)
        for s in args.stills.split(','):
            p = outdir / f'still_{float(s):05.2f}.png'
            render(float(s)).save(p)
            print(p)
        return
    total = int(DUR * FPS)
    work = Path(tempfile.mkdtemp(prefix='departure_'))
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
                    '-vf', f'scale={OUT_W}:{OUT_H}:flags=lanczos', '-c:v', 'libx264', '-preset', 'slow', '-crf', '25',
                    '-tune', 'animation', '-pix_fmt', 'yuv420p', '-profile:v', 'high', '-level', '4.1', '-g', str(FPS * 2),
                    '-c:a', 'aac', '-b:a', '128k', '-ac', '2', '-shortest', '-movflags', '+faststart', str(out)], check=True)
    shutil.rmtree(work, ignore_errors=True)
    print(f'[departure] готово: {out} ({out.stat().st_size / 1e6:.1f} МБ)')


if __name__ == '__main__':
    main()
