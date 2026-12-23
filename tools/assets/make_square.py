#!/usr/bin/env python3
"""
Площадь до починок из нарисованной панорамы `public/assets/img/backgrounds/bg_square_t23.webp`:

    python3 tools/assets/make_square.py

- `backgrounds/bg_square_dark_t23.webp` — ярмарка и фабрика вдали погашены, дыма нет, лампочки гирлянд над улицами не горят;
- `props/prop_square_{fair,factory,garland_left,garland_right}_lit.webp` — вырезки с огнями.
  Угол и размер печатаются: они нужны `src/game/scenes/squareMotion.ts`.
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
IMG = ROOT / 'public/assets/img'
FAIR = [(3862, 500), (3905, 490), (3908, 468), (3925, 455), (3945, 425), (3960, 425), (3990, 468), (3990, 495), (4040, 455), (4055, 440),
        (4075, 440), (4080, 460), (4120, 480), (4148, 480), (4118, 502), (4115, 512), (4130, 522), (4137, 538), (4164, 541), (4166, 600),
        (4160, 625), (3900, 625), (3880, 600), (3882, 570), (3862, 556)]
# Уличный фонарь перед ярмаркой горит всегда: круги (x, y, радиус) и столб
LAMP = [(3872, 538, 13), (3897, 502, 15), (3922, 538, 13)]
POLE = (3890, 515, 3904, 625)
FACTORY = [(812, 345), (860, 345), (864, 385), (893, 380), (894, 410), (908, 412), (914, 440), (922, 466), (907, 498), (917, 512), (914, 570),
           (862, 572), (848, 590), (768, 590), (768, 530), (753, 510), (757, 465), (752, 420), (752, 400), (786, 422), (785, 402), (802, 398)]
SMOKE = [(820, 337), (820, 308), (842, 288), (842, 264), (866, 250), (892, 250), (900, 228), (940, 226), (948, 246), (956, 262), (948, 292), (920, 312),
         (892, 330), (858, 334), (846, 337)]
GARLANDS = {
    'garland_left': [(1645, 283), (1700, 316), (1740, 326), (1790, 332), (1830, 328), (1880, 312), (1905, 296), (1908, 316), (1870, 338),
                     (1830, 352), (1790, 356), (1740, 350), (1700, 337), (1645, 302)],
    'garland_right': [(3785, 252), (3830, 280), (3900, 296), (4000, 296), (4070, 288), (4140, 282), (4190, 262), (4200, 290), (4140, 312),
                      (4070, 324), (4000, 330), (3900, 326), (3785, 280)],
}


def soften(mask, blur, grow=0):
    img = Image.fromarray((mask * 255).astype(np.uint8))
    if grow:
        img = img.filter(ImageFilter.MaxFilter(grow * 2 + 1))
    return np.asarray(img.filter(ImageFilter.GaussianBlur(blur)), np.float32) / 255


def polygon(size, shape):
    img = Image.new('L', size)
    ImageDraw.Draw(img).polygon(shape, fill=1)
    return np.asarray(img, np.float32).copy()


def clear_sky(rgb, shape):
    """Убирает дым: дыра затягивается цветом неба по краям."""
    hole = polygon(rgb.shape[1::-1], shape) > 0
    ys, xs = np.where(hole)
    box = np.s_[ys.min() - 3:ys.max() + 4, xs.min() - 3:xs.max() + 4]
    part, inside = rgb[box].copy(), hole[box]
    part[inside | (part[..., 0] > 40)] = np.median(part[~inside], 0)   # снег трубы и звёзды в заливку не берём
    for _ in range(4000):
        part[inside] = ((np.roll(part, 1, 0) + np.roll(part, -1, 0) + np.roll(part, 1, 1) + np.roll(part, -1, 1)) / 4)[inside]
    out = rgb.copy()
    out[box] = np.where(inside[..., None], part, rgb[box])
    return out


def night(rgb):
    """Огни погашены: в синем канале жёлтый свет тёмный, а снег светлый."""
    cold = (rgb[..., 2:3] / 255) ** 1.15 * np.array([70, 98, 200], np.float32) + np.array([5, 8, 24], np.float32)
    return cold * 0.88 + rgb * np.array([0.10, 0.07, 0.05], np.float32)


town = np.asarray(Image.open(ROOT / 'public/assets/img/backgrounds/bg_square_t23.webp').convert('RGB'), np.float32)
size = town.shape[1::-1]
fair = polygon(size, FAIR)
yy, xx = np.mgrid[:size[1], :size[0]]
for x, y, r in LAMP:
    fair[(xx - x) ** 2 + (yy - y) ** 2 < r * r] = 0
fair[POLE[1]:POLE[3], POLE[0]:POLE[2]] = 0
off = {'fair': soften(fair, 1.5), 'factory': soften(polygon(size, FACTORY), 1.5)}
r, g, b = town[..., 0], town[..., 1], town[..., 2]
bulb = (r > 185) & (g > r * 0.6) & (r > b * 1.4)
sky = (r < 48) & (g < 80) & (b > 55) & (b < 155)
off['fair'] = off['fair'] * (1 - soften(sky, 1))
for name, band in GARLANDS.items():
    off[name] = soften(polygon(size, band) * bulb, 1.2, grow=2)

clean = clear_sky(town, SMOKE)
mask = np.max(list(off.values()), 0)[..., None]
dull = night(clean)
wires = np.maximum(off['garland_left'], off['garland_right'])[..., None]
dull = dull * (1 - wires) + (dull + np.array([26, 26, 30], np.float32)) * wires   # погасшая лампочка — тусклое стекло
dark = clean * (1 - mask) + dull * mask
Image.fromarray(np.clip(dark, 0, 255).astype(np.uint8)).save(IMG / 'backgrounds/bg_square_dark_t23.webp', quality=92, method=6)

for name, m in off.items():
    wide = m > 0.004
    if name == 'factory':
        wide = wide | (polygon(size, SMOKE) > 0)
    alpha = (soften(wide, 1.5, grow=5) * 255).astype(np.uint8)
    ys, xs = np.where(alpha)
    x, y, right, bottom = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
    Image.fromarray(np.dstack([town.astype(np.uint8), alpha])[y:bottom, x:right], 'RGBA').save(
        IMG / f'props/prop_square_{name}_lit.webp', quality=92, method=6)
    print(name, x, y, right - x, bottom - y)
