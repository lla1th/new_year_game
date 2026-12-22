"""Общая «кинорежиссура» роликов: монтаж, свет, жизнь персонажей, звук и кодирование.

Каждый render_*.py рисует свои кадры как раньше, а в конце описывает режиссуру одним объектом Film:

    FILM = C.Film('street', OUT, DUR, SHOTS, build_audio, cuts={3.2: C.whip(-1)}, hits=[(0.15, 1.0)], live={...})
    render = FILM.render
    if __name__ == '__main__': FILM.main()

Что здесь есть (обоснование и список приёмов — docs/cutscenes/CINEMATIC_REVIEW.md):
- pieces() — страница графического романа: панели проступают по одной и остаются на месте (street);
- page()   — страница комикса: каждая панель сначала идёт ВО ВЕСЬ ЭКРАН, потом улетает на своё место в сетке;
- cuts     — склейки: whip (рывок камеры), iris (диафрагма, как в мультфильмах 1930-х), dissolve (наплыв);
- hits     — удары: короткий рывок масштаба в момент «БУМ!»;
- live     — дыхание и лёгкое покачивание вырезанных персонажей (сетка, ноги на месте);
- blinks   — моргание: веки рисуются по разметке глаз;
- свечение ярких мест, цвет, едва заметное зерно (заодно прячет ступеньки сжатия на размытых фонах);
- mixdown()— настоящая музыка игры вместо синтезатора, приглушение под звуки, стерео, единая громкость.
"""
from __future__ import annotations

import argparse
import json
import math
import os
import shutil
import subprocess
import tempfile
import wave
from functools import lru_cache
from multiprocessing import Pool
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageOps

import render_intro as R

W, H, FPS, SR = R.W, R.H, R.FPS, R.SR
clamp, lerp, seg, ease_io, ease_out, ease_in = R.clamp, R.lerp, R.seg, R.ease_io, R.ease_out, R.ease_in
MUSIC_DIR = R.ROOT / 'public/assets/audio/music'
SFX_DIRS = (R.ROOT / 'public/assets/audio/sfx', R.ROOT / 'tools/cutscenes/sfx')
LUFS = -17.0            # чуть тише музыки игры (−16): в роликах много ударов


# ------------------------------------------------------------------ страница комикса
def _draw_panel(f, rect, g, fn, tl, fade=1.0):
    """Панель между своим местом (g=0) и полным экраном (g=1). Содержимое рисуется заново под текущий формат и
    в полном разрешении, поэтому не мылится и показывает больше фона, а не обрезается."""
    x0, y0, w0, h0 = rect
    x, y = lerp(x0, 0, g), lerp(y0, 0, g)
    w, h = lerp(w0, W, g), lerp(h0, H, g)
    pw, ph = max(2, round(w)), max(2, round(h))
    if w0 / h0 < W / H:
        ss = ph / h0
        lw, lh = max(2, round(pw / ss)), h0
    else:
        ss = pw / w0
        lw, lh = w0, max(2, round(ph / ss))
    phys = Image.new('RGBA', (pw, ph), (0, 0, 0, 255))
    fn(R.Surf(phys, (lw, lh), ss), tl)
    b = round(8 * (1 - g))
    if b > 0:
        d = ImageDraw.Draw(phys)
        d.rectangle((0, 0, pw - 1, ph - 1), outline=(250, 246, 232, 255), width=b)
        d.rectangle((b, b, pw - 1 - b, ph - 1 - b), outline=(18, 10, 16, 255), width=3)
    if g < 1:
        sh = Image.new('RGBA', (pw, ph), (0, 0, 0, int(120 * fade)))
        f.alpha_composite(sh, (int(x + 14), int(y + 16)))
    if fade < 1:
        phys.putalpha(int(255 * fade))
    f.alpha_composite(phys, (int(x), int(y)))


