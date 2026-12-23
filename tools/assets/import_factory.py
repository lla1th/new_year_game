#!/usr/bin/env python3
"""
Картинки задания 48 (`docs/fix/FACTORY_YARD_CHATGPT.md`) → игра: цех, двор, холодный склад, лента, огонь, спрятанные вещи.

    python3 tools/assets/import_factory.py     # потом tools/assets/make_mobile.py

Спрятанная вещь — это разница между чистым фоном и его копией с вещью: вырезается кусок с тенью и мягким краем.
Скрипт печатает места вещей и машин в пикселях экрана — их числа стоят в `src/scenes/factory/*.ts` и `square/sleigh.ts`.
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / 'docs/chatgpt_out'
IMG = ROOT / 'public/assets/img'
H = 1080
# Стык половин: 48.1 обрезана по правому краю последней колонны, 48.2 — по правому краю своей первой.
CUT_A, CUT_B = 1605, 45
FLOOR = 664
HALL_W = 3840


def load(name: str, mode='RGB') -> Image.Image:
    return Image.open(SRC / f'{name}.png').convert(mode)


def save(im: Image.Image, rel: str) -> None:
    im.save(IMG / rel, 'WEBP', quality=90, method=6, exact=im.mode == 'RGBA')
    print(rel, im.size)


def crop_alpha(im: Image.Image) -> Image.Image:
    return im.crop(im.getchannel('A').point(lambda a: 255 if a > 40 else 0).getbbox())


def hall(a: Image.Image, b: Image.Image) -> Image.Image:
    wide = Image.new('RGB', (CUT_A + b.width - CUT_B, a.height))
    wide.paste(a.crop((0, 0, CUT_A, a.height)), (0, 0))
    wide.paste(b.crop((CUT_B, 0, b.width, b.height)), (CUT_A, 0))
    # Пол под колонной: половины плавно переходят одна в другую на ширине CUT_B.
    strip = (CUT_A - CUT_B, FLOOR, CUT_A, a.height)
    ramp = Image.linear_gradient('L').rotate(90).resize((CUT_B, a.height - FLOOR))
    wide.paste(Image.composite(b.crop((0, FLOOR, CUT_B, b.height)), a.crop(strip), ramp), strip[:2])
    k = HALL_W / wide.width
    wide = wide.resize((HALL_W, round(wide.height * k)), Image.LANCZOS)
    return wide.crop((0, wide.height - H, HALL_W, wide.height))   # лишнее срезаем сверху, с балок


def screen(im: Image.Image) -> Image.Image:
    return im.resize((1920, H), Image.LANCZOS)


def hidden(clean: Image.Image, marked: Image.Image, rel: str) -> None:
    diff = np.abs(np.asarray(clean).astype(np.int16) - np.asarray(marked).astype(np.int16)).max(axis=2)
    mask = Image.fromarray(((diff > 14) * 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(5))
    box = mask.getbbox()
    mask = mask.filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(1.5))
    out = marked.convert('RGBA')
    out.putalpha(mask)
    l, t, r, b = box[0] - 8, box[1] - 8, box[2] + 8, box[3] + 8
    save(out.crop((l, t, r, b)), rel)
    print('   подошва', ((l + r) / 2, b))


def storage_door(wide: Image.Image) -> Image.Image:
    """Закрытая дверь склада — уменьшенные ворота из правой половины цеха: на фоне проём нарисован открытым."""
    l, t, r, b = 3460, 284, 3780, 746
    door = wide.crop((l, t, r, b)).convert('RGBA')
    big = Image.new('L', (door.width * 4, door.height * 4), 0)
    d = ImageDraw.Draw(big)
    d.ellipse((0, 0, big.width, big.width), fill=255)
    d.rectangle((0, big.width // 2, big.width, big.height), fill=255)
    door.putalpha(big.resize(door.size, Image.LANCZOS))
    return door.resize((222, 398), Image.LANCZOS)


def belt() -> Image.Image:
    """Секция между серединами ножек повторяется без шва; по краям лента кончается ножкой."""
    im = load('prop_factory_belt', 'RGBA')
    u = im.width / 950
    left, right, post, foot = 282 * u, 668.5 * u, 19 * u, 35 * u
    top, rail, bottom = 119 * u, 268 * u, 302 * u
    period = round(right - left)
    n = 6
    out = Image.new('RGBA', (round(period * n + 2 * foot), round(bottom - top)), (0, 0, 0, 0))
    tile = im.crop((round(left), round(top), round(left) + period, round(bottom)))
    for i in range(n):
        out.paste(tile, (round(foot) + i * period, 0))
    out.paste(im.crop((round(left - foot), round(top), round(left), round(bottom))), (0, 0))
    out.paste(im.crop((round(right), round(top), round(right + foot), round(bottom))), (round(foot) + n * period, 0))
    a = out.getchannel('A')
    d = ImageDraw.Draw(a)
    d.rectangle((0, 0, round(foot - post), round(rail - top)), fill=0)
    d.rectangle((out.width - round(foot - post), 0, out.width, round(rail - top)), fill=0)
    out.putalpha(a)
    k = 0.28
    return out.resize((round(out.width * k), round(out.height * k)), Image.LANCZOS)


def fire() -> Image.Image:
    """Только огонь в устье, без кирпичной рамы: рама уже нарисована на фоне."""
    src = load('prop_factory_oven_fire', 'RGBA')
    u = src.width / 950
    out = Image.new('RGBA', (3 * 200, 150), (0, 0, 0, 0))
    for i in range(3):
        x0 = (50 + i * 317) * u
        cell = src.crop((round(x0), round(88 * u), round(x0 + 212 * u), round(240 * u)))
        mask = Image.new('L', cell.size, 0)
        d = ImageDraw.Draw(mask)
        w, h = cell.size
        d.ellipse((0, 0, w, w), fill=255)
        d.rectangle((0, w // 2, w, h), fill=255)
        cell.putalpha(mask)
        out.paste(cell.resize((200, 150), Image.LANCZOS), (i * 200, 0))
    return out


def main() -> None:
    a, b = load('bg_factory_hall_a'), load('bg_factory_hall_b')
    wide = hall(a, b)
    save(wide, 'backgrounds/bg_factory_hall_wide.webp')
    hidden(wide, hall(load('bg_factory_hall_a_hat'), b), 'props/prop_hidden_hat.webp')
    save(storage_door(wide), 'props/prop_factory_storage_door_closed.webp')
    yard = screen(load('bg_factory_yard'))
    save(yard, 'backgrounds/bg_factory_yard.webp')
    hidden(yard, screen(load('bg_factory_yard_star')), 'props/prop_hidden_star.webp')
    storage = screen(load('bg_factory_storage_cold'))
    save(storage, 'backgrounds/bg_factory_storage_cold.webp')
    hidden(storage, screen(load('bg_factory_storage_wheel')), 'props/prop_hidden_wheel.webp')
    barrel = storage.convert('RGBA')
    barrel.putalpha(Image.open(IMG / 'backgrounds/fg_factory_storage_t23.png').convert('RGBA').getchannel('A'))
    save(barrel, 'backgrounds/fg_factory_storage_cold.webp')
    alley = Image.open(IMG / 'backgrounds/bg_square_sleigh_t23.webp').convert('RGB')
    hidden(alley, load('bg_square_sleigh_bell'), 'props/prop_hidden_bell.webp')
    save(belt(), 'props/prop_factory_belt.webp')
    column = crop_alpha(load('prop_factory_column', 'RGBA'))
    save(column.resize((round(column.width * 1130 / column.height), 1130), Image.LANCZOS), 'props/prop_factory_column.webp')
    save(fire(), 'props/prop_factory_oven_fire.webp')
    boxes = crop_alpha(load('prop_factory_boxes', 'RGBA'))
    boxes.thumbnail((280, 280), Image.LANCZOS)
    save(boxes, 'props/prop_factory_boxes.webp')


if __name__ == '__main__':
    main()
