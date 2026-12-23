"""Задание 50.2–50.7. После импорта запустить tools/assets/make_mobile.py."""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / 'docs/chatgpt_out'
IMG = ROOT / 'public/assets/img'


def source(name: str) -> Image.Image:
    im = Image.open(SRC / f'{name}.png').convert('RGBA')
    # В прозрачных полях исходников остался слабый шум.
    im.putalpha(im.getchannel('A').point(lambda a: a if a > 12 else 0))
    return im


def bounds(im: Image.Image):
    return im.getchannel('A').point(lambda a: 255 if a > 64 else 0).getbbox()


def save(im: Image.Image, folder: str, name: str):
    im.save(IMG / folder / f'{name}.webp', quality=93, method=6, exact=True)


def prop(name: str, folder: str, width: int):
    im = source(name)
    x, y, r, b = bounds(im)
    im = im.crop((x - 3, y - 3, r + 3, b + 3))
    save(im.resize((width, round(im.height * width / im.width)), Image.Resampling.LANCZOS), folder, name)


def sheet(name: str, count: int, size: int):
    im = source(name)
    cell = im.width // count
    out = Image.new('RGBA', (count * size, size))
    for i in range(count):
        frame = im.crop((i * cell, 0, (i + 1) * cell, im.height))
        x, y, r, b = bounds(frame)
        if name == 'snowman_snowball':
            # Центр нижнего снежного кома, независимо от положения рук.
            center = (281, 282, 285, 266)[i]
            box = (center - 207, 70, center + 207, 484)
        else:
            side = max(r - x, b - y) + 8
            left = (x + r - side) // 2
            box = (left, b + 4 - side, left + side, b + 4)
        out.paste(frame.crop(box).resize((size, size), Image.Resampling.LANCZOS), (i * size, 0))
    save(out, 'characters', name)


if __name__ == '__main__':
    prop('square_cocoa_cart', 'props', 360)
    prop('square_gift_sled', 'props', 300)
    prop('square_travellers', 'characters', 324)
    prop('square_crowd_back', 'characters', 576)
    sheet('snowman_snowball', 4, 384)
    sheet('square_window_shadows', 3, 144)