def page(f, t, panels, kind='warm', end=None, hold=1.5, trans=0.5):
    """panels — [(rect, когда, рисовалка, …)]. Первая панель стоит во весь экран с начала; когда приходит следующая,
    прежняя улетает в сетку, новая вырастает из своего места. За hold секунд до end видна вся страница целиком."""
    items = [(p[0], p[1], p[2]) for p in panels]
    act = max([i for i, p in enumerate(items) if p[1] <= t], default=0)
    grow = []
    for i, (_rect, at, _fn) in enumerate(items[:act + 1]):
        g = 1.0 if i == 0 else ease_io(seg(t, at + 0.12, at + 0.12 + trans))
        leave = items[i + 1][1] if i + 1 < len(items) else (end - hold if end else 1e9)
        g *= 1 - ease_io(seg(t, leave, leave + trans))
        grow.append(g)
    order = sorted(range(act + 1), key=lambda i: (i == act, grow[i]))
    if grow[act] >= 0.999:
        order = [act]
    else:
        f.alpha_composite(R.page_bg(kind))
    for i in order:
        rect, at, fn = items[i]
        fade = 1.0 if i == 0 else seg(t, at, at + 0.15)
        if fade > 0:
            _draw_panel(f, rect, grow[i], fn, max(0.0, t - at), fade)


def settle(t, hold, soft=0.6):
    """Время панели: идёт как обычно, а к моменту hold мягко замирает (панель остаётся на странице картинкой)."""
    a = hold - soft
    return t if t <= a else a + soft * (1 - math.exp(-(t - a) / soft))


def crop_of(shot_fn, box):
    """Кадр, нарисованный во весь экран, как содержимое панели: box — вырез (x, y, ширина), высота — по панели."""
    def draw(size, tl):
        full = Image.new('RGBA', (W, H), (0, 0, 0, 255))
        shot_fn(full, tl)
        x, y, w = box
        return full.resize(size, Image.Resampling.LANCZOS, box=(x, y, x + w, y + w * size[1] / size[0]))
    return draw


def pieces(f, t, panels, kind='cold', fade=0.7, slide=36, out=None):
    """Страница графического романа (как в Max Payne): панели мягко проступают по одной и остаются на месте.
    panels — [(rect, когда, рисовалка(размер, время) → картинка, когда замереть, откуда (dx, dy))].
    out — когда страница целиком растворяется в пустой лист (за 0.5 с), чтобы следующая начиналась с чистого."""
    f.alpha_composite(R.page_bg(kind))
    for (x, y, w, h), at, draw, hold, (dx, dy) in panels:
        if t < at:
            continue
        k = seg(t, at, at + fade)
        img = draw((w, h), settle(t - at, hold))
        d = ImageDraw.Draw(img)
        d.rectangle((0, 0, w - 1, h - 1), outline=(250, 246, 232, 255), width=8)
        d.rectangle((8, 8, w - 9, h - 9), outline=(18, 10, 16, 255), width=3)
        a = ease_io(k)
        px, py = x + dx * slide * (1 - ease_out(k)), y + dy * slide * (1 - ease_out(k))
        f.alpha_composite(Image.new('RGBA', (w, h), (0, 0, 0, int(120 * a))), (int(px + 14), int(py + 16)))
        if a < 1:
            img.putalpha(int(255 * a))
        f.alpha_composite(img, (round(px), round(py)))
    if out is not None and t > out:
        f.paste(Image.blend(f, R.page_bg(kind), ease_io(seg(t, out, out + 0.5))))


# ------------------------------------------------------------------ склейки
def whip(direction=-1): return ('whip', direction, 0.17)
def iris(cx=0.5, cy=0.5, close=0.5, open_=0.45): return ('iris', (cx, cy, open_), close)
def dissolve(dur=0.6): return ('dissolve', None, dur)


def _smear(im, dx, k):
    """Смаз рывка камеры: сдвиг (за краем — зеркальное продолжение, без шва) и горизонтальное размытие силой k."""
    dx = int(dx)
    out = Image.new('RGB', (W, H))
    out.paste(ImageOps.mirror(im), (dx - W if dx > 0 else dx + W, 0))
    out.paste(im, (dx, 0))
    im = out
    small = max(6, int(W / (1 + 90 * k)))
    return im.resize((small, H), Image.Resampling.BOX).resize((W, H), Image.Resampling.BICUBIC)


def _iris(im, cx, cy, k):
    """Диафрагма: k=0 — закрыта, 1 — открыта."""
    x, y = cx * W, cy * H
    rmax = max(math.hypot(x - a, y - b) for a in (0, W) for b in (0, H)) + 20
    r = rmax * k
    m = Image.new('L', (W, H), 0)
    if r > 1:
        ImageDraw.Draw(m).ellipse((x - r, y - r, x + r, y + r), fill=255)
        m = m.filter(ImageFilter.GaussianBlur(1.5))
    return Image.composite(im, Image.new('RGB', (W, H), (6, 4, 10)), m)


