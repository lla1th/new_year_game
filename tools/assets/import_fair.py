#!/usr/bin/env python3
"""
Картинки задания 49 (`docs/fix/FAIR_ALIVE_CHATGPT.md`) → игра: карусель, светлые задворки, куклы, зрители, мальчик.

    python3 tools/assets/import_fair.py     # потом tools/assets/make_mobile.py

Колонна и крыша карусели вырезаются из фона: между ними едут лошадки (`src/game/scenes/fairMotion.ts`).
Анимации пришли по 48 кадров; берём каждый второй, у Деда Мороза — только кадры, где рукав не порван.
Скрипт печатает места вырезок и размеры кадров — эти числа стоят в коде и в `public/data/assets.json`.
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / 'docs/chatgpt_out'
IMG = ROOT / 'public/assets/img'


def save(im: Image.Image, rel: str) -> None:
    im.save(IMG / rel, 'WEBP', quality=90, method=6, exact=im.mode == 'RGBA')
    print(rel, im.size)


def solid(im: Image.Image) -> tuple[int, int, int, int]:
    return im.getchannel('A').point(lambda a: 255 if a > 40 else 0).getbbox()


def cut(bg: Image.Image, mask: Image.Image, rel: str) -> None:
    out = bg.convert('RGBA')
    out.putalpha(mask.filter(ImageFilter.GaussianBlur(0.8)))
    box = mask.getbbox()
    print('  левый верхний угол', box[:2])
    save(out.crop(box), rel)


def carousel(bg: Image.Image) -> None:
    column = Image.new('L', bg.size, 0)
    d = ImageDraw.Draw(column)
    d.rectangle((2073, 500, 2210, 541), fill=255)
    d.rectangle((2079, 535, 2204, 665), fill=255)
    d.rounded_rectangle((2067, 655, 2220, 693), radius=16, fill=255)
    cut(bg, column, 'props/prop_carousel_column.webp')

    # Нижний край бахромы: последняя светлая точка над тёмным пролётом. За колонной край продолжаем по соседям.
    light = np.asarray(bg.convert('L')).astype(int)
    left, right, top, low = 1884, 2414, 420, 545
    xs = np.arange(left, right)
    edge = np.array([top + max(np.flatnonzero(light[top:low, x] > 62), default=0) for x in xs], float)
    clear = (xs < 2060) | (xs > 2228)
    edge = np.interp(xs, xs[clear], edge[clear])
    edge = np.array([np.median(edge[max(0, i - 3):i + 4]) for i in range(len(edge))])
    canopy = Image.new('L', bg.size, 0)
    points = [(int(x), int(y)) for x, y in zip(xs, edge)]
    ImageDraw.Draw(canopy).polygon([(left, top), *points, (right - 1, top)], fill=255)
    cut(bg, canopy, 'props/fg_carousel_canopy.webp')


def frames(name: str, picks: list[int]) -> list[Image.Image]:
    im = Image.open(SRC / f'{name}.webp')
    out = []
    for k in picks:
        im.seek(k)
        out.append(im.convert('RGBA'))
    return out


def sheet(images: list[Image.Image], height: int, rel: str, cols: int = 6) -> None:
    """Общая рамка для всех кадров, симметричная вокруг середины: персонаж не прыгает и не съезжает с точки опоры."""
    boxes = np.array([solid(i) for i in images])
    x0, y0, x1, y1 = boxes[:, 0].min(), boxes[:, 1].min(), boxes[:, 2].max(), boxes[:, 3].max()
    k = height / (y1 - y0)
    w, h = round((x1 - x0) * k), height
    out = Image.new('RGBA', (cols * w, -(-len(images) // cols) * h))
    for n, im in enumerate(images):
        out.paste(im.crop((x0, y0, x1, y1)).resize((w, h), Image.LANCZOS), (n % cols * w, n // cols * h))
    print('  кадр', w, h, 'кадров', len(images))
    save(out, rel)


def main() -> None:
    lit = Image.open(SRC / 'bg_fair_entrance_empty.png').convert('RGB')
    save(lit, 'backgrounds/bg_fair_entrance_empty.webp')
    carousel(lit)
    save(Image.open(SRC / 'bg_fair_backyard_lit.png').convert('RGB'), 'backgrounds/bg_fair_backyard_lit.webp')

    horses = Image.open(SRC / 'fair_horses.png').convert('RGBA')
    cell = horses.width // 4
    sheet([horses.crop((i * cell, 0, (i + 1) * cell, horses.height)) for i in range(4)], 400, 'props/prop_carousel_horses.webp', cols=4)
    ride = Image.open(SRC / 'ksyusha_carousel_ride.png').convert('RGBA')
    box = solid(ride)
    half = max(ride.width // 2 - box[0], box[2] - ride.width // 2)   # шест остаётся посередине
    ride = ride.crop((ride.width // 2 - half, box[1], ride.width // 2 + half, box[3]))
    # Голова должна быть ниже бахромы: шест под копытами обрезаем, а сверху наращиваем его же куском, без шишечки.
    knob, piece, hooves = 72, 90, round(ride.height * 0.86)
    mid = ride.width // 2
    pole = ride.crop((mid - 40, knob, mid + 40, knob + piece))
    tall = Image.new('RGBA', (ride.width, 2 * piece + hooves - knob), (0, 0, 0, 0))
    tall.paste(ride.crop((0, knob, ride.width, hooves)), (0, 2 * piece))
    for i in range(2):
        tall.paste(pole, (mid - 40, i * piece))
    save(tall.resize((round(tall.width * 420 / tall.height), 420), Image.LANCZOS), 'characters/ksyusha_carousel_ride.webp')

    even = list(range(0, 48, 2))
    whole = list(range(30, 40))   # кадры Мороза с целым рукавом: туда и обратно
    sheet(frames('fair_puppet_child_idle', even), 250, 'characters/fair_puppet_child.webp')
    sheet(frames('fair_puppet_spirit_idle', even), 250, 'characters/fair_puppet_ghost.webp')
    sheet(frames('fair_puppet_moroz_idle', whole), 250, 'characters/fair_puppet_moroz.webp', cols=5)
    sheet(frames('fair_kids_back_idle', even), 230, 'characters/fair_kids_idle.webp', cols=5)
    sheet(frames('fair_balloon_boy_idle', even), 320, 'characters/balloon_boy_idle.webp')


if __name__ == '__main__':
    main()
