#!/usr/bin/env python3
"""
Картинки задания 50 (`docs/fix/SQUARE_ALIVE_CHATGPT.md`) → игра: тележка, санки, приезжие, жители, снежки, силуэты.

    python3 tools/assets/import_square.py     # потом tools/assets/make_mobile.py
"""
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[2]
SRC = ROOT / 'docs/chatgpt_out'
IMG = ROOT / 'public/assets/img'


def load(name: str) -> Image.Image:
    im = Image.open(SRC / f'{name}.png').convert('RGBA')
    im.putalpha(im.getchannel('A').point(lambda a: 0 if a < 24 else a))   # едва видимый мусор по краям
    return im


def solid(im: Image.Image) -> tuple[int, int, int, int]:
    return im.getchannel('A').point(lambda a: 255 if a > 60 else 0).getbbox()


def save(im: Image.Image, rel: str) -> None:
    im.save(IMG / rel, 'WEBP', quality=90, method=6)
    print(rel, im.size)


for name, rel, height in (('square_cocoa_cart', 'props/prop_square_cocoa_cart.webp', 480), ('square_gift_sled', 'props/prop_square_gift_sled.webp', 260),
                          ('square_travellers', 'characters/square_travellers.webp', 520), ('square_crowd_back', 'characters/square_crowd_back.webp', 440)):
    im = load(name)
    im = im.crop(solid(im))
    save(im.resize((round(im.width * height / im.height), height), Image.LANCZOS), rel)

# Морковкин: рост и линия снега — как у прежнего листа с пробкой, чтобы он не прыгал при подмене.
CELL = 384
old = Image.open(IMG / 'characters/snowman_cork_idle_sheet.webp').convert('RGBA').crop((0, 0, CELL, CELL))
_, top, _, bottom = solid(old)
throw = load('snowman_snowball')
step = throw.width // 4
poses = [throw.crop((i * step, 0, (i + 1) * step, throw.height)) for i in range(4)]
stand = solid(poses[1])
scale = (bottom - top) / (stand[3] - stand[1])
sheet = Image.new('RGBA', (CELL * 4, CELL))
for i, pose in enumerate(poses):
    box = solid(pose)
    body = pose.crop((0, box[3] - 60, step, box[3])).getchannel('A').point(lambda a: 255 if a > 200 else 0).getbbox()
    small = pose.resize((round(step * scale), round(pose.height * scale)), Image.LANCZOS)
    cell = Image.new('RGBA', (CELL, CELL))
    cell.paste(small, (round(CELL / 2 - (body[0] + body[2]) / 2 * scale), round(bottom - box[3] * scale)))
    edge = solid(cell)
    print('  снежок', i, edge)
    sheet.paste(cell, (i * CELL, 0))
save(sheet, 'characters/snowman_snowball_sheet.webp')

# Силуэты: каждый во всю высоту кадра, по центру.
WIDTH, HEIGHT = 240, 200
shadows = load('square_window_shadows')
step = shadows.width // 3
sheet = Image.new('RGBA', (WIDTH * 3, HEIGHT))
for i in range(3):
    one = shadows.crop((i * step, 0, (i + 1) * step, shadows.height))
    one = one.crop(solid(one))
    one = one.resize((round(one.width * HEIGHT / one.height), HEIGHT), Image.LANCZOS)
    print('  силуэт', i, one.size)
    sheet.paste(one, (i * WIDTH + (WIDTH - one.width) // 2, 0))
save(sheet, 'props/square_window_shadows.webp')