# ------------------------------------------------------------------ свет и цвет
@lru_cache(maxsize=None)
def _noise(i):
    rng = np.random.default_rng(100 + i)
    n = rng.normal(0, 2.1, (H, W)).round() + 128
    return Image.merge('RGB', [Image.fromarray(n.clip(0, 255).astype(np.uint8))] * 3)


@lru_cache(maxsize=None)
def _lut(amount):
    """Лёгкий S-контраст: тени чуть глубже и холоднее, светлые места теплее."""
    out = []
    for sh, hi in ((-3, 4), (-1, 1), (4, -5)):
        for v in range(256):
            x = v / 255
            y = x + 0.10 * (x - 0.5) * (1 - abs(2 * x - 1)) * 2
            y = y * 255 + sh * (1 - x) ** 2 + hi * x ** 2
            out.append(int(clamp(lerp(v, y, amount), 0, 255) + 0.5))
    return out


_BLOOM_LUT = [int(max(0, v - 168) * 1.15) for v in range(256)] * 3


def look(im, t, amount):
    if amount > 0.01:
        a = round(amount, 2)
        small = im.resize((W // 4, H // 4), Image.Resampling.BOX).point(_BLOOM_LUT)
        glow = ImageChops.add(small.filter(ImageFilter.GaussianBlur(4)), small.filter(ImageFilter.GaussianBlur(16)), 1.6)
        glow = glow.point([int(v * a) for v in range(256)] * 3).resize((W, H), Image.Resampling.BICUBIC)
        im = ImageChops.screen(im, glow).point(_lut(a))
    return ImageChops.add(im, _noise(int(t * FPS) // 2 % 6), 1, -128)


# ------------------------------------------------------------------ жизнь персонажей
def figure(f, name, x, height, sink=0.0, fx=0.5, **kw):
    """Фигура по пояс на переднем плане: низ — у нижнего края кадра (sink — насколько ниже), height — доля высоты кадра."""
    bb = R.bbox(name)
    s = f.height * height / (bb[3] - bb[1])
    R.blit(f, name, x, f.height + sink, s, anchor=R.banchor(name, fx, 1.0), **kw)
    return s


def strip(name, n):
    """Лист из n поз в ряд → имена отдельных кадров (ячейки одинаковые, поэтому позы не прыгают)."""
    im = R.src(name)
    w = im.width // n
    keys = [f'__{name}_{i}' for i in range(n)]
    for i, key in enumerate(keys):
        R._IMGS[key] = im.crop((i * w, 0, (i + 1) * w, im.height))
    return keys


def make_blink(name, eyes, key=None):
    """Вариант картинки с закрытыми глазами. eyes — [(cx, cy, rx, ry, (кожа RGB), наклон°)], пиксели исходника."""
    key = key or f'__blink_{name}'
    im = R.src(name).copy()
    for cx, cy, rx, ry, skin, tilt in eyes:
        k = 4
        w, h = int(rx * 2 + 12) * k, int(ry * 2 + 12) * k
        lid = Image.new('RGBA', (w, h), (*skin, 0))
        d = ImageDraw.Draw(lid)
        x0, y0, x1, y1 = 6 * k, 6 * k, w - 6 * k, h - 6 * k
        d.ellipse((x0, y0, x1, y1), fill=(*skin, 255))
        dark = tuple(int(c * 0.82) for c in skin)
        d.arc((x0 + 3 * k, y0 + 3 * k, x1 - 3 * k, y1 - 3 * k), 200, 340, fill=(*dark, 255), width=max(2, int(ry * 0.09 * k)))
        lash = max(3, int(ry * 0.17 * k))
        d.arc((x0 + 2 * k, y0 - int(ry * 0.35 * k), x1 - 2 * k, y1 - int(ry * 0.25 * k)), 12, 168, fill=(38, 18, 20, 255), width=lash)
        lid = lid.resize((w // k, h // k), Image.Resampling.LANCZOS).rotate(-tilt, Image.Resampling.BICUBIC, expand=True)
        im.alpha_composite(lid, (max(0, int(cx - lid.width / 2)), max(0, int(cy - lid.height / 2))))
    R._IMGS[key] = im
    return key


# ------------------------------------------------------------------ звук
def _load(path, stereo=True):
    ch = '2' if stereo else '1'
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(path), '-f', 's16le', '-ac', ch, '-ar', str(SR), '-'],
                         capture_output=True, check=True).stdout
    a = np.frombuffer(raw, np.int16).astype(np.float32) / 32768
    return a.reshape(-1, 2) if stereo else a


def sample(fx, name, at, gain=1.0, rate=1.0):
    """Готовый звук игры (public/assets/audio/sfx или tools/cutscenes/sfx) в моно-дорожку эффектов."""
    p = next(d / f'{name}.ogg' for d in SFX_DIRS if (d / f'{name}.ogg').exists())
    s = _load(p, False)
    if rate != 1.0:
        s = np.interp(np.arange(0, len(s), rate), np.arange(len(s)), s).astype(np.float32)
    i = int(at * SR)
    s = s[:max(0, len(fx) - i)]
    fx[i:i + len(s)] += gain * s


def muffled(x, tau=0.0004):
    """Музыка «из-под льда»: верхние частоты срезаны (два прохода фильтра первого порядка)."""
    spec = np.fft.rfft(x, axis=0)
    w = 2 * np.pi * np.fft.rfftfreq(len(x), 1 / SR)
    return np.fft.irfft(spec / (1 + (w * tau) ** 2)[:, None], len(x), axis=0).astype(np.float32)


def mixdown(path, music, fx, score, voice=None, fade_in=0.1, fade_out=0.6, level=None, ice=None, duck_by=0.55):
    """score — [(трек, с какой секунды трека, начало, конец, громкость, нарастание, затухание)].
    Там, где звучит трек, синтезированная мелодия молчит; в паузах («время остановилось») она остаётся.
    level, ice — [(секунда, значение 0…1)]: плавная громкость музыки и насколько она приглушена «подо льдом»."""
    n = len(music)
    tt = np.arange(n) / SR
    bed = np.zeros((n, 2), np.float32)
    keep = np.ones(n, np.float32)
    cache = {}
    for track, off, a, b, gain, fi, fo in score:
        src = cache.setdefault(track, _load(MUSIC_DIR / f'{track}.ogg'))
        i0, i1 = int(a * SR), min(n, int(b * SR))
        piece = src[int(off * SR):int(off * SR) + i1 - i0]
        i1 = i0 + len(piece)
        env = np.clip((tt[i0:i1] - a) / max(fi, 0.005), 0, 1) * np.clip((b - tt[i0:i1]) / max(fo, 0.005), 0, 1)
        bed[i0:i1] += piece * (env * gain)[:, None]
        keep *= 1 - np.clip(np.minimum((tt - a + 0.05) / 0.05, (b - tt) / 0.05), 0, 1).astype(np.float32)
    curve = lambda pts: np.interp(tt, *zip(*pts)).astype(np.float32)[:, None]       # noqa: E731
    if ice:
        k = curve(ice)
        bed = bed * (1 - k) + muffled(bed) * k
    if level:
        bed *= curve(level)
    # музыка приседает под громкие звуки и голос
    key = np.abs(fx) + (0 if voice is None else 2 * np.abs(voice))
    hop = SR // 100
    lvl = np.array([key[i:i + hop].max() for i in range(0, n, hop)])
    for i in range(1, len(lvl)):
        lvl[i] = max(lvl[i], lvl[i - 1] * 0.955)
    duck = 1 - duck_by * np.clip(np.interp(np.arange(n), np.arange(len(lvl)) * hop, lvl) / 0.45, 0, 1)
    side = music * keep * 0.9 + fx
    d = int(0.011 * SR)                                       # узкое стерео для моно-звуков: короткая задержка
    wide = np.stack([side, np.concatenate([np.zeros(d, np.float32), side[:-d]]) * 0.35 + side * 0.65], axis=1)
    mix = bed * duck[:, None] * 0.62 + wide
    if voice is not None:
        mix += voice[:, None]
    env = np.minimum(1, tt / fade_in) * np.clip((tt[-1] - tt) / fade_out, 0, 1)
    write_wav(path, mix * env[:, None])


def write_wav(path, mix):
    mix = mix / max(1.0, np.abs(mix).max() / 0.92)
    with wave.open(str(path), 'wb') as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((mix * 32767).astype(np.int16).tobytes())


def _loudness(wav):
    """Второй проход loudnorm: измеренные значения → фильтр с одинаковой громкостью у всех роликов."""
    base = f'loudnorm=I={LUFS}:TP=-1.5:LRA=20'
    err = subprocess.run(['ffmpeg', '-hide_banner', '-i', str(wav), '-af', base + ':print_format=json', '-f', 'null', '-'],
                         capture_output=True, text=True, check=True).stderr
    m = json.loads(err[err.rindex('{'):err.rindex('}') + 1])
    return (f"{base}:measured_I={m['input_i']}:measured_TP={m['input_tp']}:measured_LRA={m['input_lra']}"
            f":measured_thresh={m['input_thresh']}:offset={m['target_offset']}:linear=true")


# ------------------------------------------------------------------ фильм
class Film:
    def __init__(self, name, out, dur, shots, build_audio, raw=None, cuts=None, hits=(), live=None, blinks=None,
                 grade=1.0, settle=0.0, drift=1.0, top=None, crf=27):
        self.name, self.out, self.dur, self.shots, self.build_audio = name, Path(out), dur, shots, build_audio
        self.raw = raw                    # рисует кадр целиком (если ролик не из SHOTS)
        self.cuts, self.hits = cuts or {}, hits
        self.live = live or {}            # {картинка: (сила, фаза)}
        self.blinks = blinks or {}        # {картинка: ([глаза], [моменты ролика, с])}
        self.grade, self.settle = grade, settle   # settle: за сколько секунд до конца цвет сходит к картинке игры
        self.drift, self.top, self.crf = drift, top, crf

    def _shot(self, t, i=None):
        f = Image.new('RGBA', (W, H), (0, 0, 0, 255))
        if self.raw:
            return self.raw(t).convert('RGBA')
        if i is None:
            i = max(j for j, s in enumerate(self.shots) if s[0] <= t)
        self.shots[i][2](f, t - self.shots[i][0])
        return f

    def _stage(self, t):
        R.NOW = t
        R.LIVE = self.live
        R.DRIFT = self.drift * (1 - seg(t, self.dur - 1.6, self.dur - 0.4))
        if not hasattr(self, '_lids'):
            self._lids = {n: make_blink(n, eyes) for n, (eyes, _) in self.blinks.items()}
        R.BLINK = {n: self._lids[n] for n, (_, times) in self.blinks.items() if any(a <= t < a + 0.13 for a in times)}

    def render(self, t):
        self._stage(t)
        f = self._shot(t).convert('RGB')
        for c, (kind, arg, d) in self.cuts.items():
            if kind == 'dissolve' and c <= t < c + d:
                i = max(j for j, s in enumerate(self.shots) if s[0] < c - 1e-6)
                f = Image.blend(self._shot(t, i).convert('RGB'), f, ease_io((t - c) / d))
        for at, power in self.hits:
            if at <= t < at + 0.5:
                dt = t - at
                z = 1 + 0.075 * power * math.exp(-8 * dt) * (0.6 + 0.4 * math.cos(dt * 42))
                w, h = W / z, H / z
                f = f.resize((W, H), Image.Resampling.BICUBIC, box=((W - w) / 2, (H - h) / 2, (W + w) / 2, (H + h) / 2))
        for c, (kind, arg, d) in self.cuts.items():
            if kind == 'whip':
                if c - d <= t < c:
                    k = ease_in(seg(t, c - d, c))
                    f = _smear(f, arg * k * W * 0.55, k)
                elif c <= t < c + d:
                    k = ease_in(1 - seg(t, c, c + d))
                    f = _smear(f, -arg * k * W * 0.55, k)
            elif kind == 'iris':
                cx, cy, op = arg
                if c - d <= t < c:
                    k = seg(t, c - d, c)
                    f = _iris(f, cx, cy, (1 - ease_out(seg(k, 0, 0.6))) * 0.85 + 0.15 * (1 - ease_in(seg(k, 0.72, 0.97))))
                elif op and c <= t < c + op:
                    f = _iris(f, 0.5, 0.5, ease_in(seg(t, c, c + op)) * 0.6 + 0.4 * seg(t, c, c + op))
        f = look(f, t, self.grade * (1 - (seg(t, self.dur - self.settle, self.dur - 0.3) if self.settle else 0)))
        if self.top:                      # плашки и титры — поверх цвета и склеек
            f = f.convert('RGBA')
            self.top(f, t)
            f = f.convert('RGB')
        return f

    def _chunk(self, args):
        idx, frames, path = args
        p = subprocess.Popen(
            ['ffmpeg', '-v', 'error', '-y', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS),
             '-i', '-', '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', '12', '-pix_fmt', 'yuv420p', '-g', str(FPS),
             path], stdin=subprocess.PIPE)
        for n in frames:
            p.stdin.write(self.render(n / FPS).tobytes())
        p.stdin.close()
        if p.wait():
            raise RuntimeError(f'ffmpeg: кусок {idx} не собрался')
        print(f'[{self.name}] кусок {idx} готов', flush=True)
        return path

    def main(self):
        ap = argparse.ArgumentParser()
        ap.add_argument('--stills', help='секунды через запятую: сохранить кадры PNG и выйти')
        ap.add_argument('--sheet', type=float, help='лист кадров с таким шагом, с (быстрая проверка) и выйти')
        ap.add_argument('--audio-only', action='store_true', help='заменить только звук в готовом ролике')
        ap.add_argument('--out', default=str(self.out))
        ap.add_argument('--jobs', type=int, default=os.cpu_count() or 2)
        a = ap.parse_args()
        tmp = Path(tempfile.gettempdir()) / f'{self.name}_stills'
        if a.stills:
            tmp.mkdir(exist_ok=True)
            for s in a.stills.split(','):
                p = tmp / f'still_{float(s):05.2f}.png'
                self.render(float(s)).save(p)
                print(p)
            return
        if a.sheet:
            times = np.arange(a.sheet / 2, self.dur, a.sheet)
            with Pool(a.jobs) as pool:
                ims = pool.map(self._thumb, times, chunksize=4)
            tw, th = ims[0].size
            sheet = Image.new('RGB', (tw * 5, th * math.ceil(len(ims) / 5)))
            for i, im in enumerate(ims):
                sheet.paste(im, (i % 5 * tw, i // 5 * th))
            p = Path(tempfile.gettempdir()) / f'{self.name}_sheet.jpg'
            sheet.save(p, quality=88)
            print(p)
            return
        work = Path(tempfile.mkdtemp(prefix=f'{self.name}_'))
        audio = work / 'audio.wav'
        self.build_audio(audio)
        out = Path(a.out)
        snd = ['-af', _loudness(audio), '-ar', str(SR), '-c:a', 'aac', '-b:a', '144k', '-ac', '2']
        if a.audio_only:
            res = work / 'out.mp4'
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(out), '-i', str(audio), '-map', '0:v', '-map', '1:a',
                            '-c:v', 'copy', *snd, '-shortest', '-movflags', '+faststart', str(res)], check=True)
            shutil.move(res, out)
        else:
            total = round(self.dur * FPS)
            step = FPS * 2                # мелкие куски: тяжёлые кадры делятся между ядрами поровну
            chunks = [(i, range(s, min(total, s + step)), str(work / f'c{i:03d}.mp4')) for i, s in enumerate(range(0, total, step))]
            with Pool(a.jobs) as pool:
                parts = pool.map(self._chunk, chunks, chunksize=1)
            lst = work / 'list.txt'
            lst.write_text(''.join(f"file '{p}'\n" for p in parts))
            out.parent.mkdir(parents=True, exist_ok=True)
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'concat', '-safe', '0', '-i', str(lst), '-i', str(audio),
                            '-vf', f'scale={R.OUT_W}:{R.OUT_H}:flags=lanczos', '-c:v', 'libx264', '-preset', 'slow',
                            '-crf', str(self.crf), '-tune', 'animation', '-aq-mode', '3', '-pix_fmt', 'yuv420p',
                            '-profile:v', 'high', '-level', '4.1', '-g', str(FPS * 2), *snd,
                            '-shortest', '-movflags', '+faststart', str(out)], check=True)
        shutil.rmtree(work, ignore_errors=True)
        print(f'[{self.name}] готово: {out} ({out.stat().st_size / 1e6:.1f} МБ)')

    def _thumb(self, t):
        return self.render(float(t)).resize((480, 270), Image.Resampling.LANCZOS)
