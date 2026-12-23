#!/usr/bin/env python3
"""
Слои живой карты Полночья из нарисованной `city-map/town-and-forest.webp` (она же — в артбуке, не меняется):

    python3 tools/assets/make_city_map.py

- `town-dark.webp` — ярмарка и фабрика погашены, без дыма фабрики, лошадок карусели и звезды на ёлке;
- `fair-lit.webp`, `factory-lit.webp` — те же районы с огнями, вырезка с мягким краем (угол печатается, он нужен `CityMap.vue`);
- `carousel-horses.webp` — уменьшенный лист лошадок ярмарки.
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

IMG = Path(__file__).resolve().parents[2] / 'public/assets/img'
OUT = IMG / 'city-map'
FAIR = [(796, 636), (845, 600), (930, 585), (1036, 566), (1108, 552), (1180, 562), (1345, 620), (1342, 712), (1300, 770), (1200, 800),
        (1060, 818), (930, 804), (872, 768), (815, 735)]
FACTORY = [(78, 640), (118, 560), (150, 505), (330, 505), (372, 540), (440, 520), (600, 575), (700, 640), (715, 730), (690, 785), (590, 800),
           (440, 815), (230, 822), (180, 800), (95, 742)]
SMOKE = [[(141, 572), (146, 545), (180, 518), (240, 503), (252, 520), (240, 540), (205, 552), (172, 574)],
         [(231, 577), (232, 552), (262, 528), (318, 510), (318, 530), (290, 552), (256, 562), (250, 577)]]
HORSES = [[(1188, 684), (1235, 684), (1235, 730), (1188, 730)], [(1245, 684), (1296, 684), (1296, 730), (1245, 730)]]
STAR = [[(757, 303), (783, 303), (783, 329), (757, 329)]]


def mask(size, shapes, blur=0):
    m = Image.new('L', size)
    for shape in shapes:
        ImageDraw.Draw(m).polygon(shape, fill=255)
    return np.asarray(m.filter(ImageFilter.GaussianBlur(blur)) if blur else m, np.float32) / 255


def fill(rgb, shapes):
    """Затягивает дыру цветом её краёв."""
    hole = mask(rgb.shape[1::-1], shapes) > 0.5
    ys, xs = np.where(hole)
    box = np.s_[ys.min() - 3:ys.max() + 4, xs.min() - 3:xs.max() + 4]
    part, inside = rgb[box].copy(), hole[box]
    part[inside] = part[~inside].mean(0)
    for _ in range(1500):
        part[inside] = ((np.roll(part, 1, 0) + np.roll(part, -1, 0) + np.roll(part, 1, 1) + np.roll(part, -1, 1)) / 4)[inside]
    rgb = rgb.copy()
    rgb[box] = part
    return rgb


def night(rgb):
    """Огни погашены: в синем канале жёлтый свет тёмный, а снег светлый."""
    blue = rgb[..., 2:3] / 255
    cold = blue ** 1.15 * np.array([70, 98, 200], np.float32) + np.array([5, 8, 24], np.float32)
    return cold * 0.88 + rgb * np.array([0.10, 0.07, 0.05], np.float32)


def save(rgb, name, quality=88):
    Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8)).save(OUT / name, quality=quality, method=6)


town = np.asarray(Image.open(OUT / 'town-and-forest.webp').convert('RGB'), np.float32)
size = town.shape[1::-1]
lit = fill(town, HORSES[:1])
lit = fill(lit, HORSES[1:])
# Вместо звёздочки — кусок такой же мостовой рядом, вместо дыма — ночное небо за фабрикой.
star = mask(size, STAR, 2)[..., None]
lit = lit * (1 - star) + np.roll(lit, (-14, 34), (0, 1)) * star
smoke = mask(size, SMOKE, 3)[..., None]
off = lit * (1 - smoke) + np.array([14, 24, 74], np.float32) * smoke
soft = np.maximum(mask(size, [FAIR], 9), mask(size, [FACTORY], 9))[..., None]
save(off * (1 - soft) + night(off) * soft, 'town-dark.webp')

for name, shape in (('fair-lit', FAIR), ('factory-lit', FACTORY)):
    # Вырезка шире тёмного пятна: на его мягком краю уже сплошной рисунок с огнями.
    wide = mask(size, [shape], 0)
    wide = np.asarray(Image.fromarray((wide * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(41)).filter(ImageFilter.GaussianBlur(5)))
    ys, xs = np.where(wide > 0)
    x, y, right, bottom = xs.min(), ys.min(), xs.max() + 1, ys.max() + 1
    rgba = np.dstack([np.clip(lit, 0, 255).astype(np.uint8), wide])[y:bottom, x:right]
    Image.fromarray(rgba, 'RGBA').save(OUT / f'{name}.webp', quality=88, method=6)
    print(name, x, y, right - x, bottom - y)

horses = Image.open(IMG / 'props/prop_carousel_horses.webp').convert('RGBA')
print('horses', horses.size)
horses.resize((round(horses.width * 128 / horses.height), 128), Image.LANCZOS).save(OUT / 'carousel-horses.webp', quality=90, method=6)
